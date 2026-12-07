// پشتیبان رمزگذاری‌شده‌ی نسخه‌دار: PBKDF2(گذرواژه‌ی پشتیبان)→AES-256-GCM؛ manifest به‌عنوان AAD احراز اصالت می‌شود.
// کلید = گذرواژه‌ی مالک هنگام پشتیبان‌گیری؛ در سرور/فایل ذخیره نمی‌شود و مستقل از نشست ورود است.
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u) => btoa(String.fromCharCode(...u)), unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const SCOPES = ["A", "B", "C"], FORMAT = "hmt-backup", VERSION = 1, SCHEMA = "0009";
async function key(pass, salt) { const k = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); }
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
export const validPass = (p) => typeof p === "string" && p.length >= 12 && p.length <= 128;
const q = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).all().then((r) => r.results);
// A: امنیتی/کاربران (بدون مالک، بدون MFA/نشست/توکن/رمز خام). B: سایر داده‌های مجاز (محتوا و خدمات)
export async function collect(env, scope) {
  const t = {};
  if (scope === "A" || scope === "C") {
    t.users = await q(env, "SELECT username,role,pass_hash,disabled,tier_expires_at,created_at FROM users WHERE role<>'owner' ORDER BY id");
    t.invite_codes = await q(env, "SELECT code_hash,hint,tier,days,max_uses,uses,expires_at,note,disabled,created_at FROM invite_codes ORDER BY id");
    t.invite_redemptions = await q(env, "SELECT i.code_hash,u.username,r.at FROM invite_redemptions r JOIN invite_codes i ON i.id=r.invite_id JOIN users u ON u.id=r.user_id");
    t.vip_requests = await q(env, "SELECT name,username,contact,note,status,created_at FROM vip_requests ORDER BY id");
    t.audit_events = await q(env, "SELECT ts,type,actor,detail FROM audit_events ORDER BY id DESC LIMIT 2000");
  }
  if (scope === "B" || scope === "C") {
    t.daily_items = await q(env, "SELECT id,kind,data,active,sort,pin_date,version,updated_at,updated_by FROM daily_items ORDER BY id");
    t.daily_history = await q(env, "SELECT item_id,version,data,active,at,by,reason FROM daily_history ORDER BY id");
    t.services = await q(env, "SELECT id,data FROM services");
    t.content = await q(env, "SELECT key,body,updated_at FROM content");
    t.vip_notes = await q(env, "SELECT id,data,active,sort,updated_at,updated_by FROM vip_notes ORDER BY id");
    t.articles = await q(env, "SELECT id,kind,title,tag,body,active,sort,updated_at,updated_by FROM articles ORDER BY id");
  }
  return t;
}
export const counts = (t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.length]));
export async function pack(tables, scope, pass, extra = {}) {
  const created = new Date().toISOString(), plain = JSON.stringify({ app: "HMT12856", scope, tables });
  const manifest = { format: FORMAT, version: VERSION, app: "HMT12856", scope, created_at: created, schema: SCHEMA, counts: counts(tables), kdf: "PBKDF2-SHA256-100000", cipher: "AES-256-GCM", plain_sha256: await sha(plain), ...extra };
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(JSON.stringify(manifest)) }, await key(pass, salt), enc.encode(plain)));
  return { manifest, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}
