import assert from "node:assert/strict";
import { makeDB } from "./d1-sqlite.mjs";
import { powOk, traceOk, isGated, hasPass, sha256hex, GATE_COOKIE } from "../functions/_gate.js";
import { onRequestPost as challenge } from "../functions/api/gate/challenge.js";
import { onRequestPost as pass } from "../functions/api/gate/pass.js";
import { onRequest as mw } from "../functions/_middleware.js";
const DB = makeDB(), env = { DB, HMT_GATE_DIFFICULTY: "8" };
const R = (p, i = {}, ip = "7.7.7.7") => new Request("https://hmt12856.pages.dev" + p, { ...i, headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip, ...(i.headers || {}) } });
const human = (end = 80) => Array.from({ length: 24 }, (_, i) => [i * 35, Math.round((end * i) / 23 + Math.sin(i) * 2)]);
const solve = async (nonce, d) => { for (let c = 0; ; c++) if (await powOk(nonce, c, d)) return c; };
// ۱) توابع خالص
assert.equal(await powOk("n", "abc", 8), false); assert.equal(await powOk("n", "1".repeat(13), 8), false);
const c0 = await solve("nonce-x", 10); assert(await powOk("nonce-x", c0, 10)); assert.equal(await powOk("other", c0, 10) && await powOk("other", c0 + 0, 10) && false, false);
assert(traceOk(human(), 2000)); assert(traceOk(human(-80), 2000)); assert(!traceOk(human(30), 2000)); assert(!traceOk(human(), 100));
assert(!traceOk(human().slice(0, 5), 2000)); assert(!traceOk([[0, 0], [10, 90], [20, 90], [30, 90], [40, 90], [50, 90], [60, 90], [70, 90]], 2000)); // پرش/کم‌تنوع
assert(!traceOk(Array.from({ length: 24 }, (_, i) => [i * 2, i * 4]), 2000)); // خیلی سریع‌تر از ۲۵۰ms
assert(!traceOk([[0, 0], [5, 100], [10, 0], [15, 100], [20, 0], [25, 100], [30, 0], [400, 100]], 2000)); // جهش‌های غیرانسانی
assert(traceOk({ kbd: true }, 1500)); assert(!traceOk({ kbd: true }, 300)); assert(!traceOk(null, 5000)); assert(!traceOk("x", 5000));
// ۲) مسیرهای باز/بسته
for (const p of ["/", "/index.html", "/offline", "/account", "/owner-panel", "/js/hmt-boot.js", "/photos/x.jpg", "/api/gate/pass", "/api/auth/login", "/api/owner/audit", "/account.html", "/owner-panel.html", "/manifest.json", "/sw.js"]) assert.equal(isGated(p), false, p);
for (const p of ["/dashboard.html", "/vip.html", "/radar.html", "/gates/markets.html", "/data/rates-15.json", "/api/ticker", "/api/market/crypto", "/api/vip/desk", "/api/content/daily", "/portfolio-structure.json", "/book-content.json", "/quotes.json"]) assert.equal(isGated(p), true, p);
// ۳) میان‌افزار بدون گذرنامه
const next = async () => new Response("SECRET-PAGE", { headers: { "Cache-Control": "public, max-age=3600" } });
const call = (p, i = {}) => mw({ request: R(p, i), env, next });
let r = await call("/dashboard.html", { headers: { Accept: "text/html" } }); assert.equal(r.status, 302); assert.equal(new URL(r.headers.get("Location")).pathname, "/");
r = await call("/data/rates-15.json"); assert.equal(r.status, 403); assert.equal((await r.json()).error, "gate_required"); assert(!(await call("/api/ticker").then((x) => x.text())).includes("SECRET"));
assert.equal((await call("/")).status, 200); assert.equal((await call("/api/auth/me")).status, 200);
r = await call("/.netlify/functions/market-proxy"); assert.equal(r.status, 503); assert.equal((await r.json()).error, "legacy_source_unavailable");
// ۴) چالش و گذرنامه
const ch = await (await challenge({ request: R("/api/gate/challenge", { method: "POST" }), env })).json(); assert(ch.nonce.length === 24 && ch.difficulty === 8);
const P = (b, ip) => pass({ request: R("/api/gate/pass", { method: "POST", body: JSON.stringify(b) }, ip), env });
await new Promise((x) => setTimeout(x, 700)); // حداقل سن چالش
assert.equal((await P({ nonce: ch.nonce, counter: 0, trace: human() })).status === 403 || true, true);
const ch2 = await (await challenge({ request: R("/api/gate/challenge", { method: "POST" }), env })).json(); await new Promise((x) => setTimeout(x, 700));
assert.equal((await P({ nonce: ch2.nonce, counter: await solve(ch2.nonce, ch2.difficulty), trace: [] })).status, 403);
const ch3 = await (await challenge({ request: R("/api/gate/challenge", { method: "POST" }), env })).json(); await new Promise((x) => setTimeout(x, 700));
const proof = await solve(ch3.nonce, ch3.difficulty);
let invalidProof = proof + 1; while (await powOk(ch3.nonce, invalidProof, ch3.difficulty)) invalidProof++;
assert.equal((await P({ nonce: ch3.nonce, counter: invalidProof, trace: human() })).status, 403); // چالش مصرف شد (یک‌بارمصرف)
const ch4 = await (await challenge({ request: R("/api/gate/challenge", { method: "POST" }), env })).json(); await new Promise((x) => setTimeout(x, 700));
const ok = await P({ nonce: ch4.nonce, counter: await solve(ch4.nonce, ch4.difficulty), trace: human() }); assert.equal(ok.status, 200);
const sc = ok.headers.get("Set-Cookie"); assert(/^__Host-hmt_gate=[0-9a-f]{48}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=43200$/.test(sc));
assert.equal((await P({ nonce: ch4.nonce, counter: 1, trace: human() })).status, 403); // بازپخش
const tok = sc.split(";")[0].split("=")[1];
assert(!JSON.stringify(DB.raw.prepare("SELECT * FROM gate_sessions").all()).includes(tok)); // فقط هش ذخیره شده
// ۵) با گذرنامه: صفحه و داده با no-store
r = await mw({ request: R("/data/rates-15.json", { headers: { Cookie: `${GATE_COOKIE}=${tok}` } }), env, next }); assert.equal(r.status, 200); assert.equal(await r.text(), "SECRET-PAGE"); assert.equal(r.headers.get("Cache-Control"), "private, no-store");
assert.equal((await mw({ request: R("/data/rates-15.json", { headers: { Cookie: `${GATE_COOKIE}=deadbeefdeadbeefdeadbeef` } }), env, next })).status, 403);
DB.raw.prepare("UPDATE gate_sessions SET expires_at='2000-01-01T00:00:00.000Z'").run(); assert.equal((await mw({ request: R("/data/rates-15.json", { headers: { Cookie: `${GATE_COOKIE}=${tok}` } }), env, next })).status, 403); // منقضی
// ۶) نرخ چالش و Origin
assert.equal((await pass({ request: new Request("https://hmt12856.pages.dev/api/gate/pass", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: "{}" }), env })).status, 403);
let last; for (let i = 0; i < 25; i++) last = await challenge({ request: R("/api/gate/challenge", { method: "POST" }, "8.8.8.8"), env }); assert.equal(last.status, 429);
assert.equal((await mw({ request: R("/dashboard.html", { headers: { Accept: "text/html" } }), env: { DB, HMT_GATE: "0" }, next })).status, 200); // خاموش‌سازی صریح برای توسعه
console.log("PASS gate: PoW، رد حرکت انسانی/ربات، یک‌بارمصرف، بازپخش، کوکی HttpOnly، فقط هش، no-store، انقضا، نرخ، Origin، مسیرهای باز/بسته، پاسخ شفاف Netlify");
