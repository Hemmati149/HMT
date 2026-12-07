// TOTP (RFC 6238) با WebCrypto + رمزنگاری اختیاری راز در D1 با AES-GCM (Secret: HMT_MFA_KEY = ۳۲ بایت base64)
const A32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const b32enc = (u8) => { let bits = 0, v = 0, o = ""; for (const b of u8) { v = (v << 8) | b; bits += 8; while (bits >= 5) { o += A32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) o += A32[(v << (5 - bits)) & 31]; return o; };
export const b32dec = (s) => { let bits = 0, v = 0; const o = []; for (const c of String(s).toUpperCase().replace(/[^A-Z2-7]/g, "")) { v = (v << 5) | A32.indexOf(c); bits += 5; if (bits >= 8) { o.push((v >>> (bits - 8)) & 255); bits -= 8; } } return new Uint8Array(o); };
export async function hotp(keyBytes, counter, digits = 6) {
  const k = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const buf = new ArrayBuffer(8); new DataView(buf).setBigUint64(0, BigInt(counter));
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", k, buf)), o = h[19] & 15;
  const n = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 10 ** digits;
  return String(n).padStart(digits, "0");
}
export const newSecret = () => b32enc(crypto.getRandomValues(new Uint8Array(20)));
// برمی‌گرداند شماره‌ی گام مطابق یا 0؛ گام‌های ≤ lastStep رد می‌شوند (ضد بازپخش)
export async function verifyTotp(secretB32, code, lastStep = 0, now = Date.now()) {
  if (!/^\d{6}$/.test(String(code || ""))) return 0;
  const key = b32dec(secretB32), step = Math.floor(now / 30000);
  for (const d of [0, -1, 1]) { const s = step + d; if (s > lastStep && (await hotp(key, s)) === code) return s; }
  return 0;
}
async function aes(env) { return env.HMT_MFA_KEY ? crypto.subtle.importKey("raw", Uint8Array.from(atob(env.HMT_MFA_KEY), (c) => c.charCodeAt(0)), "AES-GCM", false, ["encrypt", "decrypt"]) : null; }
export async function sealSecret(env, s) {
  const k = await aes(env); if (!k) return "raw:" + s;
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(s)));
  return "enc:" + btoa(String.fromCharCode(...iv)) + ":" + btoa(String.fromCharCode(...ct));
}
export async function openSecret(env, v) {
  if (!v) return null; if (v.startsWith("raw:")) return v.slice(4);
  const [, iv, ct] = v.split(":"), k = await aes(env); if (!k) return null;
  const u = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u(iv) }, k, u(ct)));
}
