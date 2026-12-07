import { json, verifyPassword, sha256hex, rand, setCookie, audit, sameOrigin } from "../../_lib.js";
import { verifyTurnstile } from "../../_turnstile.js";
import { verifyTotp, openSecret } from "../../_totp.js";
const MAX_FAILS = 5, LOCK_MIN = 15, SESSION_H = 12;

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "backend_not_configured", detail: "D1 binding DB تعریف نشده است" }, 503);
  if (!sameOrigin(request)) return json({ error: "origin_rejected" }, 403);
  let body; try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const username = String(body.username || "").trim().toLowerCase().slice(0, 64);
  const password = String(body.password || "").slice(0, 256);
  if (!username || !password) return json({ error: "bad_request" }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (!(await verifyTurnstile(env, body["cf-turnstile-response"], ip)).ok) return json({ error: "turnstile_failed" }, 400);
  const key = await sha256hex(username + "|" + ip);
  const now = Date.now();
  const att = await env.DB.prepare("SELECT fails,locked_until FROM login_attempts WHERE k=?").bind(key).first();
  if (att?.locked_until && att.locked_until > now) {
    await audit(env, "login_locked", username, request);
    return json({ error: "locked", retryAfterSec: Math.ceil((att.locked_until - now) / 1000) }, 429);
  }
  // کاربر از D1؛ مالک می‌تواند از Secret محیطی بیاید (فقط هش، نه رمز)
  let user = await env.DB.prepare("SELECT id,username,role,pass_hash,disabled,totp_secret,totp_last FROM users WHERE username=?").bind(username).first();
  let hash = user?.pass_hash;
  if (!user && env.HMT_OWNER_USER && username === env.HMT_OWNER_USER.toLowerCase() && env.HMT_OWNER_PASS_HASH) {
    await env.DB.prepare("INSERT OR IGNORE INTO users (username,role,pass_hash,created_at) VALUES (?,?,?,?)")
      .bind(username, "owner", env.HMT_OWNER_PASS_HASH, new Date().toISOString()).run();
    user = await env.DB.prepare("SELECT id,username,role,pass_hash,disabled,totp_secret,totp_last FROM users WHERE username=?").bind(username).first();
    hash = user?.pass_hash;
  }
  const ok = !!user && !user.disabled && (await verifyPassword(password, hash || "pbkdf2$1$AA==$AA=="));
  if (!ok) {
    const fails = (att?.fails || 0) + 1;
    const lock = fails >= MAX_FAILS ? now + LOCK_MIN * 60000 : 0;
    await env.DB.prepare("INSERT INTO login_attempts (k,fails,locked_until) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET fails=?,locked_until=?")
      .bind(key, lock ? 0 : fails, lock, lock ? 0 : fails, lock).run();
    await audit(env, "login_fail", username, request);
    return json({ error: "invalid_credentials" }, 401);
  }
  // MFA (TOTP): فقط برای حساب‌هایی که فعال کرده‌اند؛ نبود کد = otp_required (بدون شمارش به‌عنوان شکست)
  if (user.totp_secret) {
    const otp = String(body.otp || "").replace(/\s/g, "");
    if (!otp) return json({ error: "otp_required" }, 401);
    const sec = await openSecret(env, user.totp_secret), st = sec ? await verifyTotp(sec, otp, user.totp_last) : 0;
    if (!st) {
      const fails = (att?.fails || 0) + 1, lock = fails >= MAX_FAILS ? now + LOCK_MIN * 60000 : 0;
      await env.DB.prepare("INSERT INTO login_attempts (k,fails,locked_until) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET fails=?,locked_until=?").bind(key, lock ? 0 : fails, lock, lock ? 0 : fails, lock).run();
      await audit(env, "login_fail_otp", username, request); return json({ error: "invalid_otp" }, 401);
    }
    await env.DB.prepare("UPDATE users SET totp_last=? WHERE id=?").bind(st, user.id).run();
  }
  await env.DB.prepare("DELETE FROM login_attempts WHERE k=?").bind(key).run();
  const token = rand(32), csrf = rand(24);
  await env.DB.prepare("INSERT INTO sessions (token_hash,user_id,csrf,created_at,expires_at,method) VALUES (?,?,?,?,?,?)")
    .bind(await sha256hex(token), user.id, csrf, new Date().toISOString(), new Date(now + SESSION_H * 3600e3).toISOString(), user.totp_secret ? "password+totp" : "password").run();
  await audit(env, "login_ok", username, request);
  return json({ ok: true, role: user.role, csrf }, 200, { "Set-Cookie": setCookie(token, SESSION_H * 3600) });
}
