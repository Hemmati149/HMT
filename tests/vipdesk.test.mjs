import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeDB } from "./d1-sqlite.mjs";
import { hashPassword } from "../functions/_lib.js";
import { onRequestPost as login } from "../functions/api/auth/login.js";
import { onRequestGet as desk, PENDING } from "../functions/api/vip/desk.js";
import { onRequestGet as nget, onRequestPost as npost } from "../functions/api/owner/vipnotes.js";
const struct = readFileSync(new URL("../portfolio-structure.json", import.meta.url), "utf8");
const DB = makeDB(), env = { DB, HMT_RELAX_OWNER_SECURITY: "1", HMT_PUBLIC_MODE: "0", ASSETS: { fetch: async () => new Response(struct) } }, now = new Date().toISOString();
for (const [u, r] of [["boss", "owner"], ["vip1", "vip"], ["mem1", "member"], ["sup1", "supporter"]]) await DB.prepare("INSERT INTO users (username,role,pass_hash,created_at) VALUES (?,?,?,?)").bind(u, r, await hashPassword("pass-" + u + "-12345"), now).run();
const R = (p, i = {}, S) => new Request("https://x.dev" + p, { ...i, headers: { "Content-Type": "application/json", "CF-Connecting-IP": "3.3.3.3", ...(S ? { Cookie: S.c, "X-HMT-CSRF": S.csrf } : {}) } });
const ses = async (u) => { const r = await login({ request: R("/api/auth/login", { method: "POST", body: JSON.stringify({ username: u, password: "pass-" + u + "-12345" }) }), env }); return { c: r.headers.get("Set-Cookie").split(";")[0], csrf: (await r.json()).csrf }; };
const O = await ses("boss"), V = await ses("vip1"), M = await ses("mem1"), SP = await ses("sup1");
const D = (S) => desk({ request: R("/api/vip/desk", {}, S), env }), P = (b, S = O) => npost({ request: R("/api/owner/vipnotes", { method: "POST", body: JSON.stringify(b) }, S), env });
// دسترسی: بدون نشست 401؛ عضو/حامی 403؛ VIP و مالک 200
assert.equal((await D()).status, 401); assert.equal((await D(M)).status, 403); assert.equal((await D(SP)).status, 403); assert.equal((await D(V)).status, 200); assert.equal((await D(O)).status, 200);
// پاسخ ۴۰۳ هیچ داده‌ی محافظت‌شده‌ای ندارد
await P({ data: { symbol: "فولاد", entryZone: "۴۰۰۰-۴۱۰۰", target: "۴۸۰۰", support: "۳۹۰۰", note: "یادداشت خصوصی" } });
const leak = await (await D(M)).text(); assert(!leak.includes("فولاد") && !leak.includes("یادداشت خصوصی") && !leak.includes("pending") && !leak.includes("n\":464"));
const body = await (await D(V)).json(); assert.equal(body.notes.length, 1); assert.equal(body.notes[0].symbol, "فولاد"); assert.equal(body.structure.n, 464); assert.equal(body.pending.length, PENDING.length); assert(body.pending.every((x) => x.needs && x.title));
// ویرایش/غیرفعال/حذف و اعتبارسنجی
const id = body.notes[0].id;
assert.equal((await P({ id, data: { symbol: "فولاد", note: "ویرایش" }, active: false })).status, 200); assert.equal((await (await D(V)).json()).notes.length, 0);
assert.equal((await P({ data: { symbol: "   " } })).status, 400); assert.equal((await P({ id: 999, data: { symbol: "X" } })).status, 404);
assert.equal((await P({ data: { symbol: "A", note: "x".repeat(5000) } })).status, 201); const n2 = (await (await nget({ request: R("/api/owner/vipnotes", {}, O), env })).json()).notes; assert(n2.every((x) => x.data.note.length <= 600));
assert.equal((await P({ data: { symbol: "Z" } }, V)).status, 403); assert.equal((await nget({ request: R("/api/owner/vipnotes", {}, V), env })).status, 403);
assert.equal((await P({ action: "delete", id })).status, 200);
// CSRF: بدون هدر رد می‌شود
assert.equal((await npost({ request: new Request("https://x.dev/api/owner/vipnotes", { method: "POST", headers: { "Content-Type": "application/json", Cookie: O.c }, body: JSON.stringify({ data: { symbol: "Q" } }) }), env })).status, 403);
console.log("PASS vipdesk: دسترسی سمت سرور (۴۰۱/۴۰۳/۲۰۰)، نشت صفر برای غیر VIP، یادداشت‌های VIP CRUD، ساختار پرتفوی، بخش‌های pending صادقانه، CSRF");
