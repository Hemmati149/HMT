import assert from "node:assert/strict";
import { onRequestGet as g } from "../functions/api/market/crypto.js";
globalThis.fetch = async () => new Response(JSON.stringify([{ symbol: "btc", name: "Bitcoin", market_cap_rank: 1, current_price: 1, price_change_percentage_24h: 2, market_cap: 3 }]));
let r = await (await g({ env: {} })).json(); assert(r.ok && r.rows[0].sym === "BTC" && r.source === "CoinGecko");
globalThis.fetch = async () => { throw new Error("down"); };
const f = await g({ env: {} }); assert.equal(f.status, 502); assert.equal((await f.json()).ok, false);
console.log("PASS crypto: نگاشت CoinGecko و شکست صادقانه 502");
