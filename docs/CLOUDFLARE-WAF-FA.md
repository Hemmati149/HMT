# قوانین پیشنهادی Cloudflare (داشبورد Cloudflare، بدون نیاز به کد)
دروازه‌ی سکان ربات‌های ساده را متوقف می‌کند؛ برای مرورگرهای خودکار هدفمند این لایه‌ها را فعال کنید:
1. **Bot Fight Mode** (Security ← Bots) روشن.
2. **Rate limiting**: مسیر `/api/gate/*` → حداکثر ۲۰ درخواست در ۱۰ دقیقه برای هر IP، اقدام Block ۱۰ دقیقه.
3. **Rate limiting**: مسیر `/api/*` و `/data/*` → حداکثر ۱۲۰ درخواست در دقیقه برای هر IP، اقدام Managed Challenge.
4. **WAF custom rule**: `http.request.uri.path contains "/api/owner/"` و `not ip.src in {آی‌پی‌های شما}` ← Managed Challenge (اختیاری).
5. **Security Level**: Medium؛ **Browser Integrity Check** روشن.
6. گزارش حملات: Security ← Events؛ اگر عبور ربات دیدید، `HMT_GATE_DIFFICULTY` را به ۱۷ برسانید (هزینه‌ی کار بیشتر).
