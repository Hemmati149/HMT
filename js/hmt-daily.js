/* بارگذاری «محتوای روز» با کش محلی؛ در قطعی، آخرین نسخه‌ی معتبر را با تاریخ نشان می‌دهد. */
(function () {
  var KEY = "hmt-daily-v1", P = window.HMT_DAILY = {};
  function today() { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date()); } catch (e) { return ""; } }
  P.today = today;
  P.load = function () {
    var c = null; try { c = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    return fetch("/api/content/daily", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data: d })); } catch (e) {} return { data: d, cached: false };
    }).catch(function () { if (c && c.data) return { data: c.data, cached: true }; return { data: null, cached: false }; });
  };
  var el = function (t, cls, txt) { var e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  P.el = el;
  P.card = function (kind, it, cached, date) {
    var c = el("article", "hd-card hd-" + kind), L = { ayah: "آیه‌ی روز", hikmat: "سخن حکیمانه", quote: "سخنان بزرگان", poem: "شعر روز" }[kind];
    c.appendChild(el("h2", "hd-t", L));
    if (!it) { c.appendChild(el("p", "hd-m", "این بخش در حال حاضر در دسترس نیست.")); return c; }
    if (kind === "ayah") {
      var ar = el("p", "hd-ar", it.ar); ar.setAttribute("lang", "ar"); ar.setAttribute("dir", "rtl"); c.appendChild(ar);
      c.appendChild(el("p", "hd-fa", it.fa));
      c.appendChild(el("p", "hd-m", "سوره‌ی " + (it.surahName || it.surah) + "، آیه‌ی " + it.ayah));
      if (it.note) c.appendChild(el("p", "hd-n", (it.noteKind ? it.noteKind + ": " : "") + it.note));
      if (it.url) { var a = el("a", "hd-a", "مشاهده در منبع"); a.href = it.url; a.target = "_blank"; a.rel = "noopener noreferrer"; c.appendChild(a); }
      if (it.reviewed !== true) c.appendChild(el("p", "hd-w", "برگردان ساده و بازبینی‌نشده؛ مالک پس از تطبیق با مرجع تأیید می‌کند."));
    } else {
      c.appendChild(el("p", "hd-fa", it.text));
      var m = [it.author || it.poet, it.source, it.nature].filter(Boolean).join(" · "); if (m) c.appendChild(el("p", "hd-m", m));
    }
    if (cached) c.appendChild(el("p", "hd-w", "نمایش از حافظه‌ی دستگاه (آخرین نسخه‌ی دریافت‌شده)" + (date ? " · " + date : "")));
    return c;
  };
  var slot = document.getElementById("hmt-daily-slot");
  if (slot) P.load().then(function (r) {
    var d = r.data; slot.textContent = ""; if (!d) { slot.appendChild(el("p", "hd-m", "محتوای روز در دسترس نیست.")); return; }
    slot.appendChild(P.card("ayah", d.items.ayah, r.cached, d.date)); slot.appendChild(P.card("hikmat", d.items.hikmat, r.cached, d.date));
    var a = el("a", "hd-a", "همه‌ی بخش‌های امروز ←"); a.href = "/daily.html"; slot.appendChild(a);
  });
})();
