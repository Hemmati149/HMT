import { isPublic, json, requireRole, sha256hex, normCode, rank, lockState, recordFail, audit } from "../../_lib.js";
// ارتقا/تمدید کاربر واردشده با کد دعوت (نیازمند CSRF)
export async function onRequestPost({ request, env }) {
  if (isPublic(env)) return json({ error: "not_found" }, 404);
  const { s, err } = await requireRole(request, env, "member", { mutating: true });
  if (err) return err;
  if (s.role === "owner") return json({ error: "owner_not_applicable" }, 400);
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const code = normCode(b.code), key = await sha256hex("red|" + s.username), L = await lockState(env, key);
  if (L.locked) return json({ error: "locked", retryAfterSec: L.retry }, 429);
  const inv = code.length >= 6 ? await env.DB.prepare("SELECT id,tier,days,max_uses,uses,expires_at,disabled FROM invite_codes WHERE code_hash=?").bind(await sha256hex(code)).first() : null;
  if (!inv || inv.disabled || inv.uses >= inv.max_uses || (inv.expires_at && Date.parse(inv.expires_at) <= Date.now())) { await recordFail(env, key, L.a); await audit(env, "redeem_bad_code", s.username, request); return json({ error: "invalid_code" }, 400); }
  if (rank(inv.tier) < rank(s.role)) return json({ error: "already_higher" }, 409);
  const upd = await env.DB.prepare("UPDATE invite_codes SET uses=uses+1 WHERE id=? AND uses<max_uses AND disabled=0").bind(inv.id).run();
  if (!upd.meta?.changes) return json({ error: "invalid_code" }, 400);
  const exp = inv.days ? new Date(Date.now() + inv.days * 864e5).toISOString() : null;
  await env.DB.prepare("UPDATE users SET role=?,tier_expires_at=? WHERE id=?").bind(inv.tier, exp, s.uid).run();
  await env.DB.prepare("INSERT INTO invite_redemptions (invite_id,user_id,at) VALUES (?,?,?)").bind(inv.id, s.uid, new Date().toISOString()).run();
  await audit(env, "redeem_ok", s.username, request, "tier=" + inv.tier);
  return json({ ok: true, role: inv.tier, expiresAt: exp });
}
