// پروکسی فقط‌خواندنی TSETMC (پورت از api-market-tsetmc.js نتلیفای). فهرست مجاز عملیات؛ ورودی اعتبارسنجی می‌شود.
// توجه: دسترسی به cdn.tsetmc.com از شبکه Cloudflare تضمین نشده؛ در شکست، 502 صادقانه برمی‌گردد و داده ساختگی ساخته نمی‌شود.
import { json } from "../../_lib.js";
const BASE = "https://cdn.tsetmc.com/api/";
async function pull(path) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 5000);
  try {
    const r = await fetch(BASE + path, { signal: c.signal, headers: { Accept: "application/json", "User-Agent": "HMT12856-CF/1.0" } });
    if (!r.ok) throw new Error("TSETMC HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
const cache = (s) => ({ "Cache-Control": `public, max-age=${s}, stale-while-revalidate=${s * 2}` });
export async function onRequestGet({ request }) {
  const q = new URL(request.url).searchParams, op = String(q.get("op") || "");
  const code = String(q.get("code") || "");
  try {
    if (op === "search") {
      const term = String(q.get("q") || "").trim();
      if (!term || term.length > 60 || /[<>"'\\/?#%]/.test(term)) return json({ ok: false, error: "invalid-query" }, 400);
      const d = await pull("Instrument/GetInstrumentSearch/" + encodeURIComponent(term));
      return json({ ok: true, rows: Array.isArray(d.instrumentSearch) ? d.instrumentSearch.slice(0, 80) : [] }, 200, cache(20));
    }
    if (op === "quote" || op === "chart" || op === "daily") {
      if (!/^\d{1,24}$/.test(code)) return json({ ok: false, error: "invalid-code" }, 400);
      const p = op === "quote" ? "ClosingPrice/GetClosingPriceInfo/" + code : op === "chart" ? "ClosingPrice/GetChartData/" + code + "/D" : "ClosingPrice/GetClosingPriceDailyList/" + code + "/0";
      const d = await pull(p);
      return json(op === "quote" ? { ok: true, closingPriceInfo: d.closingPriceInfo || d || {} } : d, 200, cache(op === "quote" ? 15 : 60));
    }
    if (op === "watch") {
      const d = await pull("ClosingPrice/GetMarketWatch?market=0&" + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, i) => `paperTypes[${i}]=${n}`).join("&") + "&withBestLimits=false&hEven=0&RefID=0");
      return json({ ok: true, rows: d.marketwatch || d.marketWatch || [] }, 200, cache(20));
    }
    if (op === "overview") return json(await pull("MarketData/GetMarketOverview/1"), 200, cache(30));
    if (op === "index") {
      const n = String(q.get("n") || "1");
      if (!["1", "2"].includes(n)) return json({ ok: false, error: "invalid-index" }, 400);
      return json(await pull("Index/GetIndexB1LastAll/SelectedIndexes/" + n), 200, cache(30));
    }
    return json({ ok: false, error: "unsupported-operation" }, 400);
  } catch (e) {
    return json({ ok: false, error: "tsetmc-unavailable", message: String(e.message || "provider-error").slice(0, 120) }, 502);
  }
}
