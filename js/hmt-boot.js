/* موتور مرکزی بوت HMT12856: یک‌بار بارگذاری موازی، کش مشترک برای همه صفحات.
   هیچ مقدار ساختگی ساخته نمی‌شود؛ شکست هر منبع صریح ثبت می‌شود. */
(function () {
  var TASKS = [
    ["auth", "/api/auth/me", "شناسایی سطح کاربر"],
    ["rates", "/data/rates-15.json", "۱۵ نرخ مرجع"],
    ["ticker", "/api/ticker", "چهار تیکر بازار"],
    ["instruments", "/data/instruments.json", "ابزارهای مالی"],
    ["services", "/data/services.json", "خدمات و سطح‌ها"],
    ["status", "/api/status", "وضعیت سرویس‌ها"]
  ];
  var TIERS = { guest: "مهمان", member: "کاربر عادی", supporter: "حامی", vip: "VIP", plus: "ناخدا+", proplus: "پرو‌پلاس", owner: "مالک" };
  var KEY = "hmt-boot-v1", TTL = 5 * 60 * 1000;
  var B = window.HMT_BOOT = { tasks: TASKS.map(function (t) { return { id: t[0], label: t[2], state: "wait" }; }), data: {}, tier: "guest", tierLabel: TIERS.guest, csrf: null, tiers: TIERS };
  var listeners = [];
  B.onProgress = function (fn) { listeners.push(fn); };
  function emit() { listeners.forEach(function (f) { try { f(B); } catch (e) {} }); }
  B.get = function (id) { return B.data[id]; };
  B.cached = function () { try { var c = JSON.parse(sessionStorage.getItem(KEY) || "null"); return c && Date.now() - c.at < TTL ? c : null; } catch (e) { return null; } };
  function load(t, i) {
    var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 8000);
    B.tasks[i].state = "run"; emit();
    return fetch(t[1], { cache: "no-store", credentials: "same-origin", signal: ctl.signal })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { B.data[t[0]] = j; B.tasks[i].state = "ok"; })
      .catch(function () { B.tasks[i].state = "fail"; })
      .then(function () { clearTimeout(to); emit(); });
  }
  B.start = function () {
    if (B._p) return B._p;
    B._p = Promise.all(TASKS.map(load.bind(null))).then(function () {
      var a = B.data.auth;
      if (a && a.authenticated && TIERS[a.role]) { B.tier = a.role; B.tierLabel = TIERS[a.role]; B.csrf = a.csrf; }
      try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data: B.data, tier: B.tier })); } catch (e) {}
      B.done = true; emit(); return B;
    });
    return B._p;
  };
  var c = B.cached(); if (c) { B.data = c.data; B.tier = c.tier; B.tierLabel = TIERS[c.tier] || TIERS.guest; }
})();
