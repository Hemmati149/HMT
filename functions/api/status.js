import { json } from "../_lib.js";

// وضعیت واقعی Bindingها؛ این endpoint هرگز دسترسی یا اتصال منبع بازار را حدس نمی‌زند.
export async function onRequestGet({ env }) {
  let d1 = "UNBOUND";
  if (env.DB) {
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
      d1 = "READY";
    } catch (_) {
      d1 = "ERROR";
    }
  }
  const kv = env.HMT_KV ? "BOUND" : "UNBOUND";
  const ownerSecrets = Boolean(env.HMT_OWNER_USER && env.HMT_OWNER_PASS_HASH && env.HMT_MFA_KEY);
  let ownerAuthentication = "OWNER_SECRETS_MISSING";
  if (ownerSecrets && d1 === "READY") {
    try {
      const owner = await env.DB.prepare("SELECT totp_secret FROM users WHERE username=?").bind(String(env.HMT_OWNER_USER).toLowerCase()).first();
      ownerAuthentication = owner?.totp_secret ? "READY_MFA_ENABLED" : "MFA_ENROLLMENT_REQUIRED";
    } catch (_) {
      ownerAuthentication = "SECRETS_CONFIGURED_DB_SCHEMA_NOT_READY";
    }
  }
  return json({
    project: "HMT12856",
    hostname: "hmt12856.pages.dev",
    status: d1 === "READY" ? "backend_ready" : "backend_not_ready",
    bindings: { d1, kv },
    ownerAuthentication,
    liveMarketData: "NOT_CONFIRMED_CHECK_PROVIDER_ENDPOINTS",
    note: "آماده بودن بک‌اند به معنی تأیید قیمت زنده نیست؛ وضعیت هر منبع باید جداگانه بررسی شود.",
    checkedAt: new Date().toISOString()
  }, 200, { "Cache-Control": "no-store" });
}
