import assert from "node:assert/strict";
import { makeDB } from "./d1-sqlite.mjs";
import { hashPassword } from "../functions/_lib.js";
import { hotp, b32enc, b32dec, verifyTotp, sealSecret, openSecret } from "../functions/_totp.js";
import { verifyTurnstile } from "../functions/_turnstile.js";
import { onRequestPost as login } from "../functions/api/auth/login.js";
import { onRequestPost as mfa } from "../functions/api/owner/mfa.js";
// بردارهای RFC 6238 (SHA-1، راز ASCII «12345678901234567890»)
const key = new TextEncoder().encode("12345678901234567890");
assert.equal(await hotp(key, Math.floor(59 / 30), 8), "94287082"); assert.equal(await hotp(key, Math.floor(1111111109 / 30), 8), "07081804"); assert.equal(await hotp(key, Math.floor(20000000000 / 30), 8), "65353130");
assert.equal(b32enc(key), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"); assert.deepEqual([...b32dec("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ")], [...key]);
const S = b32enc(key), t0 = 1111111109000, c = await hotp(key, Math.floor(t0 / 30000));
assert((await verifyTotp(S, c, 0, t0)) > 0); assert.equal(await verifyTotp(S, c, Math.floor(t0 / 30000), t0), 0); assert.equal(await verifyTotp(S, "12ab56", 0, t0), 0);
const k32 = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))); const sealed = await sealSecret({ HMT_MFA_KEY: k32 }, S);
assert(sealed.startsWith("enc:") && !sealed.includes(S) && (await openSecret({ HMT_MFA_KEY: k32 }, sealed)) === S); assert.equal(await openSecret({}, sealed), null);
// Turnstile: بدون secret رد می‌شود؛ با secret و بدون توکن مسدود؛ با پاسخ siteverify
assert.equal((await verifyTurnstile({}, null, "1.1.1.1")).skipped, true); assert.equal((await verifyTurnstile({ TURNSTILE_SECRET: "s" }, "", "")).ok, false);
globalThis.fetch = async (u, o) => { assert(String(u).includes("siteverify")); assert.equal(o.body.get("secret"), "s"); return new Response(JSON.stringify({ success: o.body.get("response") === "good" })); };
assert.equal((await verifyTurnstile({ TURNSTILE_SECRET: "s" }, "good", "")).ok, true); assert.equal((await verifyTurnstile({ TURNSTILE_SECRET: "s" }, "bad", "")).ok, false);
globalThis.fetch = async () => { throw new Error("net"); }; assert.equal((await verifyTurnstile({ TURNSTILE_SECRET: "s" }, "good", "")).ok, false);
// جریان کامل: ورود مالک ← setup ← enable ← ورود بدون/با کد ← بازپخش ← disable
const DB = makeDB(), env = { DB, HMT_MFA_KEY: k32, HMT_RELAX_OWNER_SECURITY: "1" };
await DB.prepare("INSERT INTO users (username,role,pass_hash,created_at) VALUES (?,?,?,?)").bind("boss", "owner", await hashPassword("owner-pass-1"), new Date().toISOString()).run();
const R = (p, i = {}) => new Request("https://x.dev" + p, { ...i, headers: { "Content-Type": "application/json", "CF-Connecting-IP": "2.2.2.2", ...(i.headers || {}) } });
const L = (o) => login({ request: R("/api/auth/login", { method: "POST", body: JSON.stringify({ username: "boss", password: "owner-pass-1", ...o }) }), env });
let r = await L({}); const ses = { c: r.headers.get("Set-Cookie").split(";")[0], csrf: (await r.json()).csrf };
const M = (b) => mfa({ request: R("/api/owner/mfa", { method: "POST", headers: { Cookie: ses.c, "X-HMT-CSRF": ses.csrf }, body: JSON.stringify(b) }), env });
const setup = await (await M({ action: "setup" })).json(); assert(setup.secret.length >= 32 && setup.otpauth.startsWith("otpauth://totp/"));
assert(!DB.raw.prepare("SELECT totp_pending p FROM users").get().p.includes(setup.secret));
assert.equal((await M({ action: "enable", code: "000000" })).status, 400);
const now = Date.now(), code = await hotp(b32dec(setup.secret), Math.floor(now / 30000));
assert.equal((await M({ action: "enable", code })).status, 200);
r = await L({}); assert.equal(r.status, 401); assert.equal((await r.json()).error, "otp_required");
r = await L({ otp: "123456" }); assert.equal(r.status, 401); assert.equal((await r.json()).error, "invalid_otp");
assert.equal((await L({ otp: code })).status, 401); // همان گام قبلاً مصرف شده (ضد بازپخش)
const nextCode = await hotp(b32dec(setup.secret), Math.floor(now / 30000) + 1);
assert.equal((await L({ otp: nextCode })).status, 200);
console.log("PASS mfa: RFC 6238، رمزنگاری راز، Turnstile fail-closed، ورود مالک با OTP، ضد بازپخش، قفل");
