import { json } from "../../_lib.js";
import { KINDS, tehranDate, pick } from "../../_daily.js";
// محتوای امروز: از D1 (CMS) و در نبود آن از seed. عمومی و cacheable؛ هیچ داده خصوصی ندارد.
export async function onRequestGet({ request, env }) {
  const date = tehranDate(); let seed = null, source = "cms";
  const getSeed = async () => seed || (seed = await (await env.ASSETS.fetch(new URL("/data/daily-seed.json", request.url))).json());
  const out = { date, tz: "Asia/Tehran", items: {}, source: {} }, poems = [];
  for (const k of KINDS) {
    let rows = [];
    try { rows = env.DB ? (await env.DB.prepare("SELECT id,data,pin_date FROM daily_items WHERE kind=? AND active=1 ORDER BY sort,id").bind(k).all()).results.map((r) => ({ ...JSON.parse(r.data), id: r.id, pin_date: r.pin_date })) : []; } catch (_) {}
    let from = "cms";
    if (!rows.length) { try { rows = (await getSeed())[k] || []; from = "seed"; } catch (_) { from = "unavailable"; } }
    out.items[k] = pick(rows, date); out.source[k] = from;
    if (k === "poem") poems.push(...rows.slice(0, 40).map((x) => ({ text: x.text, poet: x.poet })));
  }
  out.poems = poems;
  return json(out, 200, { "Cache-Control": "public, max-age=300" });
}
