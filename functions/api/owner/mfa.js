import { json, requireRole, audit } from "../../_lib.js";
import { newSecret, verifyTotp, sealSecret, openSecret } from "../../_totp.js";
// مدیریت MFA مالک (TOTP). فعال‌سازی: setup → افزودن به اپ احراز هویت → enable با کد. غیرفعال‌سازی نیازمند کد معتبر.
export async function onRequestGet({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { allowNoMfa: true }); if (err) return err;
  const r = await env.DB.prepare("SELECT totp_secret FROM users WHERE id=?").bind(s.uid).first();
  return json({ enabled: !!r?.totp_secret, encrypted: !!env.HMT_MFA_KEY });
}
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { mutating: true, allowNoMfa: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const u = await env.DB.prepare("SELECT totp_secret,totp_pending,totp_last FROM users WHERE id=?").bind(s.uid).first();
  if (b.action === "setup") {
    if (u.totp_secret) return json({ error: "already_enabled" }, 409);
    const sec = newSecret(); await env.DB.prepare("UPDATE users SET totp_pending=? WHERE id=?").bind(await sealSecret(env, sec), s.uid).run();
    return json({ ok: true, secret: sec, otpauth: `otpauth://totp/HMT12856:${encodeURIComponent(s.username)}?secret=${sec}&issuer=HMT12856&digits=6&period=30`, note: "این راز فقط همین یک‌بار نمایش داده می‌شود." });
  }
  if (b.action === "enable") {
    const sec = await openSecret(env, u.totp_pending); if (!sec) return json({ error: "no_pending_setup" }, 400);
    const st = await verifyTotp(sec, String(b.code || ""), 0); if (!st) return json({ error: "invalid_code" }, 400);
    await env.DB.prepare("UPDATE users SET totp_secret=totp_pending,totp_pending=NULL,totp_last=? WHERE id=?").bind(st, s.uid).run();
    await audit(env, "mfa_enabled", s.username, request); return json({ ok: true });
  }
  if (b.action === "disable") {
    if (env.HMT_RELAX_OWNER_SECURITY !== "1" && !(s.stepup_until && Date.parse(s.stepup_until) > Date.now())) return json({ error: "stepup_required" }, 401);
    const sec = await openSecret(env, u.totp_secret); if (!sec) return json({ error: "not_enabled" }, 400);
    const st = await verifyTotp(sec, String(b.code || ""), u.totp_last); if (!st) return json({ error: "invalid_code" }, 400);
    await env.DB.prepare("UPDATE users SET totp_secret=NULL,totp_pending=NULL,totp_last=0 WHERE id=?").bind(s.uid).run();
    await audit(env, "mfa_disabled", s.username, request); return json({ ok: true });
  }
  return json({ error: "unsupported_action" }, 400);
}
