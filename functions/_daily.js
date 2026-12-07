// منطق مشترک «محتوای روز»؛ تاریخ بر مبنای Asia/Tehran، چرخش قطعی، سنجاق مالک با اولویت.
export const KINDS = ["ayah", "hikmat", "quote", "poem"];
export const tehranDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const dayNumber = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
export function pick(items, date) {
  if (!items.length) return null;
  const pinned = items.find((x) => x.pin_date === date); if (pinned) return pinned;
  return items[dayNumber(date) % items.length];
}
const s = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
// اعتبارسنجی/پاک‌سازی بر اساس نوع؛ HTML ذخیره نمی‌شود (صفحات با textContent نمایش می‌دهند)
export function clean(kind, d) {
  d = d || {};
  if (kind === "ayah") {
    const surah = Number(d.surah); if (!(surah >= 1 && surah <= 114) || !/^\d{1,3}(-\d{1,3})?$/.test(String(d.ayah || ""))) return null;
    if (!s(d.ar, 1200) || !s(d.fa, 1200)) return null;
    return { ar: s(d.ar, 1200), fa: s(d.fa, 1200), surah, surahName: s(d.surahName, 40), ayah: String(d.ayah), note: s(d.note, 400), noteKind: s(d.noteKind, 80), source: s(d.source, 120), url: /^https:\/\//.test(d.url || "") ? s(d.url, 300) : "", translator: s(d.translator, 160), reviewed: d.reviewed === true };
  }
  if (!s(d.text, 1200)) return null;
  if (kind === "poem") return { text: s(d.text, 400), poet: s(d.poet, 80) };
  if (kind === "hikmat") return { text: s(d.text, 800), author: s(d.author, 80), source: s(d.source, 160) };
  return { text: s(d.text, 600), author: s(d.author, 80), nature: s(d.nature, 60) };
}
