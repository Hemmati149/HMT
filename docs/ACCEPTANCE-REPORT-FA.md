# گزارش پذیرش — v8 (طبق چک‌لیست §۲۳ فرمان v1.1 و الحاقیه‌های v1.2/v1.3)
وضعیت‌ها: PASS = اجرا و آزمون شده (محیط محلی/شبیه‌ساز) · NOT TESTED · BLOCKED (نیازمند دسترسی/منبع/مجوز) · **استقرار زنده انجام نشد.**
آزمون‌ها: `npm test` (SQLite واقعی با migrationها + WebCrypto) و آزمون مرورگر Chromium موبایل ۳۹۰×۷۸۰ با APIهای ساختگی.

| # | مورد | وضعیت | شاهد |
|---|---|---|---|
| ۱ | سکان → داشبورد/میز VIP، مهلت ۳٫۵ ثانیه | PASS | مرورگر: چرخش زودهنگام در ۰٫۸ ثانیه وارد شد؛ enter.html |
| ۲ | چهار تیکر مستقل بورس/رمزارز/فلزات/اخبار در داشبورد، نه در رادار | PASS (UI/API) · دادهٔ سه گروه BLOCKED | dashboard.html و api/ticker؛ بدون provider «منبع متصل نیست» |
| ۳ | ساعت تهران + استانبول، شعر وسط نوار، قابل ویرایش از CMS | PASS | آزمون مرورگر + daily.test |
| ۴ | ویجت/داک fixed پایین موبایل با safe-area | PASS | مرورگر ۳۹۰px؛ js/hmt-dock.js |
| ۵ | شماره ۱۲ فقط مالک | PASS | owner-panel + api/owner/audit |
| ۶ | شماره ۱۳ آیه‌ی روز مستقل با cache تاریخ‌دار | PASS (ساختار) | daily.html؛ متن‌ها reviewed=false تا بازبینی مالک |
| ۷ | شماره ۱۴ و ۱۵ | **BLOCKED** | جست‌وجوی هر چهار بسته (bipod-site، handoff، v22، بسته‌ی سایت) → ۰ شاهد؛ حدس زده نشد |
| ۸ | هشت دروازه، منو، deep-link | PARTIAL | لینک‌ها بدون مرده؛ آزمون back/forward کامل انجام نشد (NOT TESTED) |
| ۹ | ۱۵ قلم: tala.ir اولویت اول + منبع دوم | **BLOCKED** | فهرست ۱۵ قلم از فایل مالک؛ مجوز/پوشش تأیید نشده؛ rates-15.json استاتیک است |
| ۱۰ | چندمنبعی همه بازارها | BLOCKED/PARTIAL | فقط CoinGecko (کد + worker + آزمون)؛ TSETMC آزمون زنده نشد |
| ۱۱ | ۱۵۰۰ نماد واقعی | **BLOCKED** | ۲۹۳ نماد پایه؛ فهرست رسمی لازم؛ ردیف ساختگی حذف شد |
| ۱۲ | محاسبه‌گر pedram و همه فرمول‌ها | NOT TESTED | gates/calc.html موجود؛ تطبیق با pedram.netlify.app انجام نشد |
| ۱۳ | نقش‌ها و RBAC، IDOR مستقیم | PASS (مهمان…مالک) | membership/services/security tests؛ مهمان ناخدا/Plus/ProPlus: ساختار نقش هست، قابلیت‌های ویژه تعریف نشده |
| ۱۴ | CRUD مالک، CMS، audit، rollback بدون deploy | PASS | daily/requests/services tests |
| ۱۵ | Turnstile Siteverify سرور، MFA مالک اجباری، CSRF، Origin، rate-limit | PASS | mfa/security tests |
| ۱۶ | step-up، نشست‌ها (فهرست/لغو) | PASS | security.test |
| ۱۷ | پشتیبان رمزگذاری‌شده A/B/C، restore با snapshot/rollback، تشخیص دستکاری | PASS | security.test (۱۲ گروه) |
| ۱۸ | PWA/SW بدون cache خصوصی، offline | NOT TESTED | sw.js فقط syntax؛ قاعده: /api و صفحات خصوصی بدون cache |
| ۱۹ | CSP/هدرها | NOT TESTED روی Cloudflare | _headers؛ CSP سراسری محدود، CSP سخت روی صفحات خصوصی ('unsafe-inline' به‌دلیل اسکریپت‌های inline) |
| ۲۰ | WCAG 2.2 AA، Core Web Vitals | NOT TESTED | ممیزی ابزاری انجام نشد |
| ۲۰b | میز VIP (ابزارها، یادداشت‌ها، ساختار) سمت سرور | PASS | vipdesk/calcs tests + مرورگر؛ بخش‌های زنده BLOCKED با اعلام منبع |
| ۲۱ | Cloudflare bindings/migration/smoke | NOT TESTED | **استقرار زنده انجام نشد** |
| ۲۲ | ZIP: بدون secret/رمز/پرتفوی خصوصی | PASS | اسکن secret روی ZIP |

## BLOCKED / نیازمند تصمیم یا دسترسی مالک
Pro Plus Tunnel (مشخصات سرویس) · ورود با فلش اختصاصی (قرارداد برنامه‌ی فلش؛ ورود دستی امن فعال است) · فهرست رسمی ۱۵۰۰ نماد و ۱۵ قلم · مجوز و کلید providerها · R2/URL امضاشده (ساخته نشد) · سیستم روانی ۵ ایستگاه/۲۰ ابزار (ساخته نشد) · سرویس‌های دعوت از CSV/XLSX (فایل داده نشد؛ API و جدول آماده) · ویجت بومی اندروید (پروژه‌ی جدا) · WAF/Bot Fight Mode (تنظیم داشبورد Cloudflare).
## توضیح فنی صادقانه
گذرواژه‌ها با PBKDF2-SHA256 (۱۰۰هزار تکرار، سقف WebCrypto در Workers) و salt یکتا؛ Argon2id بومی در Workers نیست. پشتیبان با PBKDF2→AES-256-GCM و manifest به‌عنوان AAD؛ کلید = گذرواژه‌ی پشتیبان که در سرور/فایل ذخیره نمی‌شود. `portfolio-structure.json` خلاصه‌ی عمومی (بدون ارزش/تعداد) است که خودتان public گذاشته‌اید؛ اگر نمی‌خواهید، حذفش کنید.
