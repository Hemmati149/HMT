// آداپتور D1 روی SQLite واقعی (node:sqlite) تا migrations و SQLها واقعاً اجرا شوند.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
export function makeDB() {
  const db = new DatabaseSync(":memory:");
  for (const f of ["0001_init.sql", "0002_invites.sql", "0003_vip_requests.sql", "0004_daily.sql", "0005_mfa.sql", "0006_security.sql", "0007_vipnotes.sql", "0008_gate.sql", "0009_articles.sql"]) db.exec(readFileSync(new URL("../migrations/" + f, import.meta.url), "utf8"));
  return { raw: db, batch: async (stmts) => { db.exec("BEGIN"); try { const out = []; for (const x of stmts) out.push(await x.run()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } }, prepare(sql) { const st = db.prepare(sql); const mk = (a) => ({
    first: async () => st.get(...a) ?? null,
    all: async () => ({ results: st.all(...a) }),
    run: async () => { const r = st.run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } });
    return { ...mk([]), bind: (...a) => mk(a) }; } };
}
