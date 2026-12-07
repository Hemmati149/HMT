import { json, requireRole, audit } from "../../_lib.js";
const s = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").trim().slice(0, n);
export async function onRequestGet({ request, env }) {
  const { err } = await requireRole(request, env, "owner"); if (err) return err;
  const k = new URL(request.url).searchParams.get("kind") === "legacy" ? "legacy" : "article";
  return json({ items: (await env.DB.prepare("SELECT id,title,tag,body,active,sort,updated_at FROM articles WHERE kind=? ORDER BY sort,id DESC").bind(k).all()).results });
}
export async function onRequestPost({ request, env }) {
  const { s: me, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const id = Number(b.id) || 0, now = new Date().toISOString();
  if (b.action === "delete") { if (!id) return json({ error: "id_required" }, 400); await env.DB.prepare("DELETE FROM articles WHERE id=?").bind(id).run(); await audit(env, "article_delete", me.username, request, "#" + id); return json({ ok: true }); }
  const kind = b.kind === "legacy" ? "legacy" : "article", title = s(b.title, 140), body = s(b.body, 20000);
  if (!title || !body) return json({ error: "invalid_content" }, 400);
  if (id) {
    const r = await env.DB.prepare("UPDATE articles SET kind=?,title=?,tag=?,body=?,active=?,sort=?,updated_at=?,updated_by=? WHERE id=?").bind(kind, title, s(b.tag, 60), body, b.active === false ? 0 : 1, Number(b.sort) || 0, now, me.username, id).run();
    if (!r.meta.changes) return json({ error: "not_found" }, 404); await audit(env, "article_edit", me.username, request, "#" + id); return json({ ok: true, id });
  }
  const r = await env.DB.prepare("INSERT INTO articles (kind,title,tag,body,active,sort,updated_at,updated_by) VALUES (?,?,?,?,?,?,?,?)").bind(kind, title, s(b.tag, 60), body, b.active === false ? 0 : 1, Number(b.sort) || 0, now, me.username).run();
  await audit(env, "article_create", me.username, request, kind); return json({ ok: true, id: r.meta.last_row_id }, 201);
}
