/* داک پایین صفحه: همیشه روی صفحه، ثابت در پایین موبایل (safe-area)، قابل جمع‌شدن.
   نرخ‌ها فقط از داده بوت؛ بدون داده معتبر، «—» و وضعیت صادقانه. */
(function () {
  if (window.__hmtDock || /^\/(index(\.html)?)?$/.test(location.pathname)) return; window.__hmtDock = 1;
  var css = ".hmt-dock{position:fixed;left:0;right:0;bottom:0;z-index:9000;direction:rtl;font-family:system-ui,Tahoma,sans-serif;padding:0 8px calc(6px + env(safe-area-inset-bottom));pointer-events:none}" +
  ".hmt-dock *{box-sizing:border-box}.hmt-dock .in{pointer-events:auto;max-width:760px;margin:0 auto;background:linear-gradient(180deg,rgba(14,32,54,.96),rgba(4,10,20,.98));border:1px solid rgba(245,185,66,.45);border-radius:18px;box-shadow:0 -8px 28px rgba(0,0,0,.55),0 0 0 1px rgba(0,229,255,.12) inset;backdrop-filter:blur(10px);overflow:hidden}" +
  ".hmt-dock .rates{display:flex;gap:6px;overflow-x:auto;padding:7px 10px;font-size:.68rem;color:#cfe;border-bottom:1px solid rgba(255,255,255,.08);scrollbar-width:none}.hmt-dock .rates::-webkit-scrollbar{display:none}" +
  ".hmt-dock .rates span{flex:0 0 auto;padding:2px 9px;border-radius:999px;background:rgba(0,229,255,.08);white-space:nowrap}.hmt-dock .rates b{color:#f5b942;margin-inline-start:4px;direction:ltr;display:inline-block}.hmt-dock .rates .st{color:#8aa0b8;background:none}" +
  ".hmt-dock .bar{display:flex;align-items:stretch}.hmt-dock .bar a,.hmt-dock .bar button{flex:1;min-height:48px;color:#e8f4ff;text-decoration:none;font:700 .66rem system-ui,Tahoma;background:none;border:0;border-inline-start:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer}" +
  ".hmt-dock .bar a:first-child{border:0}.hmt-dock .bar i{font-style:normal;font-size:1.05rem}.hmt-dock .bar a:active,.hmt-dock .bar button:active{background:rgba(245,185,66,.15)}.hmt-dock .bar a.cur{color:#f5b942}" +
  ".hmt-dock.min .rates{display:none}.hmt-dock.min .bar a span{display:none}.hmt-dock.min .bar a,.hmt-dock.min .bar button{min-height:40px}" +
  "body{padding-bottom:calc(112px + env(safe-area-inset-bottom))!important}@media(min-width:900px){.hmt-dock{display:none}body{padding-bottom:0!important}}@media (prefers-reduced-motion:reduce){.hmt-dock *{transition:none!important}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var L = [["/dashboard.html", "🧭", "داشبورد"], ["/gates/calc.html", "🧮", "محاسبه‌گر"], ["/decision.html", "⚖️", "تصمیم"], ["/watch.html", "👁", "دیده‌بان"], ["/vip.html", "💎", "VIP"], ["/support.html", "🤝", "حمایت"]];
  var d = document.createElement("div"); d.className = "hmt-dock"; d.setAttribute("role", "navigation"); d.setAttribute("aria-label", "دسترسی سریع");
  d.innerHTML = '<div class="in"><div class="rates" id="hmt-dk-rates"><span class="st">در حال دریافت نرخ‌ها…</span></div><div class="bar">' +
    L.map(function (x) { return '<a href="' + x[0] + '"' + (location.pathname.replace(/\.html$/, "") === x[0].replace(/\.html$/, "") ? ' class="cur"' : "") + "><i>" + x[1] + "</i><span>" + x[2] + "</span></a>"; }).join("") +
    '<button type="button" id="hmt-dk-t" aria-label="جمع/باز کردن داک"><i>⌄</i><span>جمع</span></button></div></div>';
  function mount() { document.body.appendChild(d); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
  var min = false; try { min = localStorage.getItem("hmt-dock-min") === "1"; } catch (e) {} if (min) d.classList.add("min");
  d.addEventListener("click", function (e) { var b = e.target.closest("#hmt-dk-t"); if (!b) return; d.classList.toggle("min"); try { localStorage.setItem("hmt-dock-min", d.classList.contains("min") ? "1" : "0"); } catch (x) {} });
  function fa(n) { try { return Number(n).toLocaleString("fa-IR"); } catch (e) { return n; } }
  function paint() {
    var box = document.getElementById("hmt-dk-rates"), B = window.HMT_BOOT, r = B && B.data && B.data.rates;
    if (!box) return;
    if (!r || !Array.isArray(r.items)) { box.innerHTML = '<span class="st">نرخ‌ها در دسترس نیست</span>'; return; }
    var age = Date.now() - Date.parse(r.fetched_at || 0), stale = !(age < 36e5 * 24);
    var rows = r.items.map(function (it) { var s = (it.sources || []).find(function (x) { return Number(x.price) > 0; }); return s ? "<span>" + it.title + "<b>" + fa(s.price) + "</b></span>" : ""; }).join("");
    box.innerHTML = (rows || '<span class="st">دادهٔ معتبر نیست</span>') + (stale ? '<span class="st">⚠ داده قدیمی</span>' : "");
  }
  if (window.HMT_BOOT) { window.HMT_BOOT.onProgress(paint); paint(); if (window.HMT_BOOT.start) window.HMT_BOOT.start(); }
})();
