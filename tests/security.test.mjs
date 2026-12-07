import assert from "node:assert/strict";
import { makeDB } from "./d1-sqlite.mjs";
import { hashPassword } from "../functions/_lib.js";
import { hotp, b32dec } from "../functions/_totp.js";
import { pack, unpack } from "../functions/_backup.js";
import { onRequestPost as login } from "../functions/api/auth/login.js";
import { onRequestPost as stepup } from "../functions/api/auth/stepup.js";
import { onRequestGet as sessGet, onRequestPost as sessPost } from "../functions/api/auth/sessions.js";
import { onRequestGet as audGet } from "../functions/api/owner/audit.js";
import { onRequestPost as mfa } from "../functions/api/owner/mfa.js";
import { onRequestPost as bak } from "../functions/api/owner/backup.js";
import { onRequestGet as rGet, onRequestPost as rst } from "../functions/api/owner/restore.js";
const DB = makeDB(), env = { DB }; // بدون HMT_RELAX_OWNER_SECURITY: سیاست تولید
const now = new Date().toISOString(), PW = "owner-pass-123", BP = "backup-passphrase-1";
const mkU = async (n, role, p) => DB.prepare("INSERT INTO users (username,role,pass_hash,created_at) VALUES (?,?,?,?)").bind(n, role, await hashPassword(p), now).run();
await mkU("boss", "owner", PW); await mkU("m1", "member", "member-pass-1"); await mkU("m2", "vip", "member-pass-2");
await DB.prepare("INSERT INTO invite_codes (code_hash,hint,tier,days,max_uses,created_at) VALUES ('h1','AAAA','vip',30,1,?)").bind(now).run();
await DB.prepare("INSERT INTO daily_items (kind,data,updated_at) VALUES ('poem',?,?)").bind(JSON.stringify({ text: "اول" }), now).run();
const R = (p, i = {}, S) => new Request("https://x.dev" + p, { ...i, headers: { "Content-Type": "application/json", "CF-Connecting-IP": "9.9.9.9", ...(S ? { Cookie: S.c, "X-HMT-CSRF": S.csrf } : {}), ...(i.headers || {}) } });
const POST = (fn, p, S, b) => fn({ request: R(p, { method: "POST", body: JSON.stringify(b) }, S), env });
const GET = (fn, p, S) => fn({ request: R(p, {}, S), env });
const lg = async (o) => { const r = await login({ request: R("/api/auth/login", { method: "POST", body: JSON.stringify({ username: "boss", password: PW, ...o }) }), env }); return { r, S: r.status === 200 ? { c: r.headers.get("Set-Cookie").split(";")[0], csrf: (await r.clone().json()).csrf } : null }; };
const code = async (sec, off = 0) => hotp(b32dec(sec), Math.floor(Date.now() / 30000) + off);
let ok = 0; const P = (m) => { ok++; console.log("PASS", m); };
// ۱) MFA اجباری مالک
let { S } = await lg({}); assert((await GET(audGet, "/api/owner/audit", S)).status === 403); assert.equal((await (await GET(audGet, "/api/owner/audit", S)).json()).error, "mfa_enrollment_required"); P("مالک بدون MFA: پنل حساس مسدود (mfa_enrollment_required)");
const sec = (await (await POST(mfa, "/api/owner/mfa", S, { action: "setup" })).json()).secret;
assert.equal((await POST(mfa, "/api/owner/mfa", S, { action: "enable", code: await code(sec) })).status, 200);
assert.equal((await GET(audGet, "/api/owner/audit", S)).status, 200); P("پس از ثبت MFA پنل باز می‌شود (بدون ورود دوباره)");
// ۲) step-up
assert.equal((await POST(bak, "/api/owner/backup", S, { action: "preview", scope: "C" })).status, 200);
assert.equal((await POST(bak, "/api/owner/backup", S, { action: "create", scope: "C", confirm: true, passphrase: BP })).status, 401); P("ساخت پشتیبان بدون step-up رد می‌شود؛ پیش‌نمایش آزاد است");
DB.raw.prepare("UPDATE users SET totp_last=0").run();
assert.equal((await POST(stepup, "/api/auth/stepup", S, { password: "bad", otp: await code(sec) })).status, 401);
assert.equal((await POST(stepup, "/api/auth/stepup", S, { password: PW, otp: await code(sec) })).status, 200); P("step-up با گذرواژه + OTP؛ گذرواژه‌ی اشتباه رد شد");
// ۳) پشتیبان C
assert.equal((await POST(bak, "/api/owner/backup", S, { action: "create", scope: "C", confirm: true, passphrase: "short" })).status, 400);
assert.equal((await POST(bak, "/api/owner/backup", S, { action: "create", scope: "C", passphrase: BP })).status, 400);
const resp = await POST(bak, "/api/owner/backup", S, { action: "create", scope: "C", confirm: true, passphrase: BP }); assert.equal(resp.status, 200);
assert(/attachment; filename="hmt-backup-C-\d{4}-\d{2}-\d{2}\.hmtbak"/.test(resp.headers.get("Content-Disposition")) && resp.headers.get("Cache-Control") === "no-store");
const fileC = await resp.json(); assert(fileC.manifest.format === "hmt-backup" && fileC.manifest.version === 1 && fileC.manifest.scope === "C");
const dec = await unpack(fileC, BP); const plain = JSON.stringify(dec.tables);
assert(dec.tables.users.length === 2 && !dec.tables.users.some((u) => u.role === "owner" || u.username === "boss") && !plain.includes("totp") && !plain.includes("token_hash") && !plain.includes(PW) && !JSON.stringify(fileC).includes(BP));
P("پشتیبان C رمزگذاری‌شده؛ بدون ردیف مالک/MFA/توکن/رمز خام و بدون گذرواژه‌ی پشتیبان");
// ۴) تشخیص دستکاری
const flip = JSON.parse(JSON.stringify(fileC)); flip.ct = flip.ct.slice(0, 20) + (flip.ct[20] === "A" ? "B" : "A") + flip.ct.slice(21);
assert.equal((await unpack(flip, BP)).error, "tampered_or_wrong_passphrase"); assert.equal((await unpack(fileC, "wrong-passphrase-xx")).error, "tampered_or_wrong_passphrase");
const mf = JSON.parse(JSON.stringify(fileC)); mf.manifest.scope = "A"; assert.equal((await unpack(mf, BP)).error, "tampered_or_wrong_passphrase");
assert.equal((await unpack({ manifest: { format: "x" } }, BP)).error, "invalid_format"); P("فایل دستکاری‌شده/گذرواژه‌ی اشتباه/manifest دستکاری‌شده/قالب نامعتبر رد می‌شود");
// ۵) بازیابی B با snapshot و rollback
const fileB = await (await POST(bak, "/api/owner/backup", S, { action: "create", scope: "B", confirm: true, passphrase: BP })).json();
DB.raw.prepare("UPDATE daily_items SET data=?").run(JSON.stringify({ text: "تغییرکرده" })); DB.raw.prepare("INSERT INTO daily_items (kind,data,updated_at) VALUES ('poem','{\"text\":\"اضافه\"}',?)").run(now);
const ins = await (await POST(rst, "/api/owner/restore", S, { action: "inspect", file: fileB, passphrase: BP })).json(); assert(ins.ok && ins.preview.counts.daily_items === 1);
assert.equal((await POST(rst, "/api/owner/restore", S, { action: "apply", file: fileB, passphrase: BP })).status, 400);
const ap = await (await POST(rst, "/api/owner/restore", S, { action: "apply", file: fileB, passphrase: BP, confirm: true })).json(); assert(ap.ok && ap.snapshotId);
let rows = DB.raw.prepare("SELECT data FROM daily_items").all(); assert(rows.length === 1 && JSON.parse(rows[0].data).text === "اول");
assert.equal((await (await GET(rGet, "/api/owner/restore", S)).json()).snapshots.length, 1);
assert.equal((await POST(rst, "/api/owner/restore", S, { action: "rollback", id: ap.snapshotId, passphrase: BP })).status, 200);
rows = DB.raw.prepare("SELECT data FROM daily_items ORDER BY id").all(); assert(rows.length === 2 && JSON.parse(rows[0].data).text === "تغییرکرده"); P("بازیابی B: پیش‌نمایش، confirm، snapshot، rollback به وضعیت قبل");
// ۶) بازیابی A (ادغام) و حفاظت هویت مالک
DB.raw.prepare("DELETE FROM users WHERE username='m2'").run(); DB.raw.prepare("UPDATE users SET role='vip' WHERE username='m1'").run();
const fileA = await (await POST(bak, "/api/owner/backup", S, { action: "create", scope: "A", confirm: true, passphrase: BP })).json();
DB.raw.prepare("DELETE FROM users WHERE username='m1'").run();
assert((await (await POST(rst, "/api/owner/restore", S, { action: "apply", file: fileA, passphrase: BP, confirm: true })).json()).ok);
assert(DB.raw.prepare("SELECT role FROM users WHERE username='m1'").get().role === "vip" && !DB.raw.prepare("SELECT 1 x FROM users WHERE username='m2'").get()); P("بازیابی A ادغامی: کاربر حذف‌شده برگشت و دادهٔ موجود بازنویسی نشد");
const before = DB.raw.prepare("SELECT pass_hash,totp_secret FROM users WHERE username='boss'").get();
const evil = await pack({ users: [{ username: "boss", role: "owner", pass_hash: "pbkdf2$1$AA==$AA==", disabled: 0, tier_expires_at: null, created_at: now }, { username: "evil", role: "owner", pass_hash: "x", disabled: 0, tier_expires_at: null, created_at: now }] }, "A", BP);
const ev = await (await POST(rst, "/api/owner/restore", S, { action: "apply", file: evil, passphrase: BP, confirm: true })).json(); assert.equal(ev.ownerRowsIgnored, 2);
const after = DB.raw.prepare("SELECT pass_hash,totp_secret FROM users WHERE username='boss'").get(); assert.deepEqual(after, before); assert(!DB.raw.prepare("SELECT 1 x FROM users WHERE username='evil'").get()); P("ردیف مالک در فایل نادیده گرفته می‌شود؛ رمز/MFA مالک دست‌نخورده");
// ۷) اتمیک بودن: خطا وسط restore = بدون اثر
const bad = await pack({ daily_items: [{ id: 1, kind: "ok-bad", data: "{}", active: 1, sort: 0, pin_date: null, version: 1, updated_at: now, updated_by: "x" }], daily_history: [] }, "B", BP);
const cnt = DB.raw.prepare("SELECT COUNT(*) n FROM daily_items").get().n;
const fr = await POST(rst, "/api/owner/restore", S, { action: "apply", file: bad, passphrase: BP, confirm: true }); assert.equal(fr.status, 500); assert.equal((await fr.json()).error, "restore_failed_rolled_back"); assert.equal(DB.raw.prepare("SELECT COUNT(*) n FROM daily_items").get().n, cnt); P("خطا در میانه‌ی restore: همه‌چیز rollback شد");
// ۸) نشست‌ها
DB.raw.prepare("UPDATE users SET totp_last=0").run();
const second = await lg({ otp: await code(sec) }); assert.equal(second.r.status, 200);
const list = await (await GET(sessGet, "/api/auth/sessions", S)).json(); assert(list.sessions.length === 2 && list.sessions.filter((x) => x.current).length === 1 && list.sessions.some((x) => x.method === "password+totp") && !JSON.stringify(list).includes(S.c.split("=")[1]));
const rv = await (await POST(sessPost, "/api/auth/sessions", S, { action: "revoke_others" })).json(); assert.equal(rv.revoked, 1);
assert.equal((await GET(rGet, "/api/owner/restore", second.S)).status, 401); assert.equal((await GET(rGet, "/api/owner/restore", S)).status, 200); P("فهرست نشست‌ها (بدون توکن)، لغو سایر نشست‌ها و ابطال فوری");
// ۹) audit بدون اسرار
const au = DB.raw.prepare("SELECT type,detail FROM audit_events").all(), all = JSON.stringify(au);
for (const t of ["backup_create", "restore_inspect", "restore_apply", "restore_rollback", "restore_failed", "stepup_ok", "stepup_fail", "session_revoke", "mfa_enabled"]) assert(au.some((x) => x.type === t), t);
assert(!all.includes(BP) && !all.includes(PW) && !all.includes(sec)); P("audit کامل و بدون گذرواژه/راز");
console.log(`\n${ok} گروه آزمون امنیت/پشتیبان موفق`);
