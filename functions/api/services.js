import { isPublic, json, getSession, rank } from "../_lib.js";
// فهرست خدمات بر اساس سطح کاربر (سمت سرور). عمومی: data/services.json (min_tier پیش‌فرض guest)؛ محافظت‌شده: جدول D1 «services» با فیلد min_tier.
// آیتم قفل‌شده فقط به‌صورت شمارش برمی‌گردد (نام و لینک فاش نمی‌شود).
export async function onRequestGet({ request, env }) {
  const s = env.DB ? await getSession(request, env) : null, role = isPublic(env) ? "proplus" : s ? s.role : "guest"; // نسخه‌ی عمومی: همه‌ی خدمات (جز owner_only)
  let pub = []; try { pub = (await (await env.ASSETS.fetch(new URL("/data/services.json", request.url))).json()).items || []; } catch (_) {}
  let gated = []; try { gated = env.DB ? (await env.DB.prepare("SELECT data FROM services").all()).results.map((r) => JSON.parse(r.data)) : []; } catch (_) {}
  const all = [...pub, ...gated].filter((x) => x && x.is_active !== false);
  const ok = (x) => (x.owner_only ? role === "owner" : rank(role) >= rank(x.min_tier || "guest"));
  const items = all.filter(ok).sort((a, b) => (a.order || 0) - (b.order || 0));
  return json({ role, items, lockedCount: all.length - items.length }, 200, { Vary: "Cookie" });
}
