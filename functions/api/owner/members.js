import { json, requireRole, hashPassword, audit } from "../../_lib.js";
const T = ["member", "supporter", "vip", "plus", "proplus"];
export async function onRequestGet({ request, env }) {
  const { err } = await requireRole(request, env, "owner"); if (err) return err;
  return json({ members: (await env.DB.prepare("SELECT id,username,role,tier_expires_at,disabled,created_at FROM users ORDER BY id DESC LIMIT 500").all()).results });
}
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (["set_tier", "reset_password"].includes(b.action) && env.HMT_RELAX_OWNER_SECURITY !== "1" && !(s.stepup_until && Date.parse(s.stepup_until) > Date.now())) return json({ error: "stepup_required" }, 401);
  const u = await env.DB.prepare("SELECT id,username,role,tier_expires_at FROM users WHERE id=?").bind(Number(b.id) || 0).first();
  if (!u) return json({ error: "not_found" }, 404);
  if (u.role === "owner") return json({ error: "owner_protected" }, 403);
  const a = String(b.action), kill = () => env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(u.id).run();
  if (a === "disable" || a === "enable") { await env.DB.prepare("UPDATE users SET disabled=? WHERE id=?").bind(a === "disable" ? 1 : 0, u.id).run(); if (a === "disable") await kill(); }
  else if (a === "set_tier") {
    if (!T.includes(String(b.tier))) return json({ error: "invalid_tier" }, 400);
    const exp = b.tier === "member" || !b.days ? null : new Date(Date.now() + Math.min(3650, Math.max(1, Number(b.days) || 30)) * 864e5).toISOString();
    await env.DB.prepare("UPDATE users SET role=?,tier_expires_at=? WHERE id=?").bind(b.tier, exp, u.id).run();
  } else if (a === "extend") {
    const base = Math.max(Date.now(), Date.parse(u.tier_expires_at || "") || 0);
    await env.DB.prepare("UPDATE users SET tier_expires_at=? WHERE id=?").bind(new Date(base + Math.min(3650, Math.max(1, Number(b.days) || 30)) * 864e5).toISOString(), u.id).run();
  } else if (a === "revoke_sessions") await kill();
  else if (a === "reset_password") {
    const p = String(b.password || ""); if (p.length < 10 || p.length > 128) return json({ error: "weak_password" }, 400);
    await env.DB.prepare("UPDATE users SET pass_hash=? WHERE id=?").bind(await hashPassword(p), u.id).run(); await kill();
  } else return json({ error: "unsupported_action" }, 400);
  await audit(env, "member_" + a, s.username, request, "target=" + u.username);
  return json({ ok: true });
}
