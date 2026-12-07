import { json, requireRole, audit } from "../../_lib.js";
const T = ["guest", "member", "supporter", "vip", "plus", "proplus", "owner"];
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const id = String(b.id || "").replace(/[^a-z0-9_-]/gi, "").slice(0, 40); if (!id) return json({ error: "invalid_id" }, 400);
  if (b.action === "delete") { await env.DB.prepare("DELETE FROM services WHERE id=?").bind(id).run(); await audit(env, "service_delete", s.username, request, id); return json({ ok: true }); }
  const d = b.data || {}; if (!d.name || !T.includes(d.min_tier || "guest")) return json({ error: "invalid_service" }, 400);
  const clean = { id, name: String(d.name).slice(0, 80), category: String(d.category || "").slice(0, 40), description: String(d.description || "").slice(0, 300), referral_link: /^https:\/\//.test(d.referral_link || "") ? d.referral_link : "", reward: String(d.reward || "").slice(0, 120), min_tier: d.min_tier || "guest", is_active: d.is_active !== false, order: Number(d.order) || 0 };
  await env.DB.prepare("INSERT INTO services (id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data").bind(id, JSON.stringify(clean)).run();
  await audit(env, "service_upsert", s.username, request, id + " tier=" + clean.min_tier);
  return json({ ok: true });
}
