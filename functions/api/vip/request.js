import { verifyTurnstile } from "../../_turnstile.js";
import { isPublic, json, sameOrigin, audit } from "../../_lib.js";
// درخواست عضویت عمومی (بدون ورود). محدودیت نرخ: ۳ درخواست در ساعت برای هر IP؛ طول ورودی‌ها محدود؛ فقط متن ذخیره می‌شود.
export async function onRequestPost({ request, env }) {
  if (isPublic(env)) return json({ error: "not_found" }, 404);
  if (!env.DB) return json({ error: "backend_not_configured" }, 503);
  if (!sameOrigin(request)) return json({ error: "origin_rejected" }, 403);
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (b.website) return json({ ok: true }); // honeypot
  if (!(await verifyTurnstile(env, b["cf-turnstile-response"], request.headers.get("CF-Connecting-IP") || "")).ok) return json({ error: "turnstile_failed" }, 400);
  const c = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
  const contact = c(b.contact, 120); if (contact.length < 4) return json({ error: "contact_required" }, 400);
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const n = await env.DB.prepare("SELECT COUNT(*) n FROM vip_requests WHERE ip=? AND created_at>?").bind(ip, new Date(Date.now() - 36e5).toISOString()).first();
  if (n && n.n >= 3) return json({ error: "rate_limited" }, 429);
  await env.DB.prepare("INSERT INTO vip_requests (name,username,contact,note,ip,created_at) VALUES (?,?,?,?,?,?)").bind(c(b.name, 80), c(b.username, 32).toLowerCase(), contact, c(b.note, 500), ip, new Date().toISOString()).run();
  await audit(env, "vip_request", null, request);
  return json({ ok: true, message: "درخواست شما ثبت شد؛ پس از بررسی با شما تماس گرفته می‌شود." }, 201);
}
