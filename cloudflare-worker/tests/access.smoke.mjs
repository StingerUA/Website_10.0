// Access system: rules, orders, administrator's actions. Run: node cloudflare-worker/tests/access.smoke.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleAccessRequest, modelAccess, canOpen, accessState } from '../access-backend.js';
import { CATALOG } from '../access-catalog.js';

const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, google_id TEXT, email TEXT, name TEXT, avatar TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, password_hash TEXT);
CREATE TABLE roles (id INTEGER PRIMARY KEY, code TEXT); CREATE TABLE user_roles (user_id INTEGER, role_id INTEGER, granted_by INTEGER, granted_at INTEGER, revoked_at INTEGER);
CREATE TABLE products (id INTEGER PRIMARY KEY, slug TEXT, type TEXT, price REAL); CREATE TABLE purchases (id INTEGER PRIMARY KEY, user_id INTEGER, product_id INTEGER);
CREATE TABLE local_usernames (user_id PRIMARY KEY, username TEXT, created_at INTEGER, updated_at INTEGER);
CREATE TABLE albamen_book_access (user_id INTEGER PRIMARY KEY, granted_at INTEGER, grant_source TEXT);
CREATE TABLE audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, event_type TEXT NOT NULL, actor_user_id INTEGER, target_type TEXT NOT NULL, target_id TEXT NOT NULL, payload_json TEXT NOT NULL DEFAULT '{}', created_at INTEGER NOT NULL, request_id TEXT);
INSERT INTO users (name, email) VALUES ('Admin','admin@example.com'),('Ayşe','ayse@example.com'),('Can',''),('Revoked','r@example.com');
INSERT INTO roles VALUES (1,'employee'),(3,'admin'),(4,'superadmin');
INSERT INTO user_roles VALUES (1,4,NULL,0,NULL),(2,1,NULL,0,NULL),(4,3,NULL,0,5);
INSERT INTO local_usernames VALUES (3,'uzay_can',0,0);
INSERT INTO albamen_book_access VALUES (2,100,'initial');
INSERT INTO products VALUES (1,'atlas-mars','single',50); INSERT INTO purchases VALUES (1,3,1);`);
const migration = readFileSync(new URL('../migrations/0011_access_control.sql', import.meta.url), 'utf8');
db.exec(migration); db.exec(migration);        // twice: it must be safe to re-run

const wrap = (sql, args = []) => ({
  sql, args, bind: (...a) => wrap(sql, a),
  first: async () => db.prepare(sql).get(...args) ?? null,
  all: async () => ({ results: db.prepare(sql).all(...args) }),
  run: async () => db.prepare(sql).run(...args)
});
const env = {
  FRONT_ORIGIN: 'https://albaspace.com.tr', ALLOWED_ORIGINS: 'https://albaspace.com.tr,https://www.albaspace.com.tr',
  DB: { prepare: wrap, batch: async list => { db.exec('BEGIN'); try { for (const s of list) db.prepare(s.sql).run(...s.args); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } },
  BOOKS: { list: async ({ prefix }) => ({ objects: prefix.includes('robot') && env.apk ? [{ key: prefix + 'app v1.apk', size: 3, uploaded: 1 }] : [] }), get: async () => ({ body: 'APK', size: 3 }) }
};
const json = (body, status) => ({ status, body });
const person = id => id && db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(id);
async function call(userId, method, path, body, origin = 'https://albaspace.com.tr') {
  const request = new Request('https://api.albaspace.com.tr' + path, { method, headers: { ...(origin ? { Origin: origin } : {}), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  try { return await handleAccessRequest(request, env, { getUser: async () => person(userId) || null, json, cors: {} }); }
  catch (e) { if (!e.status) throw e; return { status: e.status, body: { error: e.code } }; }
}
const allowed = async (id, code) => (await call(id, 'GET', '/api/access/me')).body.items[code].allowed;

// starting rules
assert.equal(await allowed(0, 'atlas-sputnik'), true);
assert.equal(await allowed(0, 'atlas-saturn'), false);
assert.equal(await allowed(2, 'atlas-saturn'), false);
assert.equal(await allowed(0, 'game-moon'), false);
assert.equal(await allowed(2, 'game-moon'), true);
assert.equal(await allowed(2, 'app-robot-dog'), false);
assert.equal(await allowed(1, 'app-robot-dog'), true, 'administrator opens everything');
assert.equal(await allowed(4, 'app-robot-dog'), false, 'a removed administrator does not');
// carried over from the older tables
for (const l of ['tr', 'en', 'ru']) { assert.equal(await canOpen(env, person(2), 'book-' + l), true); assert.equal(await canOpen(env, person(3), 'book-' + l), false); }
assert.equal(await allowed(3, 'atlas-mars'), true);
// model page answer
assert.deepEqual(await modelAccess(env, person(3), 'atlas-MARS'), { access: 'premium', mode: 'grant', authenticated: true, model: '/assets/models/mars.glb' });
assert.deepEqual(await modelAccess(env, null, 'atlas-saturn'), { access: 'none', mode: 'grant', authenticated: false });
assert.equal(await modelAccess(env, null, 'game-moon'), null); assert.equal(await modelAccess(env, null, 'nothing'), null);
// admin section is closed for everybody else
for (const id of [0, 2, 3, 4]) for (const p of ['overview', 'users?q=', 'user?id=2', 'requests', 'log']) assert.ok([401, 403].includes((await call(id, 'GET', '/api/admin/access/' + p)).status));
assert.equal((await call(2, 'POST', '/api/admin/access/grant', { userId: 2, items: ['atlas-saturn'] })).status, 403);
assert.equal((await call(1, 'POST', '/api/admin/access/grant', { userId: 2, items: ['atlas-saturn'] }, 'https://evil.example')).status, 403);
assert.equal((await call(1, 'POST', '/api/admin/access/grant', { userId: 2, items: ['atlas-saturn'] }, null)).status, 403);
// give and take back
assert.equal((await call(1, 'POST', '/api/admin/access/grant', { userId: 2, items: ['atlas-saturn', 'app-robot-dog', 'nope'], source: 'gift', note: 'Doğum günü' })).status, 200);
assert.equal(await allowed(2, 'atlas-saturn'), true); assert.equal(await allowed(2, 'app-robot-dog'), true); assert.equal(await allowed(3, 'atlas-saturn'), false);
assert.equal((await call(2, 'GET', '/api/access/me')).body.granted.length, 5);
await call(1, 'POST', '/api/admin/access/revoke', { userId: 2, items: ['atlas-saturn', 'book-en'] });
assert.equal(await allowed(2, 'atlas-saturn'), false); assert.equal(await allowed(2, 'book-en'), false); assert.equal(await allowed(2, 'book-tr'), true);
assert.equal((await call(1, 'POST', '/api/admin/access/grant', { userId: 99, items: ['atlas-saturn'] })).status, 404);
assert.equal((await call(1, 'POST', '/api/admin/access/grant', { userId: 2, items: ['x'] })).status, 400);
// give everything at once
const all = CATALOG.filter(i => i.kind === 'model').map(i => i.code);
await call(1, 'POST', '/api/admin/access/grant', { userId: 3, items: all, source: 'gift' });
assert.equal((await call(1, 'GET', '/api/admin/access/user?id=3')).body.grants.length, all.length);
// switches
await call(1, 'POST', '/api/admin/access/mode', { item: 'atlas-saturn', mode: 'open' }); assert.equal(await allowed(0, 'atlas-saturn'), true);
await call(1, 'POST', '/api/admin/access/mode', { item: 'atlas-saturn', mode: 'grant' }); assert.equal(await allowed(0, 'atlas-saturn'), false);
await call(1, 'POST', '/api/admin/access/mode', { item: 'game-moon', mode: 'grant' }); assert.equal(await allowed(2, 'game-moon'), false);
assert.equal((await call(1, 'POST', '/api/admin/access/mode', { item: 'game-moon', mode: 'x' })).status, 400);
// orders from the cart
assert.equal((await call(0, 'POST', '/api/access/requests', { items: [{ code: 'atlas-venus' }] })).status, 401);
assert.equal((await call(2, 'POST', '/api/access/requests', { items: [{ code: 'tshirt' }] })).status, 400);
const order = await call(2, 'POST', '/api/access/requests', { items: [{ code: 'atlas-venus' }, { code: 'atlas-venus' }, { code: 'book-en' }, { code: 'tshirt' }], total: 250 });
assert.equal(order.status, 201);
assert.equal((await call(2, 'POST', '/api/access/requests', { items: [{ code: 'atlas-venus' }, { code: 'book-en' }], total: 250 })).body.id, order.body.id, 'the same order is not doubled');
assert.equal((await call(1, 'GET', '/api/admin/access/overview')).body.newRequests, 1);
assert.deepEqual((await call(1, 'GET', '/api/admin/access/requests')).body.requests[0].items, ['atlas-venus', 'book-en']);
assert.equal((await call(1, 'POST', '/api/admin/access/request', { id: order.body.id, action: 'approve' })).status, 200);
assert.equal(await allowed(2, 'atlas-venus'), true); assert.equal(await allowed(2, 'book-en'), true);
assert.equal((await call(1, 'POST', '/api/admin/access/request', { id: order.body.id, action: 'approve' })).status, 409);
const second = await call(3, 'POST', '/api/access/requests', { items: [{ code: 'book-tr' }] });
await call(1, 'POST', '/api/admin/access/request', { id: second.body.id, action: 'decline' }); assert.equal(await allowed(3, 'book-tr'), false);
assert.equal((await call(1, 'GET', '/api/admin/access/requests?status=done')).body.requests.length, 2);
// search
assert.deepEqual((await call(1, 'GET', '/api/admin/access/users?q=uzay_')).body.users.map(u => u.id), [3]);
assert.deepEqual((await call(1, 'GET', '/api/admin/access/users?q=%25')).body.users.length, 0, 'signs are searched literally');
assert.equal((await call(1, 'GET', '/api/admin/access/users')).body.users.length, 4);
assert.ok((await call(1, 'GET', '/api/admin/access/log')).body.log.length >= 8);
// private file
assert.equal((await call(0, 'GET', '/api/access/file?item=app-robot-dog')).status, 401);
assert.equal((await call(3, 'GET', '/api/access/file?item=app-robot-dog')).status, 403);
assert.equal((await call(2, 'GET', '/api/access/file?item=app-robot-dog')).body.error, 'FILE_NOT_READY');
env.apk = true;
assert.equal((await call(2, 'GET', '/api/access/file?item=app-robot-dog&info=1')).body.name, 'app_v1.apk');
assert.equal(await (await call(2, 'GET', '/api/access/file?item=app-robot-dog')).text(), 'APK');
assert.equal((await accessState(env, null)).admin, false);
// the administrator uploads the app: only the signed buyers' version is accepted
function zip(names) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
  for (const name of names) {
    const n = enc.encode(name), head = new DataView(new ArrayBuffer(30)), row = new DataView(new ArrayBuffer(46));
    head.setUint32(0, 0x04034b50, true); head.setUint16(26, n.length, true); parts.push(head, n);
    row.setUint32(0, 0x02014b50, true); row.setUint16(28, n.length, true); row.setUint32(42, at, true); dir.push(row, n); at += 30 + n.length;
  }
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, names.length, true); end.setUint16(10, names.length, true);
  end.setUint32(12, dir.reduce((sum, d) => sum + d.byteLength, 0), true); end.setUint32(16, at, true);
  return new Blob([...parts, ...dir, end]).arrayBuffer();
}
const stored = []; env.BOOKS.put = async (key, body) => { stored.push(key); return { key, size: body.byteLength, uploaded: new Date(1.76e12) }; };
async function upload(userId, body, item = 'app-robot-dog', origin = 'https://albaspace.com.tr') {
  const request = new Request('https://api.albaspace.com.tr/api/admin/access/file?item=' + item, { method: 'POST', headers: { Origin: origin }, body });
  try { return await handleAccessRequest(request, env, { getUser: async () => person(userId) || null, json, cors: {} }); } catch (e) { if (!e.status) throw e; return { status: e.status, body: { error: e.code } }; }
}
const good = await zip(['AndroidManifest.xml', 'assets/satis.txt', 'assets/satis-imzali.txt']);
assert.equal((await upload(0, good)).status, 401); assert.equal((await upload(2, good)).status, 403);
assert.equal((await upload(1, good, 'app-robot-dog', 'https://evil.example')).body.error, 'BAD_ORIGIN');
assert.equal((await upload(1, good, 'atlas-mars')).status, 404);
assert.equal((await upload(1, 'hello')).body.error, 'NOT_AN_APP'); assert.equal((await upload(1, good.slice(0, 60))).body.error, 'NOT_AN_APP');
assert.equal((await upload(1, await zip(['ALBA.apk']))).body.error, 'UNPACK_FIRST');
assert.equal((await upload(1, await zip(['AndroidManifest.xml', 'assets/index.html']))).body.error, 'PERSONAL_APP');
assert.equal((await upload(1, await zip(['AndroidManifest.xml', 'assets/satis.txt']))).body.error, 'TRIAL_APP');
assert.equal(stored.length, 0);
assert.deepEqual((await upload(1, good)).body.file, { size: good.byteLength, at: 1.76e9 });
assert.deepEqual(stored, ['apps/app-robot-dog/ALBA-Go2-Kontrol.apk']);
assert.equal((await call(1, 'GET', '/api/admin/access/overview')).body.files['app-robot-dog'].size, 3);
assert.equal((await call(1, 'GET', '/api/admin/access/log')).body.log[0].event_type, 'access.file');
console.log('access system: all checks passed');
