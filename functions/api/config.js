import { json } from "../_lib.js";
// فقط مقادیر عمومی و غیرمحرمانه (کلید سایت Turnstile)
export async function onRequestGet({ env }) { return json({ turnstileSiteKey: env.TURNSTILE_SITEKEY || null }, 200, { "Cache-Control": "public, max-age=300" }); }
