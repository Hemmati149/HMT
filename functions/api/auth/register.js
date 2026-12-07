import { verifyTurnstile } from "../../_turnstile.js";
import { isPublic, json, sameOrigin, hashPassword, sha256hex, normCode, createSession, lockState, recordFail, audit } from "../../_lib.js";
const okUser = (u) => /^[a-z0-9_.-]{3,32}$/.test(u);
// ثبت‌نام: پیش‌فرض فقط با کد دعوت. ثبت‌نام آزاد فقط با متغیر HMT_OPEN_REGISTRATION=1
export async function onRequestPost({ request, env }) {
  if (isPublic(env)) return json({ error: "not_found" }, 404);
  if (!env.DB) return json({ error: "backend_not_configured" }, 503);
  if (!sameOrigin(request)) return json({ error: "origin_rejected" }, 403);
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const username = String(b.username || "").trim().toLowerCase(), password = String(b.password || ""), code = normCode(b.code);
  if (!okUser(username)) return json({ error: "invalid_username", hint: "۳ تا ۳۲ نویسه: حروف لاتین، عدد، . _ -" }, 400);
  if (password.length < 10 || password.length > 128) return json({ error: "weak_password", hint: "حداقل ۱۰ نویسه" }, 400);
  if (!(await verifyTurnstile(env, b["cf-turnstile-response"], request.headers.get("CF-Connecting-IP") || "")).ok) return json({ error: "turnstile_failed" }, 400);
  const ip = request.headers.get("CF-Connecting-IP") || "", key = await sha256hex("reg|" + ip), L = await lockState(env, key);
  if (L.locked) return json({ error: "locked", retryAfterSec: L.retry }, 429);
  const open = env.HMT_OPEN_REGISTRATION === "1";
  if (!code && !open) return json({ error: "invite_required" }, 400);
  let inv = null;
  if (code) {
    inv = code.length >= 6 ? await env.DB.prepare("SELECT id,tier,days,max_uses,uses,expires_at,disabled FROM invite_codes WHERE code_hash=?").bind(await sha256hex(code)).first() : null;
    if (!inv || inv.disabled || inv.uses >= inv.max_uses || (inv.expires_at && Date.parse(inv.expires_at) <= Date.now())) {
      await recordFail(env, key, L.a); await audit(env, "register_bad_code", username, request); return json({ error: "invalid_code" }, 400);
    }
  }
  if (await env.DB.prepare("SELECT id FROM users WHERE username=?").bind(username).first()) return json({ error: "username_taken" }, 409);
  if (inv) { // مصرف اتمیک: اگر هم‌زمان کسی ظرفیت را گرفته باشد، ساخت حساب انجام نمی‌شود
    const upd = await env.DB.prepare("UPDATE invite_codes SET uses=uses+1 WHERE id=? AND uses<max_uses AND disabled=0").bind(inv.id).run();
    if (!upd.meta?.changes) return json({ error: "invalid_code" }, 400);
  }
  const role = inv ? inv.tier : "member", exp = inv && inv.days ? new Date(Date.now() + inv.days * 864e5).toISOString() : null;
  await env.DB.prepare("INSERT INTO users (username,role,pass_hash,tier_expires_at,created_at) VALUES (?,?,?,?,?)").bind(username, role, await hashPassword(password), exp, new Date().toISOString()).run();
  const u = await env.DB.prepare("SELECT id FROM users WHERE username=?").bind(username).first();
  if (inv) await env.DB.prepare("INSERT INTO invite_redemptions (invite_id,user_id,at) VALUES (?,?,?)").bind(inv.id, u.id, new Date().toISOString()).run();
  const S = await createSession(env, u.id);
  await audit(env, "register_ok", username, request, "tier=" + role);
  return json({ ok: true, role, expiresAt: exp, csrf: S.csrf }, 201, { "Set-Cookie": S.cookie });
}
