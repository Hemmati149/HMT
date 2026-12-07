// سرور توسعه محلی: توابع Pages روی SQLite درون‌حافظه + فایل‌های استاتیک. فقط برای آزمون محلی.
import http from "node:http"; import { readFile } from "node:fs/promises"; import { existsSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { makeDB } from "../tests/d1-sqlite.mjs"; import { hashPassword } from "../functions/_lib.js";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), DB = makeDB();
await DB.prepare("INSERT INTO users (username,role,pass_hash,created_at) VALUES (?,?,?,?)").bind("boss", "owner", await hashPassword(process.env.DEV_OWNER_PASS || "dev-owner-pass"), new Date().toISOString()).run();
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png" };
http.createServer(async (rq, rs) => {
  const u = new URL(rq.url, "http://localhost:" + PORT);
  if (u.pathname.startsWith("/api/")) {
    const f = path.join(root, "functions", u.pathname.replace(/\/$/, "") + ".js");
    if (!existsSync(f)) { rs.writeHead(404); return rs.end("{}"); }
    const m = await import(pathToFileURL(f)), h = m["onRequest" + rq.method[0] + rq.method.slice(1).toLowerCase()];
    if (!h) { rs.writeHead(405); return rs.end("{}"); }
    const chunks = []; for await (const c of rq) chunks.push(c);
    const r = await h({ request: new Request(u, { method: rq.method, headers: { ...rq.headers, "cf-connecting-ip": "5.5.5.5" }, body: ["GET", "HEAD"].includes(rq.method) ? undefined : Buffer.concat(chunks) }), env: { DB } });
    const hd = {}; r.headers.forEach((v, k) => (hd[k] = v)); rs.writeHead(r.status, hd); return rs.end(Buffer.from(await r.arrayBuffer()));
  }
  let p = path.join(root, decodeURIComponent(u.pathname)); if (p.endsWith("/")) p += "index.html";
  if (!existsSync(p)) { rs.writeHead(404); return rs.end("404"); }
  rs.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" }); rs.end(await readFile(p));
}).listen(Number(process.env.PORT || 8790), () => console.log("dev-server ready"));
const PORT = Number(process.env.PORT || 8790);
