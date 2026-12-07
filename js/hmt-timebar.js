/* نوار زمان: ساعت و تاریخ Asia/Tehran + شعر در مرکز (چرخش آرام، قابل توقف). بدون مقدار ثابت. */
(function () {
  if (window.__hmtTb || /^\/(index(\.html)?)?$/.test(location.pathname) || document.getElementById("topbar")) return; window.__hmtTb = 1;
  var st = document.createElement("style");
  st.textContent = "#hmt-timebar{display:flex;align-items:center;gap:10px;direction:rtl;background:linear-gradient(90deg,#050d18,#0b1c30,#050d18);border-bottom:1px solid rgba(245,185,66,.4);padding:6px 10px;color:#e8f4ff;font:600 .74rem system-ui,Tahoma;min-height:38px}" +
  "#hmt-timebar .tm{direction:ltr;font-variant-numeric:tabular-nums;color:#00e5ff;white-space:nowrap}#hmt-timebar .dt{color:#8aa0b8;white-space:nowrap}#hmt-timebar .ist{color:#f5b942;font-size:.68rem}#hmt-timebar .pm{flex:1;text-align:center;color:#f5b942;font-family:'Amiri','Scheherazade New',serif;font-size:.86rem;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;transition:opacity .7s}" +
  "#hmt-timebar .pm.f{opacity:0}#hmt-timebar button{background:none;border:1px solid rgba(255,255,255,.2);color:#cfe;border-radius:8px;min-width:30px;min-height:30px;cursor:pointer;font-size:.8rem}@media(max-width:520px){#hmt-timebar .dt,#hmt-timebar .ist{display:none}}@media(prefers-reduced-motion:reduce){#hmt-timebar .pm{transition:none}}";
  document.head.appendChild(st);
  var b = document.createElement("div"); b.id = "hmt-timebar"; b.setAttribute("role", "region"); b.setAttribute("aria-label", "ساعت تهران و شعر");
  b.innerHTML = '<span class="tm" id="tb-t" aria-label="ساعت تهران">--:--:--</span><span class="dt" id="tb-d"></span><span class="tm ist" id="tb-i" aria-label="ساعت استانبول" title="Asia/Istanbul"></span><span class="pm" id="tb-p" aria-live="off"></span><button type="button" id="tb-b" aria-label="توقف چرخش شعر" aria-pressed="false">⏸</button>';
  function mount() { document.body.insertBefore(b, document.body.firstChild); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
  var tf = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  var df = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { timeZone: "Asia/Tehran", weekday: "long", day: "numeric", month: "long", year: "numeric" });
  var tfi = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Istanbul", hour: "2-digit", minute: "2-digit", hour12: false });
  function tick() { var n = new Date(); document.getElementById("tb-i").textContent = "IST " + tfi.format(n); document.getElementById("tb-t").textContent = tf.format(n); document.getElementById("tb-d").textContent = df.format(n); }
  tick(); setInterval(tick, 1000);
  var poems = [], i = 0, paused = false, p = document.getElementById("tb-p");
  function show() { if (!poems.length) return; var f = poems[i % poems.length]; p.classList.add("f"); setTimeout(function () { p.textContent = f.text + (f.poet && f.poet !== "از متن قبلی سایت" ? " — " + f.poet : ""); p.title = p.textContent; p.classList.remove("f"); }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 400); i++; }
  var s = document.createElement("script"); s.src = "/js/hmt-daily.js"; s.onload = function () {
    window.HMT_DAILY.load().then(function (r) { if (r.data && r.data.poems && r.data.poems.length) { poems = r.data.poems; var k = new Date().getDate() % poems.length; i = k; show(); } else p.textContent = ""; });
  }; document.head.appendChild(s);
  setInterval(function () { if (!paused) show(); }, 9000);
  document.addEventListener("click", function (e) { var t = e.target.closest("#tb-b"); if (!t) return; paused = !paused; t.textContent = paused ? "▶" : "⏸"; t.setAttribute("aria-pressed", String(paused)); t.setAttribute("aria-label", paused ? "ادامه‌ی چرخش شعر" : "توقف چرخش شعر"); });
})();
