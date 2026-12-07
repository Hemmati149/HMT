// کتابخانه مشترک Cloudflare Pages Functions: PBKDF2، نشست، CSRF، RBAC، حسابرسی
const enc = new TextEncoder();
export const COOKIE = "__Host-hmt_session";
export const ROLES = ["guest", "member", "supporter", "vip", "plus", "proplus", "owner"];
export const ITER = 100000; // سقف WebCrypto در Workers

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra } });

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const rand = (n = 32) => b64(crypto.getRandomValues(new Uint8Array(n))).replace(/[+/=]/g, "");

async function pbkdf2(pw, salt, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256));
}
// قالب: pbkdf2$iter$saltB64$hashB64 — salt یکتا برای هر رمز
export async function hashPassword(pw, iter = ITER) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${iter}$${b64(salt)}$${b64(await pbkdf2(pw, salt, iter))}`;
}
export async function verifyPassword(pw, stored) {
  const [alg, it, s, h] = String(stored || "").split("$");
  if (alg !== "pbkdf2" || !h) return false;
  const got = await pbkdf2(String(pw), unb64(s), Number(it));
  const want = unb64(h);
  let d = got.length ^ want.length;
  for (let i = 0; i < got.length; i++) d |= got[i] ^ (want[i] || 0);
  return d === 0;
}
export async function sha256hex(s) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const cookieOf = (req, name) => (req.headers.get("Cookie") || "").split(/;\s*/).map((c) => c.split("=")).find((p) => p[0] === name)?.[1];

export const setCookie = (val, maxAge) => `${COOKIE}=${val}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export async function audit(env, type, actor, req, detail = "") {
  try {
    await env.DB.prepare("INSERT INTO audit_events (ts,type,actor,ip,detail) VALUES (?,?,?,?,?)")
      .bind(new Date().toISOString(), type, actor || null, req.headers.get("CF-Connecting-IP") || "", String(detail).slice(0, 200)).run();
  } catch (_) {}
}
export function sameOrigin(req) {
  const o = req.headers.get("Origin");
  return !o || o === new URL(req.url).origin;
}
// نشست از D1 خوانده می‌شود؛ فقط هش توکن ذخیره می‌شود.
export async function getSession(req, env) {
  const raw = cookieOf(req, COOKIE);
  if (!raw || !env.DB) return null;
  const row = await env.DB.prepare(
    "SELECT s.id,s.csrf,s.expires_at,s.token_hash,s.stepup_until,s.method,u.id uid,u.username,u.role,u.disabled,u.tier_expires_at,(u.totp_secret IS NOT NULL) mfa FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?"
  ).bind(await sha256hex(raw)).first();
  if (!row || row.disabled || Date.parse(row.expires_at) < Date.now()) return null;
  // اشتراک منقضی => خودکار به «عضو» برمی‌گردد (مالک هرگز)
  if (row.role !== "owner" && row.tier_expires_at && Date.parse(row.tier_expires_at) < Date.now()) row.role = "member";
  return row;
}
// RBAC سمت سرور: ماتریس سطح دسترسی؛ owner به همه دسترسی دارد
export async function requireRole(req, env, minRole, { mutating = false, allowNoMfa = false, stepup = false } = {}) {
  if (!sameOrigin(req)) return { err: json({ error: "origin_rejected" }, 403) };
  const s = await getSession(req, env);
  if (!s) return { err: json({ error: "unauthenticated" }, 401) };
  if (ROLES.indexOf(s.role) < ROLES.indexOf(minRole)) {
    await audit(env, "forbidden", s.username, req, `need=${minRole} has=${s.role}`);
    return { err: json({ error: "forbidden" }, 403) };
  }
  if (mutating && req.headers.get("X-HMT-CSRF") !== s.csrf) return { err: json({ error: "csrf_failed" }, 403) };
  // مالک: MFA اجباری (تا ثبت عامل دوم فقط مسیرهای ثبت MFA) و step-up برای عملیات حساس. HMT_RELAX_OWNER_SECURITY=1 فقط برای آزمون/توسعه است.
  if (s.role === "owner" && env.HMT_RELAX_OWNER_SECURITY !== "1") {
    if (!s.mfa && !allowNoMfa) return { err: json({ error: "mfa_enrollment_required" }, 403) };
    if (stepup && !(s.stepup_until && Date.parse(s.stepup_until) > Date.now())) return { err: json({ error: "stepup_required" }, 401) };
  }
  return { s };
}

// ماتریس قابلیت => حداقل سطح؛ همه بررسی‌ها سمت سرور
export const FEATURES = { dashboard: "guest", calculator: "guest", market_explorer: "guest", membership_info: "guest", decision_room: "member", watchlist: "member", support_hub: "supporter", vip_desk: "vip", vip_signals: "vip", plus_tools: "plus", proplus_tools: "proplus", owner_panel: "owner" };
export const can = (role, feature) => ROLES.indexOf(role) >= ROLES.indexOf(FEATURES[feature] || "owner");
export const rank = (r) => ROLES.indexOf(r);
export const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export async function createSession(env, userId, hours = 12, method = "password") {
  const token = rand(32), csrf = rand(24);
  await env.DB.prepare("INSERT INTO sessions (token_hash,user_id,csrf,created_at,expires_at,method) VALUES (?,?,?,?,?,?)")
    .bind(await sha256hex(token), userId, csrf, new Date().toISOString(), new Date(Date.now() + hours * 3600e3).toISOString(), method).run();
  return { token, csrf, cookie: setCookie(token, hours * 3600) };
}
// قفل ۵ شکست/۱۵ دقیقه (مشترک ورود و ثبت‌نام با کد)
export async function lockState(env, key) {
  const a = await env.DB.prepare("SELECT fails,locked_until FROM login_attempts WHERE k=?").bind(key).first();
  return { a, locked: a?.locked_until > Date.now(), retry: a ? Math.ceil((a.locked_until - Date.now()) / 1000) : 0 };
}
export async function recordFail(env, key, prev) {
  const fails = (prev?.fails || 0) + 1, lock = fails >= 5 ? Date.now() + 15 * 60000 : 0;
  await env.DB.prepare("INSERT INTO login_attempts (k,fails,locked_until) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET fails=?,locked_until=?").bind(key, lock ? 0 : fails, lock, lock ? 0 : fails, lock).run();
}

export async function curTokenHash(req) { const raw = cookieOf(req, COOKIE); return raw ? sha256hex(raw) : null; }

// نسخه‌ی عمومی: همه‌ی امکانات (جز تنظیمات مالک) برای همه؛ بدون ثبت‌نام/سطح. HMT_PUBLIC_MODE=0 → نسخه‌ی عضویت‌دار
export const isPublic = (env) => env.HMT_PUBLIC_MODE !== "0";
