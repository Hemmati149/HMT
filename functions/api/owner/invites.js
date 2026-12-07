import { json, requireRole, sha256hex, audit } from "../../_lib.js";
const TIERS = ["member", "supporter", "vip", "plus", "proplus"], AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const mk = () => { const b = crypto.getRandomValues(new Uint8Array(8)), c = [...b].map((x) => AL[x % AL.length]).join(""); return `HMT-${c.slice(0, 4)}-${c.slice(4)}`; };
export async function onRequestGet({ request, env }) {
  const { err } = await requireRole(request, env, "owner"); if (err) return err;
  const rows = (await env.DB.prepare("SELECT id,hint,tier,days,max_uses,uses,expires_at,note,disabled,created_at FROM invite_codes ORDER BY id DESC LIMIT 300").all()).results;
  return json({ invites: rows }); // متن کد هرگز ذخیره یا برگردانده نمی‌شود
}
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (b.action === "disable") {
    await env.DB.prepare("UPDATE invite_codes SET disabled=? WHERE id=?").bind(b.disabled === false ? 0 : 1, Number(b.id) || 0).run();
    await audit(env, "invite_disable", s.username, request, "id=" + b.id); return json({ ok: true });
  }
  if (!TIERS.includes(String(b.tier))) return json({ error: "invalid_tier" }, 400);
  const days = b.days ? Math.min(3650, Math.max(1, Number(b.days) || 30)) : null, maxUses = Math.min(1000, Math.max(1, Number(b.maxUses) || 1));
  const exp = b.expiresDays ? new Date(Date.now() + Math.min(365, Number(b.expiresDays) || 30) * 864e5).toISOString() : null;
  const custom = b.code ? String(b.code).toUpperCase().trim().slice(0, 40) : "";
  if (custom && custom.replace(/[^A-Z0-9]/g, "").length < 6) return json({ error: "code_too_short" }, 400);
  const code = custom || mk();
  if (await env.DB.prepare("SELECT 1 x FROM invite_codes WHERE code_hash=?").bind(await sha256hex(code.replace(/[^A-Z0-9]/g, ""))).first()) return json({ error: "code_exists" }, 409);
  await env.DB.prepare("INSERT INTO invite_codes (code_hash,hint,tier,days,max_uses,expires_at,note,created_at) VALUES (?,?,?,?,?,?,?,?)")
    .bind(await sha256hex(code.replace(/[^A-Z0-9]/g, "")), code.replace(/[^A-Z0-9]/g, "").slice(-4), String(b.tier), days, maxUses, exp, String(b.note || "").slice(0, 80), new Date().toISOString()).run();
  await audit(env, "invite_create", s.username, request, `tier=${b.tier}`);
  return json({ ok: true, code, tier: b.tier, days, maxUses, note: "این کد فقط همین یک‌بار نمایش داده می‌شود." }, 201);
}
