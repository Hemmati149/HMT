// دروازه‌ی سکان سمت سرور: بدون «گذرنامه‌ی دروازه» (کوکی HttpOnly) هیچ صفحه/داده‌ی عمومی ارائه نمی‌شود.
// لایه‌ها: ۱) چالش یک‌بارمصرف با اثبات کار (PoW) ۲) رد حرکت سکان (انسانی‌نما) ۳) محدودیت نرخ ۴) توکن تصادفی ذخیره‌شده فقط به‌صورت هش.
// هشدار صادقانه: این لایه ربات‌های ساده و اسکریپت‌های مستقیم را متوقف می‌کند، نه مرورگر خودکارِ هدفمند؛ برای آن قوانین WAF/Rate-limit را فعال کنید.
export const GATE_COOKIE = "__Host-hmt_gate";
export const TTL_H = 12;
const enc = new TextEncoder();
export const sha256hex = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const cookieOf = (req, n) => (req.headers.get("Cookie") || "").split(/;\s*/).map((c) => c.split("=")).find((p) => p[0] === n)?.[1];
export async function powOk(nonce, counter, difficulty) {
  if (!/^\d{1,12}$/.test(String(counter))) return false;
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(nonce + ":" + counter)));
  let bits = difficulty, i = 0;
  while (bits >= 8) { if (h[i++] !== 0) return false; bits -= 8; }
  return bits === 0 || (h[i] >> (8 - bits)) === 0;
}
// رد حرکت: [[t_ms, angle_deg], ...] یا {kbd:true} برای مسیر صفحه‌کلید/دسترس‌پذیری
export function traceOk(trace, ageMs, threshold = 48) {
  if (trace && trace.kbd === true) return ageMs >= 1200;
  if (!Array.isArray(trace) || trace.length < 8 || trace.length > 800) return false;
  let prevT = -1, prevA = null, jumps = 0; const uniq = new Set();
  for (const p of trace) {
    if (!Array.isArray(p) || p.length !== 2) return false;
    const [t, a] = p; if (!Number.isFinite(t) || !Number.isFinite(a) || t < prevT || Math.abs(a) > 400) return false;
    if (prevA !== null && Math.abs(a - prevA) > 100) jumps++;
    uniq.add(Math.round(a)); prevT = t; prevA = a;
  }
  const dur = trace[trace.length - 1][0] - trace[0][0];
  return dur >= 250 && dur <= 90000 && uniq.size >= 5 && jumps <= 1 && Math.abs(trace[trace.length - 1][1]) >= threshold && ageMs >= 600;
}
const OPEN = ["/", "/index", "/offline", "/manifest.json", "/sw.js", "/robots.txt", "/sitemap.xml", "/account", "/owner-panel"];
// Pages آدرس‌های .html را به نسخه‌ی بدون پسوند هدایت می‌کند؛ هر دو شکل یکسان بررسی می‌شوند
export const normPath = (p) => (p.replace(/\.html$/i, "").replace(/\/+$/, "") || "/");
const OPEN_PREFIX = ["/api/gate/", "/api/auth/", "/api/owner/", "/api/config", "/js/", "/css/", "/favicon", "/icon-", "/apple-touch"];
const ASSET = /\.(png|jpe?g|webp|svg|ico|css|woff2?|ttf)$/i;
export const isGated = (path) => { const n = normPath(path); return !(OPEN.includes(n) || OPEN_PREFIX.some((p) => path.startsWith(p)) || ASSET.test(path)); };
export async function hasPass(req, env) {
  const raw = cookieOf(req, GATE_COOKIE); if (!raw || !/^[A-Za-z0-9]{20,80}$/.test(raw)) return false;
  const r = await env.DB.prepare("SELECT 1 x FROM gate_sessions WHERE token_hash=? AND expires_at>?").bind(await sha256hex(raw), new Date().toISOString()).first();
  return !!r;
}
