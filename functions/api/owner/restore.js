import { json, requireRole, audit } from "../../_lib.js";
import { collect, pack, unpack, plan, preview, validPass } from "../../_backup.js";
// بازیابی: inspect (اعتبارسنجی+پیش‌نمایش) ← apply (confirm + step-up + snapshot + اتمیک) ← rollback به snapshot
const stepOk = (s, env) => env.HMT_RELAX_OWNER_SECURITY === "1" || (s.stepup_until && Date.parse(s.stepup_until) > Date.now());
export async function onRequestGet({ request, env }) {
  const { err } = await requireRole(request, env, "owner"); if (err) return err;
  return json({ snapshots: (await env.DB.prepare("SELECT id,at,by,scope,reason FROM snapshots ORDER BY id DESC LIMIT 20").all()).results });
}
async function run(env, tables, scope, mode) {
  const { st, skipped } = plan(env, tables, mode);
  await env.DB.batch(st); return skipped;
}
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (!validPass(b.passphrase)) return json({ error: "weak_passphrase" }, 400);
  if (b.action === "rollback") {
    if (!stepOk(s, env)) return json({ error: "stepup_required" }, 401);
    const row = await env.DB.prepare("SELECT payload,scope FROM snapshots WHERE id=?").bind(Number(b.id) || 0).first(); if (!row) return json({ error: "not_found" }, 404);
    const u = await unpack(JSON.parse(row.payload), b.passphrase); if (u.error) return json({ error: u.error }, 400);
    try { await run(env, u.tables, u.manifest.scope, "replace"); } catch (e) { await audit(env, "restore_rollback_failed", s.username, request); return json({ error: "rollback_failed" }, 500); }
    await audit(env, "restore_rollback", s.username, request, "snapshot=" + b.id); return json({ ok: true });
  }
  const u = await unpack(b.file, b.passphrase); if (u.error) { await audit(env, "restore_invalid", s.username, request, u.error); return json({ error: u.error }, 400); }
  if (b.action === "inspect") { await audit(env, "restore_inspect", s.username, request, "scope=" + u.manifest.scope); return json({ ok: true, manifest: u.manifest, preview: await preview(env, u.tables) }); }
  if (b.action !== "apply" || b.confirm !== true) return json({ error: "confirm_required" }, 400);
  if (!stepOk(s, env)) return json({ error: "stepup_required" }, 401);
  const scope = u.manifest.scope, snap = await pack(await collect(env, scope), scope, b.passphrase, { snapshot: true });
  const sn = await env.DB.prepare("INSERT INTO snapshots (at,by,scope,reason,payload) VALUES (?,?,?,?,?)").bind(new Date().toISOString(), s.username, scope, "before-restore", JSON.stringify(snap)).run();
  try { const sk = await run(env, u.tables, scope, b.mode === "replace" ? "replace" : "merge"); await audit(env, "restore_apply", s.username, request, `scope=${scope} snapshot=${sn.meta.last_row_id}`); return json({ ok: true, snapshotId: sn.meta.last_row_id, ownerRowsIgnored: sk.owners }); }
  catch (e) { await audit(env, "restore_failed", s.username, request, "rolled-back"); return json({ error: "restore_failed_rolled_back", snapshotId: sn.meta.last_row_id }, 500); }
}
