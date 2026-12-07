// Worker زمان‌بندی‌شده (Cron) برای پایش مستقل از مرورگر. Pages Functions خودشان Cron ندارند؛ این Worker جدا مستقر می‌شود.
// خروجی: KV کلید ticker:<market> با قرارداد تیکر. بازارهایی که provider مجاز ندارند نوشته نمی‌شوند (=UNAVAILABLE در سایت).
export default {
  async scheduled(_e, env, ctx) { ctx.waitUntil(run(env)); },
  async fetch(_r, env) { return new Response(JSON.stringify({ ok: true, last: await env.HMT_KV.get("monitor:last") }), { headers: { "Content-Type": "application/json" } }); }
};
export async function run(env, fetchImpl = fetch) {
  const log = { at: new Date().toISOString(), providers: {} };
  try { // رمزارز: CoinGecko (بیت‌کوین به‌عنوان نماینده‌ی تیکر؛ مجوز/attribution طبق شرایط CoinGecko)
    const h = { Accept: "application/json" }; if (env.COINGECKO_API_KEY) h["x-cg-demo-api-key"] = env.COINGECKO_API_KEY;
    const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
    const r = await fetchImpl("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true", { headers: h, signal: c.signal }); clearTimeout(t);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const b = (await r.json()).bitcoin, ch = Number(b.usd_24h_change);
    await env.HMT_KV.put("ticker:crypto", JSON.stringify({ value: b.usd, unit: "USD", change: Number.isFinite(ch) ? Math.round(ch * 100) / 100 : null, direction: ch > 0 ? "up" : ch < 0 ? "down" : "flat", symbol: "BTC", sourceId: "coingecko", sourceName: "CoinGecko", sourceUrl: "https://www.coingecko.com/", fetchedAt: new Date().toISOString(), sourceTime: b.last_updated_at ? new Date(b.last_updated_at * 1000).toISOString() : null, status: "OK", method: "simple/price", licenseStatus: "attribution-required" }), { expirationTtl: 3600 });
    log.providers.coingecko = "ok";
  } catch (e) { log.providers.coingecko = "fail: " + String(e.message || e).slice(0, 80); }
  // بورس/فرابورس/کالا: provider مجاز و تأییدشده وجود ندارد → نوشته نمی‌شود (سایت UNAVAILABLE نشان می‌دهد)
  log.providers.tsetmc = "not-configured"; log.providers.commodity = "not-configured";
  await env.HMT_KV.put("monitor:last", JSON.stringify(log), { expirationTtl: 86400 });
  return log;
}
