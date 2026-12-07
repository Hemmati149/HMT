import { isPublic, json, requireRole } from "../../_lib.js";
// میز VIP (فقط VIP به بالا؛ سمت سرور). داده‌ی محافظت‌شده پیش از مجوز هرگز ارسال نمی‌شود.
// بخش‌هایی که به منبع زنده نیاز دارند «pending» اعلام می‌شوند؛ هیچ مقدار ساختگی ساخته نمی‌شود.
export const PENDING = [
  { id: "ipo-news", title: "عرضه‌های در حال انجام و آخرین خبرها", needs: "منبع خبر/اطلاعیه‌ی عرضه با مجوز بازنشر" },
  { id: "pulse", title: "نبض بازار (شاخص کل، تراز حقیقی، گروه پیشرو)", needs: "TSETMC یا ارائه‌دهنده‌ی مجاز داده‌ی بورس" },
  { id: "smart-money", title: "رادار نماد (قدرت خریدار، پول هوشمند)", needs: "داده‌ی سفارش/حقیقی-حقوقی TSETMC" },
  { id: "news-plus", title: "خبرپلاس (منبع و اثر)", needs: "RSS/API خبر با مجوز" },
  { id: "auto-monitor", title: "پایش خودکار نرخ", needs: "Worker پایش (workers/monitor) + providerهای تأییدشده" }
];
export async function onRequestGet({ request, env }) {
  if (!isPublic(env)) { const { err } = await requireRole(request, env, "vip"); if (err) return err; } // نسخه‌ی عمومی: بدون سطح؛ دسترسی را دروازه‌ی سکان کنترل می‌کند
  const row = await env.DB.prepare("SELECT body,updated_at FROM content WHERE key=?").bind("vip:desk").first();
  let notes = [], structure = null;
  try { notes = (await env.DB.prepare("SELECT id,data FROM vip_notes WHERE active=1 ORDER BY sort,id").all()).results.map((r) => ({ id: r.id, ...JSON.parse(r.data) })); } catch (_) {}
  try { structure = await (await env.ASSETS.fetch(new URL("/portfolio-structure.json", request.url))).json(); } catch (_) {}
  const out = { ok: true, body: row ? row.body : null, updatedAt: row ? row.updated_at : null, notes, structure, pending: PENDING };
  if (!row) out.note = "محتوایی هنوز توسط مالک ثبت نشده است";
  return json(out);
}
