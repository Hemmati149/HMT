import assert from "node:assert/strict";
import { makeDB } from "./d1-sqlite.mjs";
import { hashPassword } from "../functions/_lib.js";
import { onRequestPost as login } from "../functions/api/auth/login.js";
import { onRequestPost as register } from "../functions/api/auth/register.js";
import { onRequestPost as redeem } from "../functions/api/auth/redeem.js";
import { onRequestGet as me } from "../functions/api/auth/me.js";
import { onRequestGet as ent } from "../functions/api/me/entitlements.js";
import { onRequestGet as desk } from "../functions/api/vip/desk.js";
import { onRequestGet as invList, onRequestPost as invPost } from "../functions/api/owner/invites.js";
import { onRequestGet as memList, onRequestPost as memPost } from "../functions/api/owner/members.js";

const DB = makeDB(), env = { DB, HMT_RELAX_OWNER_SECURITY: "1", HMT_PUBLIC_MODE: "0" };
await DB.prepare("INSERT INTO users (username,role,pass_hash,created_at) VALUES (?,?,?,?)").bind("boss", "owner", await hashPassword("owner-pass-1"), new Date().toISOString()).run();
const req = (p, init = {}, ip = "9.9.9.9") => new Request("https://hmt12856.pages.dev" + p, { ...init, headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip, ...(init.headers || {}) } });
const body = (o) => JSON.stringify(o), ck = (r) => r.headers.get("Set-Cookie").split(";")[0];
let n = 0; const ok = (m) => { n++; console.log("PASS", m); };

let r = await login({ request: req("/api/auth/login", { method: "POST", body: body({ username: "boss", password: "owner-pass-1" }) }), env });
const O = { c: ck(r), csrf: (await r.json()).csrf }, oh = (x = {}) => ({ Cookie: O.c, "X-HMT-CSRF": O.csrf, ...x });

// ساخت کد (بدون CSRF رد؛ با CSRF موفق؛ فقط هش ذخیره)
assert.equal((await invPost({ request: req("/api/owner/invites", { method: "POST", headers: { Cookie: O.c }, body: body({ tier: "vip" }) }), env })).status, 403); ok("ساخت کد بدون CSRF: 403");
r = await invPost({ request: req("/api/owner/invites", { method: "POST", headers: oh(), body: body({ tier: "vip", days: 30, maxUses: 2, note: "تست" }) }), env });
const code = (await r.json()).code; assert.match(code, /^HMT-[A-Z2-9]{4}-[A-Z2-9]{4}$/); ok("کد دعوت ساخته شد: " + code.slice(0, 8) + "…");
const row = DB.raw.prepare("SELECT * FROM invite_codes").get(); assert(!JSON.stringify(row).includes(code.replace(/-/g, "")) && row.code_hash.length === 64); ok("در پایگاه داده فقط هش کد است");
const lst = JSON.stringify(await (await invList({ request: req("/api/owner/invites", { headers: { Cookie: O.c } }), env })).json()); assert(!lst.includes(code)); ok("فهرست کدها متن کد را فاش نمی‌کند");

// ثبت‌نام با کد
r = await register({ request: req("/api/auth/register", { method: "POST", body: body({ username: "ali", password: "pass-12345", code: code.toLowerCase().replace(/-/g, " ") }) }), env });
assert.equal(r.status, 201); const A = { c: ck(r) }; assert.equal((await r.json()).role, "vip"); ok("ثبت‌نام با کد (حروف کوچک/فاصله هم پذیرفته) → نقش vip");
const E = await (await ent({ request: req("/api/me/entitlements", { headers: { Cookie: A.c } }), env })).json();
assert(E.features.includes("vip_desk") && !E.features.includes("owner_panel") && E.locked.includes("proplus_tools")); ok("ماتریس قابلیت VIP صحیح (owner_panel قفل)");
assert.equal((await desk({ request: req("/api/vip/desk", { headers: { Cookie: A.c } }), env })).status, 200); ok("میز VIP برای VIP باز است");
assert.equal((await invList({ request: req("/api/owner/invites", { headers: { Cookie: A.c } }), env })).status, 403); ok("VIP به API مالک: 403");
assert.equal((await desk({ request: req("/api/vip/desk"), env })).status, 401); ok("بدون نشست به میز VIP: 401");

// ظرفیت کد
r = await register({ request: req("/api/auth/register", { method: "POST", body: body({ username: "reza", password: "pass-12345", code }) }), env }); assert.equal(r.status, 201);
r = await register({ request: req("/api/auth/register", { method: "POST", body: body({ username: "sara", password: "pass-12345", code }) }), env }); assert.equal(r.status, 400); ok("ظرفیت ۲ نفره: نفر سوم رد شد");
assert.equal((await register({ request: req("/api/auth/register", { method: "POST", body: body({ username: "ali", password: "pass-12345", code: "HMT-NOPE-NOPE" }) }, "1.1.1.1"), env })).status, 400);

