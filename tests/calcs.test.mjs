import assert from "node:assert/strict";
import "../js/hmt-calcs.js";
const C = globalThis.HMT_CALCS;
const near = (a, b, e = 0.05) => assert(Math.abs(a - b) <= e, `${a} !≈ ${b}`);
// اندازه‌ی موقعیت: سرمایه ۱۰۰ میلیون، ریسک ۲٪، ورود ۱۰۰۰، حدضرر ۹۵۰ → زیان مجاز ۲ میلیون، ریسک هر واحد ۵۰ → ۴۰٬۰۰۰ واحد
let p = C.positionSize({ capital: 100e6, riskPct: 2, entry: 1000, stop: 950 }); assert.equal(p.qty, 40000); assert.equal(p.value, 40e6); near(p.stopDistPct, 5, 1e-9); assert.equal(p.side, "خرید");
p = C.positionSize({ capital: 100e6, riskPct: 2, entry: 950, stop: 1000 }); assert.equal(p.side, "فروش"); assert.equal(p.qty, 40000);
assert(C.positionSize({ capital: 100e6, riskPct: 2, entry: 1000, stop: 1000 }).error); assert(C.positionSize({ capital: 0, riskPct: 2, entry: 1000, stop: 900 }).error); assert(C.positionSize({ capital: 1e6, riskPct: 101, entry: 10, stop: 9 }).error);
assert.equal(C.positionSize({ capital: "100,000,000", riskPct: "2", entry: "1,000", stop: "950" }).qty, 40000);
assert(C.positionSize({ capital: 100e6, riskPct: 2, entry: 1000, stop: 950, feePct: 1 }).qty < 40000);
// ریسک به ریوارد
near(C.riskReward({ entry: 100, stop: 90, target: 130 }).ratio, 3, 1e-9); assert(C.riskReward({ entry: 100, stop: 90, target: 95 }).error); near(C.riskReward({ entry: 100, stop: 110, target: 70 }).ratio, 3, 1e-9);
// حباب سکه: طلای ۱۸ = ۵٬۰۰۰٬۰۰۰ → ارزش ذاتی ≈ ۴۸٬۷۹۸٬۰۰۰
const cb = C.coinBubble({ coin: 55e6, gold18: 5e6 }); near(cb.intrinsic, 48798000, 1e-3); near(cb.bubble, 6202000, 1e-3); assert(C.coinBubble({ coin: 0, gold18: 1 }).error);
near(C.impliedDollar({ gold18: 5e6, ounceUsd: 2000 }).rate, 5e6 / (0.75 * 2000 / 31.1035), 1e-6);
// میانگین‌ها
assert.deepEqual(C.sma([1, 2, 3, 4, 5], 3), [2, 3, 4]); assert.equal(C.sma([1, 2], 3), null); assert.equal(C.sma([1, -2, 3], 2), null);
near(C.ema([10, 10, 10, 10], 3).at(-1), 10, 1e-12); const e = C.ema([1, 2, 3, 4, 5], 3); near(e[0], 2, 1e-12); near(e[1], 3, 1e-12); near(e[2], 4, 1e-12);
// RSI (Wilder، نمونه‌ی کلاسیک ۱۴ دوره‌ای): اولین مقدار ≈ ۷۰٫۵۳
const px = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.10, 45.42, 45.84, 46.08, 45.89, 46.03, 45.61, 46.28, 46.28, 46.00, 46.03, 46.41, 46.22, 45.64];
const r = C.rsi(px, 14); near(r[0], 70.46, 0.15); assert(r.length === px.length - 14); assert(r.every((v) => v >= 0 && v <= 100));
assert.equal(C.rsi([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], 14)[0], 100); assert.equal(C.rsi([1, 2, 3], 14), null);
// MACD روی سری ثابت = صفر؛ روی سری صعودی مثبت
const flat = Array(60).fill(10), m0 = C.macd(flat); near(m0.macd.at(-1), 0, 1e-12); near(m0.hist.at(-1), 0, 1e-12);
const up = Array.from({ length: 60 }, (_, i) => 100 + i), m1 = C.macd(up); assert(m1.macd.at(-1) > 0); assert.equal(C.macd([1, 2, 3]), null);
assert.deepEqual(C.parse("1, 2؛ 3\n4"), [1, 2, 3, 4]);
console.log("PASS calcs: اندازه‌ی موقعیت (خرید/فروش/کارمزد/مرزی)، R:R، حباب سکه، دلار ضمنی، SMA/EMA، RSI وایلدر، MACD");
