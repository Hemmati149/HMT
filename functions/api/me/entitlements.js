import { isPublic, json, getSession, FEATURES, can } from "../../_lib.js";
export async function onRequestGet({ request, env }) {
  if (isPublic(env)) return json({ role: "public", username: null, expiresAt: null, features: Object.keys(FEATURES).filter((f) => f !== "owner_panel"), locked: ["owner_panel"] });
  const s = env.DB ? await getSession(request, env) : null, role = s ? s.role : "guest";
  return json({ role, username: s?.username || null, expiresAt: s?.tier_expires_at || null, features: Object.keys(FEATURES).filter((f) => can(role, f)), locked: Object.keys(FEATURES).filter((f) => !can(role, f)) });
}
