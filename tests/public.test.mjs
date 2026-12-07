import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeDB } from "./d1-sqlite.mjs";
import { onRequestPost as register } from "../functions/api/auth/register.js";
import { onRequestPost as redeem } from "../functions/api/auth/redeem.js";
import { onRequestPost as vreq } from "../functions/api/vip/request.js";
import { onRequestGet as desk } from "../functions/api/vip/desk.js";
import { onRequestGet as services } from "../functions/api/services.js";
import { onRequestGet as ent } from "../functions/api/me/entitlements.js";
const struct = readFileSync(new URL("../portfolio-structure.json", import.meta.url), "utf8");
const DB = makeDB(), now = new Date().toISOString();
const ASSETS = { fetch: async (u) => new Response(String(u).includes("services") ? JSON.stringify({ items: [{ id: "p", name: "عمومی" }, { id: "v", name: "ویژه", min_tier: "vip" }, { id: "o", name: "مالک", owner_only: true }] }) : struct) };
const env = { DB, ASSETS }; // HMT_PUBLIC_MODE تنظیم نشده = نسخه‌ی عمومی (پیش‌فرض)
await DB.prepare("INSERT INTO vip_notes (data,updated_at) VALUES (?,?)").bind(JSON.stringify({ symbol: "فولاد", entryZone: "۱" }), now).run();
await DB.prepare("INSERT INTO services (id,data) VALUES ('g',?)").bind(JSON.stringify({ id: "g", name: "قفل‌شده قبلی", min_tier: "proplus" })).run();
const R = (p, i = {}) => new Request("https://x.dev" + p, { ...i, headers: { "Content-Type": "application/json", "CF-Connecting-IP": "4.4.4.4" } });
// ثبت‌نام/کد/درخواست عضویت: غیرفعال (۴۰۴)
for (const [fn, p] of [[register, "/api/auth/register"], [redeem, "/api/auth/redeem"], [vreq, "/api/vip/request"]]) assert.equal((await fn({ request: R(p, { method: "POST", body: JSON.stringify({ username: "abc", password: "x".repeat(12), code: "HMT-AAAA-BBBB", contact: "@abcd" }) }), env })).status, 404, p);
assert.equal(DB.raw.prepare("SELECT COUNT(*) n FROM users").get().n, 0); // هیچ حسابی ساخته نشد
// میز VIP بدون ورود و بدون سطح
const d = await desk({ request: R("/api/vip/desk"), env }); assert.equal(d.status, 200); const dj = await d.json(); assert.equal(dj.notes.length, 1); assert.equal(dj.structure.n, 464); assert(dj.pending.length >= 4);
// خدمات: همه جز owner_only
const sv = await (await services({ request: R("/api/services"), env })).json(); assert.deepEqual(sv.items.map((x) => x.id).sort(), ["g", "p", "v"]); assert.equal(sv.lockedCount, 1);
// امکانات: همه‌ی ویژگی‌ها جز پنل مالک
const e = await (await ent({ request: R("/api/me/entitlements"), env })).json(); assert.equal(e.role, "public"); assert(e.features.length >= 5 && !e.features.includes("owner_panel") && e.locked.includes("owner_panel"));
// نسخه‌ی عضویت‌دار با HMT_PUBLIC_MODE=0 همچنان قفل می‌کند
assert.equal((await desk({ request: R("/api/vip/desk"), env: { ...env, HMT_PUBLIC_MODE: "0" } })).status, 401);
console.log("PASS public: بدون ثبت‌نام/سطح، میز VIP و خدمات برای همه، پنل مالک قفل؛ حالت عضویت‌دار با HMT_PUBLIC_MODE=0 سالم");
