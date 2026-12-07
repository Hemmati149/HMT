// ۲۵۰ رمزارز برتر از CoinGecko (رتبه/قیمت زنده). در شکست: UNAVAILABLE، بدون داده ساختگی.
// اختیاری: Secret با نام COINGECKO_API_KEY (Demo key) برای سقف نرخ بهتر.
import { json } from "../../_lib.js";
export async function onRequestGet({ env }) {
  const key = "registry:crypto", now = Date.now();
  try {
    const hit = env.HMT_KV ? JSON.parse((await env.HMT_KV.get(key)) || "null") : null;
    if (hit && now - hit.at < 5 * 60 * 1000) return json({ ok: true, ...hit, cached: true }, 200, { "Cache-Control": "public, max-age=60" });
    const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
    const h = { Accept: "application/json" }; if (env.COINGECKO_API_KEY) h["x-cg-demo-api-key"] = env.COINGECKO_API_KEY;
    const r = await fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&price_change_percentage=24h", { signal: c.signal, headers: h });
    clearTimeout(t); if (!r.ok) throw new Error("CoinGecko HTTP " + r.status);
    const rows = (await r.json()).map((x) => ({ sym: String(x.symbol).toUpperCase(), name: x.name, rank: x.market_cap_rank, price: x.current_price, change24h: x.price_change_percentage_24h, mcap: x.market_cap }));
    const out = { at: now, fetchedAt: new Date(now).toISOString(), source: "CoinGecko", unit: "USD", rows };
    if (env.HMT_KV) await env.HMT_KV.put(key, JSON.stringify(out), { expirationTtl: 3600 });
    return json({ ok: true, ...out }, 200, { "Cache-Control": "public, max-age=60" });
  } catch (e) {
    const stale = env.HMT_KV ? JSON.parse((await env.HMT_KV.get(key).catch(() => null)) || "null") : null;
    if (stale) return json({ ok: true, ...stale, stale: true }, 200);
    return json({ ok: false, error: "crypto-source-unavailable", message: String(e.message || "").slice(0, 100) }, 502);
  }
}
