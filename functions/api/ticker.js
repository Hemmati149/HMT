import { json } from "../_lib.js";
// چهار تیکر مستقل: بورس، رمزارز، فلزات و خبر. فقط دادهٔ معتبر Worker از KV خوانده می‌شود.
// نبود منبع/داده یعنی UNAVAILABLE؛ هیچ قیمت یا خبر نمونه‌ای به‌عنوان دادهٔ زنده نمایش داده نمی‌شود.
const MARKETS = ["bourse", "crypto", "metals", "news"];
const STALE_MS = 15 * 60 * 1000;
const unavailable = (market, reason) => ({ market, status: "UNAVAILABLE", reason });
export async function onRequestGet({ env }) {
  const now = Date.now();
  const items = await Promise.all(MARKETS.map(async (market) => {
    let value = null;
    try { value = env.HMT_KV ? JSON.parse((await env.HMT_KV.get("ticker:" + market)) || "null") : null; } catch (_) {}
    if (!value || !Number.isFinite(Number(value.value)) || Number(value.value) <= 0 || !value.sourceName || !value.fetchedAt) {
      return unavailable(market, env.HMT_KV ? "no_valid_provider_data" : "kv_not_bound");
    }
    const fetched = Date.parse(value.fetchedAt);
    if (!Number.isFinite(fetched)) return unavailable(market, "invalid_timestamp");
    const age = Math.max(0, now - fetched);
    return { market, ...value, freshness: age, status: age > STALE_MS ? "STALE" : (value.status || "OK") };
  }));
  return json({ items, checkedAt: new Date(now).toISOString() }, 200, { "Cache-Control": "public, max-age=15" });
}
