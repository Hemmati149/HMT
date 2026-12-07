import { json, requireRole, verifyPassword, sha256hex, lockState, recordFail, curTokenHash, audit } from "../../_lib.js";
import { verifyTotp, openSecret } from "../../_totp.js";
// تأیید مجدد (step-up) برای عملیات حساس: گذرواژه + OTP (اگر MFA فعال است)؛ اعتبار ۵ دقیقه روی همین نشست
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "member", { mutating: true, allowNoMfa: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const key = await sha256hex("stp|" + s.uid), L = await lockState(env, key);
  if (L.locked) return json({ error: "locked", retryAfterSec: L.retry }, 429);
  const u = await env.DB.prepare("SELECT pass_hash,totp_secret,totp_last FROM users WHERE id=?").bind(s.uid).first();
  let ok = await verifyPassword(String(b.password || ""), u.pass_hash), step = 0;
  if (ok && u.totp_secret) { const sec = await openSecret(env, u.totp_secret); step = sec ? await verifyTotp(sec, String(b.otp || "").replace(/\s/g, ""), u.totp_last) : 0; ok = !!step; }
  if (!ok) { await recordFail(env, key, L.a); await audit(env, "stepup_fail", s.username, request); return json({ error: "invalid_credentials" }, 401); }
  if (step) await env.DB.prepare("UPDATE users SET totp_last=? WHERE id=?").bind(step, s.uid).run();
  const until = new Date(Date.now() + 5 * 60000).toISOString();
  await env.DB.prepare("UPDATE sessions SET stepup_until=? WHERE token_hash=?").bind(until, await curTokenHash(request)).run();
  await env.DB.prepare("DELETE FROM login_attempts WHERE k=?").bind(key).run();
  await audit(env, "stepup_ok", s.username, request); return json({ ok: true, until });
}
