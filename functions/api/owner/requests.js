import { json, requireRole, audit } from "../../_lib.js";
export async function onRequestGet({ request, env }) {
  const { err } = await requireRole(request, env, "owner"); if (err) return err;
  return json({ requests: (await env.DB.prepare("SELECT id,name,username,contact,note,status,created_at FROM vip_requests ORDER BY id DESC LIMIT 200").all()).results });
}
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  await env.DB.prepare("UPDATE vip_requests SET status=? WHERE id=?").bind(b.status === "new" ? "new" : "done", Number(b.id) || 0).run();
  await audit(env, "vip_request_" + (b.status === "new" ? "reopen" : "done"), s.username, request, "id=" + b.id);
  return json({ ok: true });
}