// قفل ثبت‌نام
for (let i = 0; i < 5; i++) await register({ request: req("/api/auth/register", { method: "POST", body: body({ username: "x" + i + "yz", password: "pass-12345", code: "BADCODE" + i }) }, "7.7.7.7"), env });
r = await register({ request: req("/api/auth/register", { method: "POST", body: body({ username: "xxyz", password: "pass-12345", code: "BADCODE9" }) }, "7.7.7.7"), env }); assert.equal(r.status, 429); ok("قفل ۱۵ دقیقه‌ای حدس‌زدن کد پس از ۵ تلاش");

// نقش مالک از راه کد ممکن نیست
r = await invPost({ request: req("/api/owner/invites", { method: "POST", headers: oh(), body: body({ tier: "owner" }) }), env }); assert.equal(r.status, 400); ok("ساخت کد با نقش owner رد می‌شود");

// ارتقا با کد برای کاربر واردشده
r = await invPost({ request: req("/api/owner/invites", { method: "POST", headers: oh(), body: body({ tier: "supporter", days: 90, code: "SUPPORT-2026" }) }), env });
r = await register({ request: req("/api/auth/register", { method: "POST", body: body({ username: "mina", password: "pass-12345", code: "SUPPORT-2026" }) }, "2.2.2.2"), env }); assert.equal(r.status, 201); const M = { c: ck(r), csrf: (await r.json()).csrf };
await invPost({ request: req("/api/owner/invites", { method: "POST", headers: oh(), body: body({ tier: "vip", days: 10, code: "VIPUP-0001" }) }), env });
r = await redeem({ request: req("/api/auth/redeem", { method: "POST", headers: { Cookie: M.c, "X-HMT-CSRF": M.csrf }, body: body({ code: "vipup-0001" }) }), env }); assert.equal((await r.json()).role, "vip"); ok("ارتقای حامی → VIP با کد");
await invPost({ request: req("/api/owner/invites", { method: "POST", headers: oh(), body: body({ tier: "member", code: "MEMBER-0001" }) }), env });
r = await redeem({ request: req("/api/auth/redeem", { method: "POST", headers: { Cookie: M.c, "X-HMT-CSRF": M.csrf }, body: body({ code: "MEMBER-0001" }) }), env }); assert.equal(r.status, 409); ok("کد پایین‌تر روی سطح بالاتر اعمال نمی‌شود");

// انقضا
DB.raw.prepare("UPDATE users SET tier_expires_at=? WHERE username='ali'").run(new Date(Date.now() - 1000).toISOString());
assert.equal((await desk({ request: req("/api/vip/desk", { headers: { Cookie: A.c } }), env })).status, 403);
assert.equal((await (await ent({ request: req("/api/me/entitlements", { headers: { Cookie: A.c } }), env })).json()).role, "member"); ok("اشتراک منقضی → خودکار «عضو»");

// مدیریت اعضا
const mem = (await (await memList({ request: req("/api/owner/members", { headers: { Cookie: O.c } }), env })).json()).members, reza = mem.find((x) => x.username === "reza"), boss = mem.find((x) => x.username === "boss");
assert.equal((await memPost({ request: req("/api/owner/members", { method: "POST", headers: oh(), body: body({ id: boss.id, action: "disable" }) }), env })).status, 403); ok("حساب مالک قابل غیرفعال‌سازی نیست");
await memPost({ request: req("/api/owner/members", { method: "POST", headers: oh(), body: body({ id: reza.id, action: "disable" }) }), env });
const rz = DB.raw.prepare("SELECT token_hash FROM sessions WHERE user_id=?").all(reza.id); assert.equal(rz.length, 0); ok("غیرفعال‌سازی عضو → نشست‌هایش بسته شد");
r = await invPost({ request: req("/api/owner/invites", { method: "POST", headers: oh(), body: body({ action: "disable", id: 1 }) }), env });
r = await register({ request: req("/api/auth/register", { method: "POST", body: body({ username: "late", password: "pass-12345", code }) }, "3.3.3.3"), env }); assert.equal(r.status, 400); ok("کد غیرفعال‌شده پذیرفته نمی‌شود");
const au = DB.raw.prepare("SELECT type FROM audit_events").all().map((x) => x.type); for (const t of ["login_ok", "invite_create", "register_ok", "redeem_ok", "member_disable", "register_bad_code"]) assert(au.includes(t), t); ok("رویدادهای مدیریتی در حسابرسی ثبت شد");
console.log(`\n${n} آزمون موفق (SQLite واقعی با migrationها)`);
