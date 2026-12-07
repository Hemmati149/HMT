import { isGated, hasPass } from "./_gate.js";
// میان‌افزار سراسری: دروازه‌ی سکان + پاسخ شفاف برای توابع قدیمی Netlify (که روی Cloudflare وجود ندارند)
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url), path = url.pathname;
  if (path.startsWith("/.netlify/functions/")) return new Response(JSON.stringify({ ok: false, error: "legacy_source_unavailable", message: "این بخش روی میزبان جدید هنوز به منبع زنده وصل نیست" }), { status: 503, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  if (env.HMT_GATE === "0" || !env.DB || !isGated(path)) return next();
  if (await hasPass(request, env)) { const r = await next(); const h = new Response(r.body, r); h.headers.set("Cache-Control", "private, no-store"); return h; }
  if (request.method === "GET" && (request.headers.get("Accept") || "").includes("text/html")) return Response.redirect(new URL("/", url), 302);
  return new Response(JSON.stringify({ error: "gate_required" }), { status: 403, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
