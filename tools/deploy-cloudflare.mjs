// One-command provisioning + deployment for hmt12856.pages.dev.
import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import readline from 'node:readline';
import { hashPassword } from '../functions/_lib.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const project = 'hmt12856', database = 'hmt-db';
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const baseConfig = `name = "${project}"\ncompatibility_date = "2026-12-03"\npages_build_output_dir = "."\n\n[vars]\nHMT_PUBLIC_MODE = "1"\nHMT_GATE = "1"\nHMT_GATE_DIFFICULTY = "15"\n`;

function run(args, { capture = false, input } = {}) {
  console.log(`\n> npx wrangler ${args.join(' ')}`);
  const r = spawnSync(npx, ['--yes', 'wrangler@latest', ...args], {
    cwd: root, encoding: 'utf8', input,
    stdio: capture || input !== undefined ? ['pipe', 'pipe', 'pipe'] : 'inherit',
    maxBuffer: 20 * 1024 * 1024
  });
  if (capture) return { status: r.status ?? 1, stdout: r.stdout || '', stderr: r.stderr || '' };
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (r.status !== 0) throw new Error(`فرمان Wrangler ناموفق بود: ${args.join(' ')}`);
  return { status: 0, stdout: r.stdout || '', stderr: r.stderr || '' };
}
function runNode(args) {
  console.log(`\n> node ${args.join(' ')}`);
  const r = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`بررسی محلی ناموفق بود: node ${args.join(' ')}`);
}
function jsonFrom(text) {
  const first = text.indexOf('{'), last = text.lastIndexOf('}');
  const a = text.indexOf('['), b = text.lastIndexOf(']');
  for (const [i, j] of [[first, last], [a, b]]) if (i >= 0 && j > i) { try { return JSON.parse(text.slice(i, j + 1)); } catch {} }
  return null;
}
function records(obj) {
  const out = [];
  const visit = (x) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) return x.forEach(visit);
    out.push(x); Object.values(x).forEach(visit);
  };
  visit(obj); return out;
}
function ask(label, { hidden = false, defaultValue = '' } = {}) {
  if (!process.stdin.isTTY) return Promise.resolve(defaultValue);
  if (!hidden || typeof process.stdin.setRawMode !== 'function') {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise((resolve) => rl.question(`${label}${defaultValue ? ` [${defaultValue}]` : ''}: `, (v) => { rl.close(); resolve(v || defaultValue); }));
  }
  return new Promise((resolve) => {
    process.stdout.write(`${label}: `); let value = '';
    const finish = () => { process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.removeListener('data', onData); process.stdout.write('\n'); resolve(value); };
    const onData = (buf) => {
      for (const ch of buf.toString('utf8')) {
        if (ch === '\u0003') { process.stdout.write('\nلغو شد.\n'); process.exit(130); }
        if (ch === '\r' || ch === '\n') return finish();
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else if (ch >= ' ') value += ch;
      }
    };
    process.stdin.setRawMode(true); process.stdin.resume(); process.stdin.on('data', onData);
  });
}
function putSecret(key, value) {
  run(['pages', 'secret', 'put', key, '--project-name', project], { input: `${value}\n` });
}

