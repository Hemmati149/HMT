import { json, requireRole, audit } from "../../_lib.js";
import { KINDS, clean } from "../../_daily.js";
const snap = (env, id, by, reason) => env.DB.prepare("INSERT INTO daily_history (item_id,version,data,active,at,by,reason) SELECT id,version,data,active,?,?,? FROM daily_items WHERE id=?").bind(new Date().toISOString(), by, String(reason || "").slice(0, 120), id).run();
export async function onRequestGet({ request, env }) {
  const { err } = await requireRole(request, env, "owner"); if (err) return err;
  const k = new URL(request.url).searchParams.get("kind"); if (!KINDS.includes(k)) return json({ error: "invalid_kind" }, 400);
  const id = Number(new URL(request.url).searchParams.get("history") || 0);
  if (id) return json({ history: (await env.DB.prepare("SELECT version,data,active,at,by,reason FROM daily_history WHERE item_id=? ORDER BY id DESC LIMIT 30").bind(id).all()).results });
  const rows = (await env.DB.prepare("SELECT id,data,active,sort,pin_date,version,updated_at,updated_by FROM daily_items WHERE kind=? ORDER BY sort,id").bind(k).all()).results;
  return json({ items: rows.map((r) => ({ ...r, data: JSON.parse(r.data) })) });
}
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const now = new Date().toISOString(), a = b.action, id = Number(b.id) || 0;
  if (a === "import_seed") { // ورود فهرست پایه به D1 برای ویرایش (فقط اگر آن نوع خالی است)
    if (!KINDS.includes(b.kind)) return json({ error: "invalid_kind" }, 400);
    if ((await env.DB.prepare("SELECT COUNT(*) n FROM daily_items WHERE kind=?").bind(b.kind).first()).n) return json({ error: "kind_not_empty" }, 409);
    const seed = await (await env.ASSETS.fetch(new URL("/data/daily-seed.json", request.url))).json(); let n = 0;
    for (const it of seed[b.kind] || []) { const c = clean(b.kind, it); if (!c) continue; await env.DB.prepare("INSERT INTO daily_items (kind,data,sort,updated_at,updated_by) VALUES (?,?,?,?,?)").bind(b.kind, JSON.stringify(c), n++, now, s.username).run(); }
    await audit(env, "content_import", s.username, request, `${b.kind} n=${n}`); return json({ ok: true, imported: n });
  }
  if (a === "upsert") {
    if (!KINDS.includes(b.kind)) return json({ error: "invalid_kind" }, 400);
    const c = clean(b.kind, b.data); if (!c) return json({ error: "invalid_content" }, 400);
    if (id) {
      const cur = await env.DB.prepare("SELECT id FROM daily_items WHERE id=? AND kind=?").bind(id, b.kind).first(); if (!cur) return json({ error: "not_found" }, 404);
      await snap(env, id, s.username, b.reason);
      await env.DB.prepare("UPDATE daily_items SET data=?,active=?,sort=?,version=version+1,updated_at=?,updated_by=? WHERE id=?").bind(JSON.stringify(c), b.active === false ? 0 : 1, Number(b.sort) || 0, now, s.username, id).run();
      await audit(env, "content_edit", s.username, request, `${b.kind}#${id}`); return json({ ok: true, id });
    }
    const r = await env.DB.prepare("INSERT INTO daily_items (kind,data,active,sort,updated_at,updated_by) VALUES (?,?,?,?,?,?)").bind(b.kind, JSON.stringify(c), b.active === false ? 0 : 1, Number(b.sort) || 0, now, s.username).run();
    await audit(env, "content_create", s.username, request, b.kind); return json({ ok: true, id: r.meta.last_row_id }, 201);
  }
  if (!id) return json({ error: "id_required" }, 400);
  if (a === "delete") { await snap(env, id, s.username, "delete"); await env.DB.prepare("DELETE FROM daily_items WHERE id=?").bind(id).run(); await audit(env, "content_delete", s.username, request, "#" + id); return json({ ok: true }); }
  if (a === "pin") { const d = b.date === null ? null : String(b.date); if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: "invalid_date" }, 400);
    await env.DB.prepare("UPDATE daily_items SET pin_date=NULL WHERE kind=(SELECT kind FROM daily_items WHERE id=?) AND pin_date=?").bind(id, d).run();
    await env.DB.prepare("UPDATE daily_items SET pin_date=? WHERE id=?").bind(d, id).run(); await audit(env, "content_pin", s.username, request, `#${id} ${d}`); return json({ ok: true }); }
  if (a === "rollback") {
    const h = await env.DB.prepare("SELECT data,active FROM daily_history WHERE item_id=? AND version=? ORDER BY id DESC").bind(id, Number(b.version) || 0).first(); if (!h) return json({ error: "version_not_found" }, 404);
    await snap(env, id, s.username, "before-rollback");
    await env.DB.prepare("UPDATE daily_items SET data=?,active=?,version=version+1,updated_at=?,updated_by=? WHERE id=?").bind(h.data, h.active, now, s.username, id).run();
    await audit(env, "content_rollback", s.username, request, `#${id} v${b.version}`); return json({ ok: true }); }
  return json({ error: "unsupported_action" }, 400);
}
