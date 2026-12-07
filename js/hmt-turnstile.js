/* افزودن خودکار Turnstile و فیلد کد دو مرحله‌ای به فرم‌های ورود/ثبت‌نام/درخواست؛ اعتبارسنجی نهایی فقط سمت سرور است. */
(function () {
  var tok = "", wid = null, W = window.HMT_TS = { token: function () { return tok; } };
  var rx = /\/api\/(auth\/(login|register)|vip\/request)$/, of = window.fetch;
  window.fetch = function (u, o) {
    try {
      if (o && o.method === "POST" && rx.test(String(u)) && typeof o.body === "string") {
        var b = JSON.parse(o.body); if (tok) b["cf-turnstile-response"] = tok;
        var otp = document.getElementById("hmt-otp"); if (otp && otp.value && /auth\/login$/.test(String(u))) b.otp = otp.value.replace(/\s/g, "");
        o = Object.assign({}, o, { body: JSON.stringify(b) });
      }
    } catch (e) {}
    var p = of.call(this, u, o);
    if (o && rx.test(String(u))) p.then(function () { tok = ""; try { if (window.turnstile && wid != null) window.turnstile.reset(wid); } catch (e) {} });
    return p;
  };
  function ui() {
    var pw = document.getElementById("lp") || document.getElementById("p"); if (!pw || document.getElementById("hmt-otp")) return;
    var i = document.createElement("input"); i.id = "hmt-otp"; i.inputMode = "numeric"; i.autocomplete = "one-time-code"; i.maxLength = 8; i.placeholder = "کد دو مرحله‌ای (فقط اگر برای حساب شما فعال است)"; i.setAttribute("aria-label", "کد دو مرحله‌ای");
    pw.parentNode.insertBefore(i, pw.nextSibling); i.className = pw.className; i.style.cssText = pw.style.cssText;
    fetch("/api/config").then(function (r) { return r.json(); }).then(function (c) {
      if (!c.turnstileSiteKey) return;
      var box = document.createElement("div"); box.id = "hmt-ts"; i.parentNode.insertBefore(box, i.nextSibling);
      var s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true;
      s.onload = function () { wid = window.turnstile.render(box, { sitekey: c.turnstileSiteKey, callback: function (t) { tok = t; }, "expired-callback": function () { tok = ""; } }); };
      document.head.appendChild(s);
    }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ui); else ui();
})();
