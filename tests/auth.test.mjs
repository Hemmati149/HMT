import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../functions/_lib.js";
import { onRequestPost as login } from "../functions/api/auth/login.js";
import { onRequestGet as me } from "../functions/api/auth/me.js";
import { onRequestPost as logout } from "../functions/api/auth/logout.js";
import { onRequestGet as auditGet } from "../functions/api/owner/audit.js";
import { onRequestGet as ticker } from "../functions/api/ticker.js";

// D1 ساختگی حداقلی در حافظه، فقط برای آزمون منطق
const T = { users: [], sessions: [], att: new Map(), audit: [] };
const db = { prepare(sql) { const base = { all: async () => ({ results: T.audit.slice().reverse().map((e) => ({ ts: e[0], type: e[1], actor: e[2] })) }) }; return { ...base, bind(...a) { const q = { sql, a };
  q.first = async () => {
    if (/FROM login_attempts/.test(sql)) return T.att.get(a[0]) || null;
    if (/FROM users WHERE username/.test(sql)) return T.users.find((u) => u.username === a[0]) || null;
    if (/FROM sessions s JOIN users/.test(sql)) { const s = T.sessions.find((x) => x.token_hash === a[0]); if (!s) return null; const u = T.users.find((x) => x.id === s.user_id); return { ...s, uid: u.id, username: u.username, role: u.role, disabled: u.disabled }; }
    if (/COUNT/.test(sql)) return { users: T.users.length, active_sessions: T.sessions.length, failed_logins: T.audit.filter((e) => e[1] === "login_fail").length, ok_logins: T.audit.filter((e) => e[1] === "login_ok").length };
  };
  q.all = async () => ({ results: T.audit.slice().reverse().map((e) => ({ ts: e[0], type: e[1], actor: e[2] })) });
  q.run = async () => {
    if (/INSERT INTO login_attempts/.test(sql)) T.att.set(a[0], { fails: a[1], locked_until: a[2] });
    else if (/DELETE FROM login_attempts/.test(sql)) T.att.delete(a[0]);
    else if (/INSERT INTO sessions/.test(sql)) T.sessions.push({ token_hash: a[0], user_id: a[1], csrf: a[2], expires_at: a[4] });
    else if (/DELETE FROM sessions/.test(sql)) T.sessions = T.sessions.filter((s) => s.token_hash !== a[0]);
    else if (/INSERT INTO audit_events/.test(sql)) T.audit.push([a[0], a[1], a[2]]);
  }; return q; } }; } };

const env = { DB: db, HMT_RELAX_OWNER_SECURITY: "1" };
const mk = (path, init = {}) => new Request("https://hmt12856.pages.dev" + path, { ...init, headers: { "Content-Type": "application/json", "CF-Connecting-IP": "1.2.3.4", ...(init.headers || {}) } });
const post = (user, password) => login({ request: mk("/api/auth/login", { method: "POST", body: JSON.stringify({ username: user, password }) }), env });
let pass = 0; const ok = (n) => { pass++; console.log("PASS", n); };

// ۱) هش
const h = await hashPassword("pw-test-123");
assert(await verifyPassword("pw-test-123", h) && !(await verifyPassword("bad", h))); ok("PBKDF2 با salt یکتا");
assert.notEqual(h, await hashPassword("pw-test-123")); ok("salt برای هر هش متفاوت است");
T.users.push({ id: 1, username: "owner1", role: "owner", pass_hash: h, disabled: 0 }, { id: 2, username: "user1", role: "member", pass_hash: await hashPassword("u-pass"), disabled: 0 });

// ۲) ورود موفق + کوکی
let r = await post("owner1", "pw-test-123"); assert.equal(r.status, 200);
const sc = r.headers.get("Set-Cookie"); assert(/__Host-hmt_session=.+HttpOnly; Secure; SameSite=Strict/.test(sc) && sc.includes("Path=/") && !/Domain=/.test(sc)); ok("کوکی __Host- HttpOnly/Secure/SameSite=Strict");
const ownerCookie = sc.split(";")[0]; const ownerCsrf = (await r.json()).csrf;

// ۳) RBAC سمت سرور
assert.equal((await auditGet({ request: mk("/api/owner/audit"), env })).status, 401); ok("بدون نشست: 401");
r = await post("user1", "u-pass"); const userCookie = r.headers.get("Set-Cookie").split(";")[0];
assert.equal((await auditGet({ request: mk("/api/owner/audit", { headers: { Cookie: userCookie } }), env })).status, 403); ok("کاربر عادی به API مالک: 403");
r = await auditGet({ request: mk("/api/owner/audit", { headers: { Cookie: ownerCookie } }), env }); assert.equal(r.status, 200); ok("مالک به گزارش حسابرسی: 200");
assert.equal((await auditGet({ request: mk("/api/owner/audit", { headers: { Cookie: ownerCookie, Origin: "https://evil.example" } }), env })).status, 403); ok("Origin بیگانه رد می‌شود");

// ۴) CSRF روی logout
assert.equal((await logout({ request: mk("/api/auth/logout", { method: "POST", headers: { Cookie: userCookie } }), env })).status, 403); ok("خروج بدون CSRF: 403");
const csrfUser = (await (await me({ request: mk("/api/auth/me", { headers: { Cookie: userCookie } }), env })).json()).csrf;
assert.equal((await logout({ request: mk("/api/auth/logout", { method: "POST", headers: { Cookie: userCookie, "X-HMT-CSRF": csrfUser } }), env })).status, 200);
assert.equal((await (await me({ request: mk("/api/auth/me", { headers: { Cookie: userCookie } }), env })).json()).authenticated, false); ok("خروج با CSRF و ابطال نشست");

// ۵) قفل بعد از ۵ شکست
for (let i = 0; i < 5; i++) assert.equal((await post("owner1", "wrong")).status, 401);
r = await post("owner1", "pw-test-123"); assert.equal(r.status, 429); assert((await r.json()).retryAfterSec > 800); ok("قفل ۱۵ دقیقه‌ای پس از ۵ شکست (حتی با رمز درست)");

// ۶) تیکر صادق: بدون KV هیچ قیمتی ساخته نمی‌شود
const t = await (await ticker({ env: {} })).json(); assert.deepEqual(t.items.map((i) => i.market), ["bourse", "crypto", "metals", "news"]); assert(t.items.every((i) => i.status === "UNAVAILABLE" && i.value === undefined)); ok("چهار تیکر مستقل بورس/رمزارز/فلزات/اخبار: UNAVAILABLE بدون منبع، بدون عدد ساختگی");
const old = new Date(Date.now() - 3600e3).toISOString();
const kv = { get: async (k) => k === "ticker:crypto" ? JSON.stringify({ value: 1, unit: "USD", sourceName: "Test Provider", fetchedAt: old, status: "OK" }) : null };
const t2 = await (await ticker({ env: { HMT_KV: kv } })).json(); assert.equal(t2.items.find((i) => i.market === "crypto").status, "STALE"); ok("داده قدیمی STALE علامت می‌خورد");
console.log(`\n${pass} آزمون موفق`);
