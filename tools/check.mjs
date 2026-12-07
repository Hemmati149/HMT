// Static release gate for the HMT12856 Cloudflare Pages bundle.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [], warnings = [];
const ok = (m) => console.log(`PASS ${m}`);
const fail = (m) => errors.push(m);
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = path.join(dir, d.name);
  return d.isDirectory() ? walk(p) : [p];
});
const files = walk(root).filter((p) => !p.includes(`${path.sep}node_modules${path.sep}`));
const rel = (p) => path.relative(root, p).replaceAll(path.sep, '/');

for (const required of ['index.html','dashboard.html','radar.html','wrangler.toml','_routes.json','_redirects','functions/_middleware.js','migrations/0001_init.sql','tools/deploy-cloudflare.mjs']) {
  if (!fs.existsSync(path.join(root, required))) fail(`فایل ضروری موجود نیست: ${required}`);
}
if (!errors.length) ok('فایل‌های اصلی بسته حاضرند');

for (const p of files.filter((p) => /\.(json|webmanifest)$/i.test(p) || path.basename(p) === '_routes.json')) {
  try { JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { fail(`JSON نامعتبر در ${rel(p)}: ${e.message}`); }
}
if (!errors.length) ok('ساختار JSON و manifest معتبر است');

const routes = JSON.parse(fs.readFileSync(path.join(root, '_routes.json'), 'utf8'));
if (routes.version !== 1 || !Array.isArray(routes.include) || !routes.include.includes('/*')) fail('_routes.json باید نسخه ۱ و include /* داشته باشد');
if (!errors.length) ok('_routes.json معتبر است');

// Parse external JS files and executable inline scripts; ignore JSON-LD/data blocks.
for (const p of files.filter((p) => p.endsWith('.js') && !p.includes(`${path.sep}node_modules${path.sep}`))) {
  const r = spawnSync(process.execPath, ['--check', p], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) fail(`خطای نحوی JavaScript در ${rel(p)}: ${(r.stderr || r.stdout || 'syntax error').trim().split(/\r?\n/).slice(-2).join(' ')}`);
}
for (const p of files.filter((p) => p.endsWith('.html'))) {
  const html = fs.readFileSync(p, 'utf8');
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let m, n = 0;
  while ((m = re.exec(html))) {
    const attrs = m[1] || '', body = m[2] || '';
    if (/\bsrc\s*=/.test(attrs) || /\btype\s*=\s*["'](?:application\/(?:ld\+json|json)|text\/template)["']/i.test(attrs)) continue;
    if (!body.trim()) continue;
    try { new vm.Script(body, { filename: `${rel(p)}#inline-${++n}` }); }
    catch (e) { fail(`خطای نحوی اسکریپت داخلی در ${rel(p)}: ${e.message}`); }
  }
}
if (!errors.some((e) => e.includes('JavaScript') || e.includes('اسکریپت داخلی'))) ok('فایل‌ها و اسکریپت‌های JavaScript از نظر نحوی معتبرند');

// Check local href/src attributes outside scripts/styles, with Pages extensionless resolution.
for (const p of files.filter((p) => p.endsWith('.html'))) {
  let html = fs.readFileSync(p, 'utf8').replace(/<script\b[\s\S]*?<\/script\s*>/gi, '').replace(/<style\b[\s\S]*?<\/style\s*>/gi, '');
  const re = /\b(?:href|src)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    const value = m[1].trim();
    if (!value || /^(?:#|data:|javascript:|mailto:|tel:|blob:|https?:|\/\/)/i.test(value)) continue;
    const absolute = value.startsWith('/');
    const pathname = absolute ? new URL(value, 'https://hmt12856.pages.dev/').pathname : value.split(/[?#]/, 1)[0];
    if (pathname === '/' || pathname.startsWith('/api/')) continue;
    const target = absolute ? path.resolve(root, `.${decodeURIComponent(pathname)}`) : path.resolve(path.dirname(p), decodeURIComponent(pathname));
    const candidates = [target];
    if (!path.extname(target)) candidates.push(`${target}.html`, path.join(target, 'index.html'));
    const exists = candidates.some((x) => x.startsWith(root + path.sep) && fs.existsSync(x));
    const redirectRule = fs.readFileSync(path.join(root, '_redirects'), 'utf8').split(/\r?\n/).some((line) => {
      const a = line.trim().split(/\s+/)[0];
      return a && !a.startsWith('#') && (a === pathname || (a.endsWith('*') && pathname.startsWith(a.slice(0, -1))));
    });
    if (!exists && !redirectRule) fail(`مسیر محلی ناموجود: ${rel(p)} → ${value}`);
  }
}
if (!errors.some((e) => e.startsWith('مسیر محلی ناموجود'))) ok('ارجاع‌های محلی HTML به فایل یا redirect معتبرند');

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
for (const icon of manifest.icons || []) if (!fs.existsSync(path.join(root, icon.src))) fail(`آیکون manifest وجود ندارد: ${icon.src}`);
if (!errors.some((e) => e.includes('آیکون manifest'))) ok('آیکون‌های PWA موجودند');

const wrangler = fs.readFileSync(path.join(root, 'wrangler.toml'), 'utf8');
if (!/^name\s*=\s*"hmt12856"/m.test(wrangler)) fail('نام پروژه Wrangler باید hmt12856 باشد');
if (/REPLACE_WITH|<DATABASE_ID>|<NAMESPACE_ID>/.test(wrangler)) fail('شناسهٔ جایگزین/ساختگی در wrangler.toml وجود دارد');
if (!/pages_build_output_dir\s*=\s*"\."/.test(wrangler)) fail('مسیر خروجی Pages باید ریشهٔ پروژه باشد');
if (!wrangler.includes('HMT_PUBLIC_MODE = "1"') || !wrangler.includes('HMT_GATE = "1"')) fail('حالت عمومی و دروازهٔ سکان باید فعال باشند');
if (!errors.some((e) => e.includes('Wrangler') || e.includes('پروژه Wrangler') || e.includes('شناسهٔ جایگزین') || e.includes('مسیر خروجی Pages') || e.includes('حالت عمومی'))) ok('پیکربندی Wrangler برای پروژهٔ مقصد آماده است');
if (!/\[\[d1_databases\]\][\s\S]*?binding\s*=\s*"DB"[\s\S]*?database_id\s*=\s*"[0-9a-f-]{20,}"/i.test(wrangler)) warnings.push('D1 هنوز به پیکربندی محلی متصل نشده؛ اجرای deploy-cloudflare.mjs باید آن را بسازد/متصل کند.');
if (!/pedram\.netlify\.app|hmt12856\.netlify\.app/.test(fs.readFileSync(path.join(root, 'radar.html'), 'utf8'))) ok('نشانی canonical قدیمی Netlify در رادار باقی نمانده است');

if (warnings.length) for (const w of warnings) console.warn(`WARN ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`FAIL ${e}`);
  console.error(`\n${errors.length} خطا؛ بررسی متوقف شد.`);
  process.exit(1);
}
console.log('\nبررسی ایستای بسته با موفقیت پایان یافت. این بررسی جایگزین استقرار واقعی و آزمون زندهٔ Cloudflare نیست.');
