import assert from "node:assert/strict";
import { run } from "../workers/monitor/index.js";
const kv = new Map(), env = { HMT_KV: { put: async (k, v) => kv.set(k, v), get: async (k) => kv.get(k) ?? null } };
let log = await run(env, async () => new Response(JSON.stringify({ bitcoin: { usd: 100, usd_24h_change: -1.234, last_updated_at: 1700000000 } })));
const t = JSON.parse(kv.get("ticker:crypto")); assert(t.value === 100 && t.direction === "down" && t.change === -1.23 && t.sourceName === "CoinGecko" && t.status === "OK" && log.providers.tsetmc === "not-configured");
kv.clear(); log = await run(env, async () => { throw new Error("down"); }); assert.equal(kv.get("ticker:crypto"), undefined); assert(log.providers.coingecko.startsWith("fail"));
console.log("PASS monitor: نوشتن تیکر با قرارداد کامل، عدم نوشتن در شکست (بدون داده ساختگی)");
