import { json, requireRole } from "../../_lib.js";
// فقط مالک: گزارش ورود/خروج، آمار نشست‌ها (بدون رمز یا داده محرمانه)
export async function onRequestGet({ request, env }) {
  const { err } = await requireRole(request, env, "owner");
  if (err) return err;
  const events = (await env.DB.prepare("SELECT ts,type,actor,ip,detail FROM audit_events ORDER BY id DESC LIMIT 200").all()).results;
  const stats = await env.DB.prepare(
    "SELECT (SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM sessions WHERE expires_at>?) active_sessions,(SELECT COUNT(*) FROM audit_events WHERE type='login_fail') failed_logins,(SELECT COUNT(*) FROM audit_events WHERE type='login_ok') ok_logins"
  ).bind(new Date().toISOString()).first();
  return json({ stats, events });
}
