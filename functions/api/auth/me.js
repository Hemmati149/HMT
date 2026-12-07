import { json, getSession } from "../../_lib.js";
export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ authenticated: false, backend: "not_configured" });
  const s = await getSession(request, env);
  return json(s ? { authenticated: true, username: s.username, role: s.role, csrf: s.csrf } : { authenticated: false });
}
