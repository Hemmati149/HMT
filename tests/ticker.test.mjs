import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/ticker.js";
const now = Date.now();
const rows = new Map([
  ["ticker:crypto", JSON.stringify({ value: 65000, unit: "USD", symbol: "BTC", sourceName: "CoinGecko", fetchedAt: new Date(now).toISOString(), status: "OK" })],
  ["ticker:metals", JSON.stringify({ value: 30, sourceName: "Old feed", fetchedAt: new Date(now - 20 * 60 * 1000).toISOString(), status: "OK" })],
  ["ticker:news", JSON.stringify({ title: "خبر بدون زمان", sourceName: "Feed" })]
]);
const env = { HMT_KV: { get: async (k) => rows.get(k) || null } };
const res = await onRequestGet({ env });
const { items } = await res.json();
assert.deepEqual(items.map((x) => x.market), ["bourse", "crypto", "metals", "news"]);
assert.equal(items[0].status, "UNAVAILABLE");
assert.equal(items[1].status, "OK");
assert.equal(items[2].status, "STALE");
assert.equal(items[3].status, "UNAVAILABLE");
assert.equal(items[3].value, undefined);
console.log("PASS ticker: چهار دستهٔ ثابت، دادهٔ معتبر، تشخیص کهنگی و رد payload ناقص");
