import { json, requireRole, audit } from "../../_lib.js";
import { SCOPES, collect, counts, pack, validPass } from "../../_backup.js";
// پشتیبان‌گیری مستقل از برنامه‌ی فلش: preview (بدون step-up) سپس create با confirm و step-up. فایل رمزگذاری‌شده دانلود می‌شود.
export async function onRequestPost({ request, env }) {
  const { s, err } = await requireRole(request, env, "owner", { mutating: true }); if (err) return err;
  let b; try { b = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  if (!SCOPES.includes(b.scope)) return json({ error: "invalid_scope" }, 400);
  const t = await collect(env, b.scope);
  if (b.action === "preview") return json({ scope: b.scope, counts: counts(t), approxBytes: Math.ceil(JSON.stringify(t).length * 1.4), at: new Date().toISOString(),
    warnings: ["فایل رمزگذاری‌شده است؛ گذرواژه‌ی پشتیبان را جدا و امن نگه دارید (در سرور ذخیره نمی‌شود).", "رمز خام، نشست‌ها، راز MFA و کلیدهای سرور در پشتیبان نیست.", "حساب مالک و عامل‌های MFA در پشتیبان نیست و در بازیابی جایگزین نمی‌شود."] });
  if (b.action !== "create" || b.confirm !== true) return json({ error: "confirm_required" }, 400);
  if (!validPass(b.passphrase)) return json({ error: "weak_passphrase", hint: "حداقل ۱۲ نویسه" }, 400);
  if (env.HMT_RELAX_OWNER_SECURITY !== "1" && !(s.stepup_until && Date.parse(s.stepup_until) > Date.now())) return json({ error: "stepup_required" }, 401);
  const file = await pack(t, b.scope, b.passphrase);
  await audit(env, "backup_create", s.username, request, `scope=${b.scope}`);
  return new Response(JSON.stringify(file), { headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="hmt-backup-${b.scope}-${file.manifest.created_at.slice(0, 10)}.hmtbak"`, "Cache-Control": "no-store" } });
}
