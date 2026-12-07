import { json } from "../../_lib.js";
import { sha256hex } from "../../_gate.js";
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "backend_not_configured" }, 503);
  const ip = request.headers.get("CF-Connecting-IP") || "", ih = await sha256hex("ip|" + ip), now = new Date(), nowI = now.toISOString();
  const n = await env.DB.prepare("SELECT COUNT(*) n FROM gate_challenges WHERE ip_hash=? AND created_at>?").bind(ih, new Date(now - 10 * 60000).toISOString()).first();
  if (n.n >= 20) return json({ error: "rate_limited" }, 429);
  await env.DB.prepare("DELETE FROM gate_challenges WHERE expires_at<?").bind(nowI).run(); await env.DB.prepare("DELETE FROM gate_sessions WHERE expires_at<?").bind(nowI).run();
  const nonce = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join(""), difficulty = Math.min(20, Math.max(8, Number(env.HMT_GATE_DIFFICULTY) || 15));
  await env.DB.prepare("INSERT INTO gate_challenges (nonce,difficulty,ip_hash,created_at,expires_at) VALUES (?,?,?,?,?)").bind(nonce, difficulty, ih, nowI, new Date(now.getTime() + 3 * 60000).toISOString()).run();
  return json({ nonce, difficulty });
}
