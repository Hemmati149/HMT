import { json, sameOrigin } from "../../_lib.js";
import { GATE_COOKIE, TTL_H, sha256hex, powOk, traceOk } from "../../_gate.js";
const fail = () => json({ error: "gate_failed" }, 403); // پاسخ یکسان: علت دقیق فاش نمی‌شود
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "backend_not_configured" }, 503);
  if (!sameOrigin(request)) return json({ error: "origin_rejected" }, 403);
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const ip = request.headers.get("CF-Connecting-IP") || "", ih = await sha256hex("ip|" + ip), now = new Date(), nowI = now.toISOString();
  const recent = await env.DB.prepare("SELECT COUNT(*) n FROM gate_sessions WHERE ip_hash=? AND created_at>?").bind(ih, new Date(now - 36e5).toISOString()).first();
  if (recent.n >= 30) return json({ error: "rate_limited" }, 429);
  const ch = await env.DB.prepare("SELECT nonce,difficulty,created_at,expires_at,used FROM gate_challenges WHERE nonce=?").bind(String(b.nonce || "")).first();
  if (!ch || ch.used || ch.expires_at < nowI) return fail();
  const upd = await env.DB.prepare("UPDATE gate_challenges SET used=1 WHERE nonce=? AND used=0").bind(ch.nonce).run(); if (!upd.meta.changes) return fail(); // یک‌بارمصرف (اتمیک)
  if (!(await powOk(ch.nonce, b.counter, ch.difficulty))) return fail();
  if (!traceOk(b.trace, now - Date.parse(ch.created_at))) return fail();
  const token = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare("INSERT INTO gate_sessions (token_hash,ip_hash,created_at,expires_at) VALUES (?,?,?,?)").bind(await sha256hex(token), ih, nowI, new Date(now.getTime() + TTL_H * 3600e3).toISOString()).run();
  return json({ ok: true }, 200, { "Set-Cookie": `${GATE_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${TTL_H * 3600}` });
}
