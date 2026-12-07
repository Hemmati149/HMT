import { json } from "../_lib.js";
// مقالات و محتوای دروازه‌ی میراث (فقط موارد فعال). پشت دروازه‌ی سکان؛ داده‌ی خصوصی ندارد.
export async function onRequestGet({ request, env }) {
  const kind = new URL(request.url).searchParams.get("kind") === "legacy" ? "legacy" : "article";
  let rows = []; try { rows = env.DB ? (await env.DB.prepare("SELECT id,title,tag,body,updated_at FROM articles WHERE kind=? AND active=1 ORDER BY sort,id DESC").bind(kind).all()).results : []; } catch (_) {}
  return json({ kind, items: rows }, 200, { "Cache-Control": "private, max-age=60" });
}
