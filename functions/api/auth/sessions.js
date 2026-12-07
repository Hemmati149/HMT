import { json, requireRole, curTokenHash, audit } from "../../_lib.js";
// فهرست و لغو نشست‌های فعال خود کاربر (شناسه‌ی کوتاه؛ توکن هرگز برنمی‌گردد)
export async function onRequestGet({ request, env }) {
  const { s, err } = await requireRole(request, env, "member", { allowNoMfa: true }); if (err) return err;
  const cur = await curTokenHash(request);
  const rows = (await env.DB.prepare("SELECT token_hash,created_at,expires_at,method FROM sessions WHERE user_id=? AND expires_at>? ORDER BY created_at DESC").bind(s.uid, new Date().toISOString()).all()).results;
  return json({ sessions: rows.map((r) => ({ sid: r.token_hash.slice(0, 12), created_at: r.created_at, expires_at: r.expires_at, method: r.method || "password", current: r.token_hash === cur })) });
}
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "member", { mutating: true, allowNoMfa: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const cur = await curTokenHash(request); let n = 0;
  if (b.action === "revoke_others") n = (await env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?").bind(s.uid, cur).run()).meta.changes;
  else if (b.action === "revoke" && /^[0-9a-f]{12}$/.test(String(b.sid))) n = (await env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND substr(token_hash,1,12)=? AND token_hash<>?").bind(s.uid, b.sid, cur).run()).meta.changes;
  else return json({ error: "bad_request" }, 400);
  await audit(env, "session_revoke", s.username, request, "n=" + n); return json({ ok: true, revoked: n });
}