try {
  console.log('HMT12856 — آماده‌سازی و استقرار Cloudflare Pages');
  // Preserve real bindings if this helper is rerun; discard only known placeholders.
  const configPath = path.join(root, 'wrangler.toml');
  const oldConfig = await readFile(configPath, 'utf8').catch(() => '');
  const oldDb = oldConfig.match(/database_id\s*=\s*"([0-9a-f-]{20,})"/i)?.[1] || '';
  const oldKv = oldConfig.match(/\[\[kv_namespaces\]\][\s\S]*?id\s*=\s*"([0-9a-f-]{20,})"/i)?.[1] || '';
  await writeFile(configPath, baseConfig, 'utf8');

  let who = run(['whoami'], { capture: true });
  if (who.status !== 0) {
    console.log('ابتدا ورود به Cloudflare لازم است.');
    run(['login']);
    who = run(['whoami'], { capture: true });
    if (who.status !== 0) throw new Error('ورود Cloudflare تأیید نشد.');
  }

  const projectList = run(['pages', 'project', 'list', '--json'], { capture: true });
  const projectRecords = records(jsonFrom(projectList.stdout));
  if (!projectRecords.some((x) => x.name === project)) {
    run(['pages', 'project', 'create', project, '--production-branch', 'main']);
  } else console.log(`پروژهٔ Pages از قبل وجود دارد: ${project}`);

  let databaseId = oldDb;
  if (!databaseId) {
    let dbList = run(['d1', 'list', '--json'], { capture: true });
    let dbRecords = records(jsonFrom(dbList.stdout));
    let db = dbRecords.find((x) => x.name === database && (x.uuid || x.database_id || x.id));
    if (!db) {
      run(['d1', 'create', database]);
      dbList = run(['d1', 'list', '--json'], { capture: true });
      dbRecords = records(jsonFrom(dbList.stdout));
      db = dbRecords.find((x) => x.name === database && (x.uuid || x.database_id || x.id));
    }
    databaseId = db && (db.uuid || db.database_id || db.id);
  }
  if (!databaseId || !/^[0-9a-f-]{20,}$/i.test(databaseId)) throw new Error('شناسهٔ D1 از پاسخ Cloudflare دریافت نشد؛ در داشبورد شناسهٔ پایگاه hmt-db را بررسی کنید.');

  let kvId = oldKv;
  if (!kvId) {
    // Reuse the existing namespace on every deployment; never create a new KV namespace per push.
    const kvList = run(['kv', 'namespace', 'list'], { capture: true });
    const kvRecords = records(jsonFrom(kvList.stdout));
    const existingKv = kvRecords.find((x) =>
      (x.title === 'HMT12856_PUBLIC_DATA' || x.name === 'HMT12856_PUBLIC_DATA') && (x.id || x.namespace_id)
    );
    kvId = existingKv && (existingKv.id || existingKv.namespace_id) || '';
    if (!kvId) {
      const kvCreate = run(['kv', 'namespace', 'create', 'HMT12856_PUBLIC_DATA'], { capture: true });
      const combined = `${kvCreate.stdout}\n${kvCreate.stderr}`;
      kvId = combined.match(/(?:id\s*=\s*[\"']?|[\"']id[\"']\s*:\s*[\"'])([0-9a-f-]{20,})/i)?.[1] || '';
      if (!kvId) {
        const afterList = run(['kv', 'namespace', 'list'], { capture: true });
        const afterRecords = records(jsonFrom(afterList.stdout));
        const createdKv = afterRecords.find((x) =>
          (x.title === 'HMT12856_PUBLIC_DATA' || x.name === 'HMT12856_PUBLIC_DATA') && (x.id || x.namespace_id)
        );
        kvId = createdKv && (createdKv.id || createdKv.namespace_id) || '';
      }
    }
  }
  if (!kvId || !/^[0-9a-f-]{20,}$/i.test(kvId)) throw new Error('شناسهٔ KV دریافت نشد؛ namespace را در Cloudflare بسازید و ID را در wrangler.toml در بخش kv_namespaces ثبت کنید.');

  const config = baseConfig + `\n[[d1_databases]]\nbinding = "DB"\ndatabase_name = "${database}"\ndatabase_id = "${databaseId}"\n\n[[kv_namespaces]]\nbinding = "HMT_KV"\nid = "${kvId}"\n`;
  await writeFile(configPath, config, 'utf8');
  console.log('شناسه‌های واقعی D1 و KV در wrangler.toml ثبت شدند.');

  run(['d1', 'migrations', 'apply', database, '--remote']);

  const ownerUser = process.env.HMT_OWNER_USER || await ask('نام کاربری مالک را تعیین کنید (خالی = فعلاً بدون پنل مالک)');
  if (ownerUser.trim()) {
    const ownerPass = process.env.HMT_OWNER_PASSWORD || await ask('گذرواژهٔ قوی مالک را وارد کنید', { hidden: true });
    if (ownerPass.length < 14) throw new Error('گذرواژه باید دست‌کم ۱۴ نویسه باشد.');
    const passHash = await hashPassword(ownerPass);
    const mfaKey = randomBytes(32).toString('base64');
    putSecret('HMT_OWNER_USER', ownerUser.trim().toLowerCase());
    putSecret('HMT_OWNER_PASS_HASH', passHash);
    // Preserve the existing MFA encryption key across redeployments; rotating it can invalidate enrolled MFA.
    const secretList = run(['pages', 'secret', 'list', '--project-name', project], { capture: true });
    const secretRows = records(jsonFrom(secretList.stdout));
    const hasMfaKey = secretRows.some((x) => x.name === 'HMT_MFA_KEY' || x.key === 'HMT_MFA_KEY');
    if (!hasMfaKey) putSecret('HMT_MFA_KEY', mfaKey);
    else console.log('کلید MFA موجود حفظ شد و در انتشار مجدد چرخانده نمی‌شود.');
    console.log('Secrets مالک ثبت/به‌روزرسانی شدند؛ پس از اولین ورود، MFA را از پنل مالک فعال کنید.');
  } else {
    console.log('ورودی تعاملی در دسترس نبود یا نام کاربری خالی ماند؛ پنل تنظیمات تا ثبت Secrets مالک قفل می‌ماند.');
  }

  // Final test and static gates before upload.
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const test = spawnSync(npmCmd, ['run', 'test:all'], { cwd: root, stdio: 'inherit' });
  if (test.status !== 0) throw new Error('آزمون‌های نهایی پروژه ناموفق بودند.');
  run(['pages', 'deploy', '.', '--project-name', project, '--branch', 'main', '--commit-message', 'HMT12856 Cloudflare production release']);
  console.log(`\nاستقرار ارسال شد. نشانی مقصد: https://${project}.pages.dev/`);
  console.log('پس از انتشار، /api/status و /api/ticker و مسیرهای /، /dashboard و /radar را در مرورگر بررسی کنید.');
} catch (e) {
  console.error(`\nاستقرار کامل نشد: ${e.message}`);
  console.error('هیچ‌گاه ZIP را با Drag & Drop داشبورد Pages منتشر نکنید؛ این پروژه به Pages Functions نیاز دارد.');
  process.exit(1);
}
