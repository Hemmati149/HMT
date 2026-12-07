import { json, requireRole, sha256hex, setCookie, audit, COOKIE } from "../../_lib.js";
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "member", { mutating: true });
  if (err) return err;
  const raw = (request.headers.get("Cookie") || "").split(/;\s*/).find((c) => c.startsWith(COOKIE + "="))?.split("=")[1];
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256hex(raw)).run();
  await audit(env, "logout", s.username, request);
  return json({ ok: true }, 200, { "Set-Cookie": setCookie("", 0) });
}
