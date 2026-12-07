// اعتبارسنجی سمت سرور Turnstile (siteverify). بدون TURNSTILE_SECRET رد می‌شود (skipped)؛ با secret و بدون توکن معتبر، مسدود (fail-closed).
export async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return { ok: true, skipped: true };
  if (!token || String(token).length > 2048) return { ok: false };
  try {
    const f = new FormData(); f.append("secret", env.TURNSTILE_SECRET); f.append("response", String(token)); if (ip) f.append("remoteip", ip);
    const c = new AbortController(), t = setTimeout(() => c.abort(), 5000);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f, signal: c.signal }); clearTimeout(t);
    return { ok: !!(await r.json()).success };
  } catch (_) { return { ok: false }; }
}
