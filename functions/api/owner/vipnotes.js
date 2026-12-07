import { json, requireRole, audit } from "../../_lib.js";
const s = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const clean = (d) => { d = d || {}; const sym = s(d.symbol, 24); if (!sym) return null; return { symbol: sym, entryZone: s(d.entryZone, 60), target: s(d.target, 60), support: s(d.support, 60), note: s(d.note, 600) }; };
export async function onRequestGet({ request, env }) {
  const { err } = await requireRole(request, env, "owner"); if (err) return err;
  return json({ notes: (await env.DB.prepare("SELECT id,data,active,sort,updated_at,updated_by FROM vip_notes ORDER BY sort,id").all()).results.map((r) => ({ ...r, data: JSON.parse(r.data) })) });
}
export async function onRequestPost({ request, env }) {
  const { s: me, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const now = new Date().toISOString(), id = Number(b.id) || 0;
  if (b.action === "delete") { if (!id) return json({ error: "id_required" }, 400); await env.DB.prepare("DELETE FROM vip_notes WHERE id=?").bind(id).run(); await audit(env, "vipnote_delete", me.username, request, "#" + id); return json({ ok: true }); }
  const c = clean(b.data); if (!c) return json({ error: "invalid_content" }, 400);
  if (id) {
    const r = await env.DB.prepare("UPDATE vip_notes SET data=?,active=?,sort=?,updated_at=?,updated_by=? WHERE id=?").bind(JSON.stringify(c), b.active === false ? 0 : 1, Number(b.sort) || 0, now, me.username, id).run();
    if (!r.meta.changes) return json({ error: "not_found" }, 404);
    await audit(env, "vipnote_edit", me.username, request, "#" + id); return json({ ok: true, id });
  }
  const r = await env.DB.prepare("INSERT INTO vip_notes (data,active,sort,updated_at,updated_by) VALUES (?,?,?,?,?)").bind(JSON.stringify(c), b.active === false ? 0 : 1, Number(b.sort) || 0, now, me.username).run();
  await audit(env, "vipnote_create", me.username, request, c.symbol); return json({ ok: true, id: r.meta.last_row_id }, 201);
}
