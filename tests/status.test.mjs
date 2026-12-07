import assert from 'node:assert/strict';
import { onRequestGet } from '../functions/api/status.js';

let r = await onRequestGet({ env: {} });
let j = await r.json();
assert.equal(r.status, 200);
assert.equal(j.status, 'backend_not_ready');
assert.equal(j.bindings.d1, 'UNBOUND');
assert.equal(j.ownerAuthentication, 'OWNER_SECRETS_MISSING');

const DB = { prepare: (sql) => ({ bind: () => ({ first: async () => ({ totp_secret: 'sealed' }) }), first: async () => ({ ok: 1 }) }) };
r = await onRequestGet({ env: { DB, HMT_KV: {}, HMT_OWNER_USER: 'owner', HMT_OWNER_PASS_HASH: 'pbkdf2$...', HMT_MFA_KEY: 'secret' } });
j = await r.json();
assert.equal(j.status, 'backend_ready');
assert.equal(j.bindings.d1, 'READY');
assert.equal(j.bindings.kv, 'BOUND');
assert.equal(j.ownerAuthentication, 'READY_MFA_ENABLED');

r = await onRequestGet({ env: { DB: { prepare: () => ({ first: async () => { throw new Error('D1 down'); } }) } } });
j = await r.json();
assert.equal(j.bindings.d1, 'ERROR');
console.log('PASS status: تشخیص واقعی D1/KV و Secrets بدون ادعای اتصال قیمت زنده');
