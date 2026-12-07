/* ابزارهای محاسباتی آموزشی HMT (توابع خالص، بدون شبکه). خروجی تصمیم مالی نیست. */
(function (root) {
  var COIN_FACTOR = 9.7596; // ۸٫۱۳۳ گرم × ۰٫۹۰۰ ÷ ۰٫۷۵ = معادل طلای ۱۸ عیار برای سکه‌ی امامی
  var num = function (x) { var n = typeof x === "string" ? parseFloat(x.replace(/[,،٬\s]/g, "")) : Number(x); return isFinite(n) ? n : NaN; };
  function positionSize(o) {
    var c = num(o.capital), r = num(o.riskPct), e = num(o.entry), s = num(o.stop), f = num(o.feePct || 0);
    if (!(c > 0 && r > 0 && r <= 100 && e > 0 && s > 0 && e !== s && f >= 0)) return { error: "ورودی نامعتبر: سرمایه، درصد ریسک، ورود و حدضرر باید مثبت باشند و ورود با حدضرر برابر نباشد" };
    var perUnit = Math.abs(e - s) + e * f / 100, maxLoss = c * r / 100, qty = Math.floor(maxLoss / perUnit);
    return { side: e > s ? "خرید" : "فروش", maxLoss: maxLoss, riskPerUnit: perUnit, qty: qty, value: qty * e, stopDistPct: Math.abs(e - s) / e * 100, capitalPct: qty * e / c * 100 };
  }
  function riskReward(o) {
    var e = num(o.entry), s = num(o.stop), t = num(o.target);
    if (!(e > 0 && s > 0 && t > 0) || e === s) return { error: "ورودی نامعتبر" };
    var long = e > s; if (long ? t <= e : t >= e) return { error: "هدف باید در جهت سود نسبت به ورود باشد" };
    return { ratio: Math.abs(t - e) / Math.abs(e - s), side: long ? "خرید" : "فروش" };
  }
  function coinBubble(o) {
    var coin = num(o.coin), g = num(o.gold18);
    if (!(coin > 0 && g > 0)) return { error: "قیمت سکه و طلای ۱۸ (هر گرم) لازم است" };
    var iv = g * COIN_FACTOR; return { intrinsic: iv, bubble: coin - iv, bubblePct: (coin - iv) / iv * 100, factor: COIN_FACTOR };
  }
  function impliedDollar(o) { // دلار ضمنی = قیمت هر گرم ۱۸ ÷ (۰٫۷۵ × قیمت هر گرم ۲۴ عیار به دلار)
    var g = num(o.gold18), oz = num(o.ounceUsd);
    if (!(g > 0 && oz > 0)) return { error: "قیمت طلای ۱۸ و انس جهانی لازم است" };
    return { rate: g / (0.75 * oz / 31.1035) };
  }
  function series(a) { var r = (a || []).map(num); return r.every(function (x) { return x > 0; }) ? r : null; }
  function sma(a, n) { a = series(a); if (!a || n < 1 || a.length < n) return null; var o = [], s = 0; for (var i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) o.push(s / n); } return o; }
  function ema(a, n) { a = series(a); if (!a || n < 1 || a.length < n) return null; var k = 2 / (n + 1), e = a.slice(0, n).reduce(function (x, y) { return x + y; }, 0) / n, o = [e]; for (var i = n; i < a.length; i++) { e = a[i] * k + e * (1 - k); o.push(e); } return o; }
  function rsi(a, n) { // Wilder
    n = n || 14; a = series(a); if (!a || a.length <= n) return null; var g = 0, l = 0, i;
    for (i = 1; i <= n; i++) { var d = a[i] - a[i - 1]; if (d >= 0) g += d; else l -= d; }
    g /= n; l /= n; var f = function () { return l === 0 ? 100 : 100 - 100 / (1 + g / l); }, o = [f()];
    for (i = n + 1; i < a.length; i++) { var x = a[i] - a[i - 1]; g = (g * (n - 1) + (x > 0 ? x : 0)) / n; l = (l * (n - 1) + (x < 0 ? -x : 0)) / n; o.push(f()); }
    return o;
  }
  function macd(a, fast, slow, sig) {
    fast = fast || 12; slow = slow || 26; sig = sig || 9; var ef = ema(a, fast), es = ema(a, slow); if (!ef || !es) return null;
    var off = slow - fast, m = es.map(function (v, i) { return ef[i + off] - v; }), s = ema2(m, sig); if (!s) return { macd: m, signal: [], hist: [] };
    return { macd: m, signal: s, hist: s.map(function (v, i) { return m[i + sig - 1] - v; }) };
  }
  function ema2(a, n) { if (a.length < n) return null; var k = 2 / (n + 1), e = a.slice(0, n).reduce(function (x, y) { return x + y; }, 0) / n, o = [e]; for (var i = n; i < a.length; i++) { e = a[i] * k + e * (1 - k); o.push(e); } return o; }
  var API = { positionSize: positionSize, riskReward: riskReward, coinBubble: coinBubble, impliedDollar: impliedDollar, sma: sma, ema: ema, rsi: rsi, macd: macd, parse: function (t) { return String(t || "").split(/[\s,;،\n]+/).filter(Boolean).map(num); }, COIN_FACTOR: COIN_FACTOR };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.HMT_CALCS = API;
})(typeof window !== "undefined" ? window : globalThis);
