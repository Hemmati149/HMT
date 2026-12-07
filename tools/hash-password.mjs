// استفاده: node tools/hash-password.mjs  (رمز از stdin یا آرگومان؛ فقط هش چاپ می‌شود)
import { hashPassword } from "../functions/_lib.js";
const pw = process.argv[2] || (await new Promise((r) => { let d = ""; process.stdin.on("data", (c) => (d += c)); process.stdin.on("end", () => r(d.trim())); }));
console.log(await hashPassword(pw));
