# ماتریس وضعیت (PASS / NOT TESTED / BLOCKED)
| قابلیت | جایگاه | وضعیت | شاهد |
|---|---|---|---|
| آماده‌سازی انتشار Pages با Wrangler | tools/deploy-cloudflare.mjs، wrangler.toml | PASS (شبیه‌سازی فرمان‌ها) · NOT TESTED روی حساب واقعی | ساخت/اتصال D1 و KV، migration، Secrets و deploy در یک فرمان؛ انتشار واقعی هنوز انجام نشده |
| بررسی استاتیک و سلامت مسیرها | tools/check.mjs، npm run test:all | PASS | JSON، JavaScript، HTML، مسیرها، redirectها، manifest و آیکون‌ها |
| تشخیص وضعیت واقعی backend | functions/api/status.js | PASS (آزمون واحد) | D1/KV/Secrets را گزارش می‌کند؛ وضعیت منبع قیمت جداست |
| قفل دامنه و canonical رادار | radar.html | PASS (بررسی استاتیک) | مقصد `hmt12856.pages.dev`؛ قفل قدیمی Netlify حذف شد |
| تفکیک داشبورد و رادار | dashboard.html ↔ gates/radar.html، radar.html | PASS | رادار فقط لینک در داشبورد؛ رادار کامل در دروازه مستقل |
| چهار تیکر بالای داشبورد | dashboard.html (`#hmt-top-tickers`) | PASS (UI)، BLOCKED (داده زنده) | بالاتر از hero؛ بدون منبع = «منبع متصل نیست» |
| ورود/خروج/نشست/CSRF/قفل ۱۵ دقیقه | functions/api/auth/* | PASS (آزمون واحد) · NOT TESTED روی Cloudflare واقعی | tests/auth.test.mjs |
| RBAC سمت سرور (guest…owner) | functions/_lib.js `requireRole` | PASS (آزمون واحد) | کاربر عادی به API مالک ۴۰۳ |
| گزارش مالک | /api/owner/audit | PASS (آزمون واحد) | |
| D1 schema (users, sessions, memberships, entitlements, watchlists, portfolios, alerts, audit_events, content, services, provider_status) | migrations/0001_init.sql | آماده؛ NOT TESTED روی D1 واقعی | |
| ۱۵۰۰ نماد واقعی | command-center.html | BLOCKED | فهرست رسمی لازم است؛ ۵۷ رکورد واقعی |
| داده زنده دومنبعی / tala.ir | data/rates-15.json | BLOCKED | مجوز و پوشش تأییدنشده |
| Pro Plus Tunnel | — | BLOCKED | مشخصات سرویس ندارد |
| آیه روز با منبع معتبر | — | BLOCKED | متن مجاز و دارای ارجاع لازم است |
| CRUD محتوا/دانشنامه/سخن روز در سرور | netlify/functions/cms-* | NOT MIGRATED | هنوز Netlify؛ جدول `content` آماده است |
| استقرار زنده Cloudflare | — | NOT TESTED | استقرار زنده انجام نشد |
| درب ورودی سکان + موتور بوت + تشخیص سطح | enter.html، js/hmt-boot.js | PASS (آزمون مرورگر: برگشت زودهنگام، ساعت‌گرد، پادساعت‌گرد، ۴ تیکر، بدون خطا) | تشخیص سطح واقعی منتظر D1 روی Cloudflare است |
| داک پایین صفحه (همیشه روی صفحه، قابل جمع‌شدن، نرخ‌ها از بوت) | js/hmt-dock.js روی ۲۶ صفحه | PASS (مرورگر موبایل ۳۹۰×۷۶۰، چسبیده به پایین، بدون خطا) | روی دسکتاپ پهن مخفی است |
| پروکسی TSETMC روی Cloudflare | functions/api/market/tsetmc.js، market.html | PASS (آزمون واحد) · NOT TESTED زنده | دسترسی cdn.tsetmc.com از Cloudflare تضمین نیست؛ در شکست 502 صادقانه |
| فهرست واقعی ۱۵۰۰ نماد | — | BLOCKED | در هیچ‌یک از ZIPها فهرست واقعی نیست؛ ۵۷ رکورد واقعی + جست‌وجوی زنده TSETMC |
| portfolio-mofid.json (خروجی شخصی کارگزاری) | حذف از بسته عمومی | انجام شد | پرتفوی شخصی مالک بود؛ جدا تحویل شد، عمومی منتشر نکنید |
| توابع Netlify (live-board, news-feed, cms-*, market-proxy) | netlify/functions | NOT MIGRATED | روی Cloudflare کار نمی‌کنند؛ صفحات بدون آن‌ها «نامعتبر» نشان می‌دهند |
| مرورگر ۴ بازار و ۱۵۰۰ نماد | gates/markets.html، data/symbols-registry.json (۲۹۳ نماد پایه)، tools/seed-registry.py | PASS (مرورگر: شمارش، جست‌وجوی ي/ك عربی، فیلتر، صفحه‌بندی ۱۰۰، جزئیات، بدون overflow موبایل) | ردیف‌های ساختگی «X-41» حذف شد؛ همه ردیف‌های افزوده verified=false تا تطبیق زنده |
| رمزارز ۲۵۰ (رتبه و قیمت زنده) | functions/api/market/crypto.js | PASS (آزمون واحد) · NOT TESTED زنده | منبع CoinGecko؛ در شکست ۵۰۲ و «پایه» |
| بورس/فرابورس تا ۹۰۰ (فهرست زنده) | gates/markets.html ← /api/market/tsetmc?op=watch | NOT TESTED زنده | نگاشت فیلدهای watch با پاسخ واقعی TSETMC باید تأیید شود |
| کالا و انرژی ۳۵۰ | data/symbols-registry.json | PARTIAL (۴۵ قلم) | فهرست رسمی بورس کالا/انرژی لازم است |
| منوی کناری دروازه‌ها روی موبایل | js/side-gates.js | PASS | کشوی جمع‌شونده؛ دیگر روی محتوا نمی‌افتد |
| سطح‌بندی عضویت (مهمان…مالک)، انقضای خودکار | functions/_lib.js، migrations/0002 | PASS (SQLite واقعی، ۱۹ آزمون) | روی Cloudflare/D1 واقعی NOT TESTED |
| ثبت‌نام و ارتقا با کد دعوت (قفل ۱۵ دقیقه‌ای، ظرفیت، انقضا) | api/auth/register.js، api/auth/redeem.js، api/owner/invites.js | PASS | کد فقط به‌صورت هش؛ پرداخت خودکار ندارد، مالک کد می‌دهد |
| پنل مالک (آمار، کد، اعضا، درخواست‌ها، گزارش) | owner-panel.html | PASS (مرورگر موبایل با API ساختگی) + PASS (API) | ویرایش خدمات هنوز UI ندارد (API آماده) |
| دروازه VIP + درخواست عضویت + میز VIP | vip.html، api/vip/* | PASS (واحد + مرورگر) | محتوای میز را مالک در جدول content ثبت می‌کند؛ ویرایشگر محتوا هنوز نیست |
| فیلتر خدمات بر اساس سطح | api/services.js، api/owner/services.js | PASS (واحد) | آیتم قفل فقط شمارش؛ داشبورد هنوز از فایل عمومی می‌خواند |
| صفحه‌ی ویژه‌ی حامی | membership.html، support.html | PARTIAL | حامی = سطح و قابلیت دارد؛ صفحه‌ی اختصاصی محتوای حامی ساخته نشد |
| تونل پروپلاس | — | BLOCKED | مشخصات سرویس نداریم |
| MFA اجباری مالک، step-up، فهرست/لغو نشست | functions/_lib.js، api/auth/stepup.js، sessions.js | PASS (security.test) | روی Cloudflare NOT TESTED |
| پشتیبان رمزگذاری‌شده A/B/C + restore (preview، snapshot، rollback، اتمیک) | functions/_backup.js، api/owner/backup.js، restore.js، owner-panel | PASS (۱۲ گروه آزمون) | فلش خودکار ممکن نیست؛ دانلود/انتخاب فایل |
| ورود با فلش اختصاصی | account.html (اعلان) | BLOCKED | قرارداد برنامه‌ی فلش لازم |
| صفحه‌ی نماد /symbol/{sym} | symbol.html + _redirects | PASS (مرورگر) | noindex تا فهرست رسمی |
| Service Worker بدون cache خصوصی + offline | sw.js، offline.html | NOT TESTED | فقط syntax |
| CSP و هدرهای امنیتی | _headers | NOT TESTED روی Cloudflare | — |
| تفکیک رادار از داشبورد؛ لینک‌های رادار | radar.html، dashboard.html، gates/* | PASS (مرورگر) | لینک‌های `/#view-radar` و `/?gate=radar` که به ورودی می‌خوردند اصلاح شد؛ منوی قدیمی رادار به صفحه‌های جدید هدایت می‌شود |
| انتقال امکانات قدیمی به داشبورد/دروازه‌ها | docs/MIGRATION-LEDGER-FA.md | PARTIAL | میز VIP نرخ‌ها، مقالات، مدیریت نرخ‌ها هنوز منتقل نشده |
| میز VIP: یادداشت‌ها، اندازه‌ی موقعیت، R:R، حباب سکه، دلار ضمنی، RSI/SMA/EMA/MACD، ساختارپلاس | vip.html، js/hmt-calcs.js، api/vip/desk.js، api/owner/vipnotes.js | PASS (calcs/vipdesk tests + مرورگر موبایل) | ورودی‌ها دستی؛ نسخه‌ی زنده ⛔. بخش‌های pending (عرضه/خبر/نبض/رادار/پایش) BLOCKED با اعلام منبع مورد نیاز |
| نسخه‌ی عمومی بدون سطح‌بندی؛ تنظیمات فقط مالک | HMT_PUBLIC_MODE (پیش‌فرض) | PASS (public.test + workerd) | ثبت‌نام/کد/درخواست عضویت ۴۰۴؛ میز VIP و خدمات برای همه |
| دروازه‌ی سکان سمت سرور (PoW، رد حرکت، گذرنامه، middleware) | functions/_gate.js، _middleware.js، api/gate/* | PASS (gate.test + workerd + مرورگر) | WAF برای مرورگر خودکار هدفمند لازم است |
| سکان تأییدشده‌ی FINAL به‌جای سکان جدید | index.html | PASS (مرورگر: ساعت‌گرد، پادساعت‌گرد، صفحه‌کلید، شکست تأیید) | مقصد: داشبورد/میز VIP |
| رادار نهایی + ویجت مدرن | radar.html | PASS (بارگذاری و ویجت)؛ بخش‌های زنده ⛔ | وابسته به توابع Netlify (۵۰۳ شفاف) |
| نگارش: دانشنامه ۳۸ فصل + مقالات (CMS) | gates/writing.html، api/articles، owner/articles | PASS | متن دانشنامه پیش‌نویس آموزشی؛ مقالات را مالک اضافه می‌کند |
| میراث: عکس‌ها، کارنامه، کنفرانس (CMS) | gates/legacy.html | PASS | محتوای کارنامه/کنفرانس را مالک اضافه می‌کند |
