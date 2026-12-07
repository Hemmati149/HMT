import { json } from "../_lib.js";
// چهار تیکر بازار. هیچ مقدار ساختگی تولید نمی‌شود: بدون منبع پیکربندی‌شده => UNAVAILABLE
// مقدارها را یک Worker/Cron مجاز در KV (کلید ticker:<market>) می‌نویسد، با قرارداد زیر:
// {value,unit,change,direction,sourceId,sourceName,sourceUrl,fetchedAt,sourceTime,status,licenseStatus}
const MARKETS = ["bourse", "farabourse", "commodity_energy", "crypto"];
const STALE_MS = 15 * 60 * 1000;
export async function onRequestGet({ env }) {
  const now = Date.now();
  const items = await Promise.all(MARKETS.map(async (m) => {
    let v = null;
    try { v = env.HMT_KV ? JSON.parse((await env.HMT_KV.get("ticker:" + m)) || "null") : null; } catch (_) {}
    if (!v) return { market: m, status: "UNAVAILABLE", reason: env.HMT_KV ? "no_provider_data" : "kv_not_bound" };
    const age = now - Date.parse(v.fetchedAt || 0);
    return { market: m, ...v, freshness: age, status: age > STALE_MS ? "STALE" : v.status || "OK" };
  }));
  return json({ items, checkedAt: new Date(now).toISOString() }, 200, { "Cache-Control": "public, max-age=15" });
}