export async function unpack(file, pass) {
  const m = file && file.manifest;
  if (!m || m.format !== FORMAT || !file.salt || !file.iv || !file.ct) return { error: "invalid_format" };
  if (m.version !== VERSION) return { error: "unsupported_version" };
  if (!SCOPES.includes(m.scope) || m.app !== "HMT12856") return { error: "invalid_manifest" };
  let plain; try { plain = dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(file.iv), additionalData: enc.encode(JSON.stringify(m)) }, await key(pass, unb64(file.salt)), unb64(file.ct))); } catch { return { error: "tampered_or_wrong_passphrase" }; }
  if ((await sha(plain)) !== m.plain_sha256) return { error: "integrity_failed" };
  const d = JSON.parse(plain); if (d.scope !== m.scope || typeof d.tables !== "object") return { error: "invalid_manifest" };
  return { manifest: m, tables: d.tables };
}
const S = (env, sql, ...a) => env.DB.prepare(sql).bind(...a);
// ساخت دستورهای اتمیک بازیابی. mode: merge (فقط افزودن/بدون تغییر موجودها) | replace (جایگزینی کامل دامنه‌ی B، و هم‌گام‌سازی کاربران غیرمالک در A)
export function plan(env, tables, mode) {
  const st = [], skipped = { owners: 0 };
  if (tables.users) {
    for (const u of tables.users) {
      if (u.role === "owner") { skipped.owners++; continue; } // هرگز هویت مالک/MFA از فایل جایگزین نمی‌شود
      st.push(mode === "replace"
        ? S(env, "INSERT INTO users (username,role,pass_hash,disabled,tier_expires_at,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(username) DO UPDATE SET role=excluded.role,pass_hash=excluded.pass_hash,disabled=excluded.disabled,tier_expires_at=excluded.tier_expires_at WHERE users.role<>'owner'", u.username, u.role, u.pass_hash, u.disabled, u.tier_expires_at, u.created_at)
        : S(env, "INSERT OR IGNORE INTO users (username,role,pass_hash,disabled,tier_expires_at,created_at) VALUES (?,?,?,?,?,?)", u.username, u.role, u.pass_hash, u.disabled, u.tier_expires_at, u.created_at));
    }
    if (mode === "replace") { const names = tables.users.filter((u) => u.role !== "owner").map((u) => u.username); const ph = names.map(() => "?").join(",") || "''", gone = `SELECT id FROM users WHERE role<>'owner' AND username NOT IN (${ph})`;
      for (const tb of ["invite_redemptions", "sessions"]) st.push(S(env, `DELETE FROM ${tb} WHERE user_id IN (${gone})`, ...names));
      st.push(S(env, `DELETE FROM users WHERE role<>'owner' AND username NOT IN (${ph})`, ...names)); }
  }
  for (const c of tables.invite_codes || []) st.push(S(env, "INSERT OR IGNORE INTO invite_codes (code_hash,hint,tier,days,max_uses,uses,expires_at,note,disabled,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)", c.code_hash, c.hint, c.tier, c.days, c.max_uses, c.uses, c.expires_at, c.note, c.disabled, c.created_at));
  for (const r of tables.invite_redemptions || []) st.push(S(env, "INSERT OR IGNORE INTO invite_redemptions (invite_id,user_id,at) SELECT i.id,u.id,? FROM invite_codes i, users u WHERE i.code_hash=? AND u.username=?", r.at, r.code_hash, r.username));
  for (const v of tables.vip_requests || []) st.push(S(env, "INSERT INTO vip_requests (name,username,contact,note,status,created_at) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM vip_requests WHERE contact=? AND created_at=?)", v.name, v.username, v.contact, v.note, v.status, v.created_at, v.contact, v.created_at));
  if (tables.daily_items) {
    st.push(S(env, "DELETE FROM daily_history"), S(env, "DELETE FROM daily_items"));
    for (const d of tables.daily_items) st.push(S(env, "INSERT INTO daily_items (id,kind,data,active,sort,pin_date,version,updated_at,updated_by) VALUES (?,?,?,?,?,?,?,?,?)", d.id, d.kind, d.data, d.active, d.sort, d.pin_date, d.version, d.updated_at, d.updated_by));
    for (const h of tables.daily_history || []) st.push(S(env, "INSERT INTO daily_history (item_id,version,data,active,at,by,reason) VALUES (?,?,?,?,?,?,?)", h.item_id, h.version, h.data, h.active, h.at, h.by, h.reason));
  }
  if (tables.services) { st.push(S(env, "DELETE FROM services")); for (const x of tables.services) st.push(S(env, "INSERT INTO services (id,data) VALUES (?,?)", x.id, x.data)); }
  if (tables.articles) { st.push(S(env, "DELETE FROM articles")); for (const x of tables.articles) st.push(S(env, "INSERT INTO articles (id,kind,title,tag,body,active,sort,updated_at,updated_by) VALUES (?,?,?,?,?,?,?,?,?)", x.id, x.kind, x.title, x.tag, x.body, x.active, x.sort, x.updated_at, x.updated_by)); }
  if (tables.vip_notes) { st.push(S(env, "DELETE FROM vip_notes")); for (const x of tables.vip_notes) st.push(S(env, "INSERT INTO vip_notes (id,data,active,sort,updated_at,updated_by) VALUES (?,?,?,?,?,?)", x.id, x.data, x.active, x.sort, x.updated_at, x.updated_by)); }
  if (tables.content) { st.push(S(env, "DELETE FROM content")); for (const x of tables.content) st.push(S(env, "INSERT INTO content (key,body,updated_at) VALUES (?,?,?)", x.key, x.body, x.updated_at)); }
  return { st, skipped };
}
export async function preview(env, tables) {
  const have = new Set((await q(env, "SELECT username FROM users")).map((x) => x.username)), t = tables.users || [];
  return { counts: counts(tables), conflicts: { existing_users: t.filter((u) => have.has(u.username)).length }, owner_rows_ignored: t.filter((u) => u.role === "owner").length };
}
