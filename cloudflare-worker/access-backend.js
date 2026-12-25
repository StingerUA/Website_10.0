/* One access system: paid model pages, games, apps and book versions.
 * Catalogue: access-catalog.js. Decisions: D1 tables access_items, access_grants, access_requests
 * (migrations/0011_access_control.sql). Administrator = role admin/superadmin in user_roles.
 *
 * Site:   GET  /api/access/me                 what this visitor may open
 *         GET  /product-access?slug=atlas-*   the same answer for one model page
 *         POST /api/access/requests           order from the cart {items:[{code,qty}], lang}
 *         GET  /api/access/file?item=app-*    private file of an app (R2 bucket BOOKS, apps/<code>/)
 * Admin:  GET  /api/admin/access/overview | users | user | requests | log
 *         POST /api/admin/access/grant | revoke | mode | request
 *         POST /api/admin/access/file?item=app-*   the app's file itself is the body (see APP_FILES)
 */
import { CATALOG } from './access-catalog.js';

const MODES = new Set(['open', 'login', 'grant']);
const SOURCES = new Set(['sale', 'gift']);
const BY_CODE = new Map(CATALOG.map(item => [item.code, item]));
const BY_LOWER = new Map(CATALOG.map(item => [item.code.toLowerCase(), item]));
const MAX_OPEN_REQUESTS = 20;                 // unanswered orders one account can have
// Files the administrator uploads. The app must carry the marker of the buyers' version (repo StingerUA/dog,
// signed "satis" build): the personal version has the owner's robot key inside and must never get here.
const APP_FILES = {
  'app-robot-dog': { name: 'ALBA-Go2-Kontrol.apk', marker: 'assets/satis-imzali.txt', trial: 'assets/satis.txt' }
};
const MAX_FILE = 60 * 1048576;
const now = () => Math.floor(Date.now() / 1000);
const find = code => BY_LOWER.get(String(code || '').trim().toLowerCase()) || null;

export class AccessError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

export function isAccessRoute(pathname) {
  return pathname.startsWith('/api/access/') || pathname.startsWith('/api/admin/access/');
}

/* ── rules ── */
async function loadModes(env) {
  const { results } = await env.DB.prepare('SELECT code, mode FROM access_items').all();
  const modes = new Map(CATALOG.map(item => [item.code, item.mode]));
  for (const row of results || []) if (modes.has(row.code) && MODES.has(row.mode)) modes.set(row.code, row.mode);
  return modes;
}

async function isAdmin(env, userId) {
  if (userId == null) return false;
  const row = await env.DB.prepare(
    `SELECT 1 AS ok FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE ur.user_id = ? AND ur.revoked_at IS NULL AND r.code IN ('admin','superadmin') LIMIT 1`
  ).bind(userId).first();
  return !!row;
}

const allowedBy = (mode, signedIn, granted, admin) => mode === 'open' || (signedIn && (mode === 'login' || granted || admin));

/** Everything this visitor may open. `user` is null for a guest. */
export async function accessState(env, user) {
  const [modes, admin, grants] = await Promise.all([
    loadModes(env),
    user ? isAdmin(env, user.id) : false,
    user ? env.DB.prepare('SELECT item_code FROM access_grants WHERE user_id = ?').bind(user.id).all() : { results: [] }
  ]);
  const own = new Set((grants.results || []).map(row => row.item_code));
  const items = {};
  for (const item of CATALOG) {
    const mode = modes.get(item.code);
    items[item.code] = { mode, allowed: allowedBy(mode, !!user, own.has(item.code), admin) };
  }
  return { admin, own, items };
}

export async function canOpen(env, user, code) {
  const item = find(code);
  if (!item) return false;
  const row = await env.DB.prepare('SELECT mode FROM access_items WHERE code = ?').bind(item.code).first();
  const mode = row && MODES.has(row.mode) ? row.mode : item.mode;
  if (mode === 'open') return true;
  if (!user) return false;
  if (mode === 'login') return true;
  const grant = await env.DB.prepare('SELECT 1 AS ok FROM access_grants WHERE user_id = ? AND item_code = ? LIMIT 1').bind(user.id, item.code).first();
  return !!grant || isAdmin(env, user.id);
}

/** Answer for one model page; null when the slug is not in the catalogue. */
export async function modelAccess(env, user, slug) {
  const item = find(slug);
  if (!item || item.kind !== 'model') return null;
  const state = await accessState(env, user);
  const { mode, allowed } = state.items[item.code];
  return { access: allowed ? 'premium' : 'none', mode, authenticated: !!user, ...(allowed ? { model: item.model } : {}) };
}

export const modelPath = slug => find(slug)?.model || '';

/* ── routes ── */
export async function handleAccessRequest(request, env, { getUser, json, cors }) {
  const url = new URL(request.url);
  const path = url.pathname, method = request.method;
  if (path.startsWith('/api/admin/access/')) return adminRoute(request, env, url, { getUser, json, cors });

  if (path === '/api/access/me' && method === 'GET') {
    const user = await getUser();
    const { admin, own, items } = await accessState(env, user);
    return json({
      authenticated: !!user,
      ...(user ? { user: { id: user.id, name: user.name || '', email: user.email || '' }, admin } : {}),
      items,
      granted: CATALOG.filter(item => own.has(item.code)).map(publicItem)
    }, 200, cors);
  }

  if (path === '/api/access/requests' && method === 'POST') {
    requireSiteOrigin(request, env);
    const user = await getUser();
    if (!user) throw new AccessError(401, 'AUTH_REQUIRED');
    const body = await readJson(request);
    const seen = new Set(), list = [];
    for (const raw of Array.isArray(body.items) ? body.items.slice(0, 80) : []) {
      const item = find(raw && raw.code);
      if (!item || seen.has(item.code)) continue;
      seen.add(item.code); list.push(item.code);
    }
    if (!list.length) throw new AccessError(400, 'NOTHING_TO_REQUEST');
    const total = Math.min(1e7, Math.max(0, Math.round(Number(body.total) || 0)));
    const same = await env.DB.prepare("SELECT id FROM access_requests WHERE user_id = ? AND status = 'new' AND items_json = ? LIMIT 1")
      .bind(user.id, JSON.stringify(list)).first();
    if (same) return json({ id: same.id }, 200, cors);
    const open = await env.DB.prepare("SELECT count(*) AS n FROM access_requests WHERE user_id = ? AND status = 'new'").bind(user.id).first();
    if (open && open.n >= MAX_OPEN_REQUESTS) throw new AccessError(429, 'TOO_MANY_REQUESTS');
    const row = await env.DB.prepare('INSERT INTO access_requests (user_id, items_json, total, created_at) VALUES (?, ?, ?, ?) RETURNING id')
      .bind(user.id, JSON.stringify(list), total, now()).first();
    return json({ id: row.id }, 201, cors);
  }

  if (path === '/api/access/file' && method === 'GET') {
    const item = find(url.searchParams.get('item'));
    if (!item || item.kind !== 'app') throw new AccessError(404, 'ITEM_NOT_FOUND');
    const user = await getUser();
    if (!(await canOpen(env, user, item.code))) throw new AccessError(user ? 403 : 401, user ? 'ACCESS_DENIED' : 'AUTH_REQUIRED');
    if (!env.BOOKS) throw new AccessError(503, 'STORAGE_UNAVAILABLE');
    const entry = await appFile(env, item.code);
    if (!entry) throw new AccessError(404, 'FILE_NOT_READY');
    const name = entry.key.split('/').pop().replace(/[^\w.-]+/g, '_');
    if (url.searchParams.get('info') === '1') return json({ name, size: entry.size }, 200, cors);
    const object = await env.BOOKS.get(entry.key);
    if (!object) throw new AccessError(404, 'FILE_NOT_READY');
    return new Response(object.body, { headers: {
      ...cors, 'Content-Type': 'application/octet-stream', 'Content-Length': String(object.size),
      'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'
    } });
  }
  throw new AccessError(404, 'NOT_FOUND');
}

async function adminRoute(request, env, url, { getUser, json, cors }) {
  const user = await getUser();
  if (!user) throw new AccessError(401, 'AUTH_REQUIRED');
  if (!(await isAdmin(env, user.id))) throw new AccessError(403, 'ADMIN_ONLY');
  const action = url.pathname.slice('/api/admin/access/'.length), key = request.method + ' ' + action;

  if (key === 'GET overview') {
    const [modes, counts, people, requests, files] = await Promise.all([
      loadModes(env),
      env.DB.prepare('SELECT item_code, count(*) AS n FROM access_grants GROUP BY item_code').all(),
      env.DB.prepare('SELECT count(*) AS n FROM users').first(),
      env.DB.prepare("SELECT count(*) AS n FROM access_requests WHERE status = 'new'").first(),
      Promise.all(Object.keys(APP_FILES).map(async code => [code, await appFile(env, code).catch(() => null)]))
    ]);
    const have = new Map((counts.results || []).map(row => [row.item_code, row.n]));
    return json({
      me: { id: user.id, name: user.name || '', email: user.email || '' }, people: people.n, newRequests: requests.n,
      items: CATALOG.map(item => ({ ...publicItem(item), group: item.group || '', mode: modes.get(item.code), people: have.get(item.code) || 0 })),
      files: Object.fromEntries(files.map(([code, entry]) => [code, entry ? fileInfo(entry) : null]))
    }, 200, cors);
  }

  if (key === 'GET users') {
    const q = String(url.searchParams.get('q') || '').trim().slice(0, 80);
    const like = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
    const { results } = await env.DB.prepare(
      `SELECT u.id, u.name, u.email, u.avatar, u.created_at, lu.username,
              (SELECT count(*) FROM access_grants g WHERE g.user_id = u.id) AS grants
       FROM users u LEFT JOIN local_usernames lu ON lu.user_id = u.id
       WHERE ?1 = '' OR u.name LIKE ?2 ESCAPE '\\' OR u.email LIKE ?2 ESCAPE '\\' OR lu.username LIKE ?2 ESCAPE '\\' OR CAST(u.id AS TEXT) = ?1
       ORDER BY u.id DESC LIMIT 100`
    ).bind(q, like).all();
    return json({ users: results || [] }, 200, cors);
  }

  if (key === 'GET user') {
    const id = Number(url.searchParams.get('id'));
    const [person, grants, requests] = await Promise.all([
      getPerson(env, id),
      env.DB.prepare('SELECT item_code AS code, source, note, granted_at FROM access_grants WHERE user_id = ?').bind(id).all(),
      env.DB.prepare('SELECT id, items_json, total, status, created_at FROM access_requests WHERE user_id = ? ORDER BY id DESC LIMIT 20').bind(id).all()
    ]);
    return json({ user: person, admin: await isAdmin(env, id), grants: grants.results || [], requests: (requests.results || []).map(readRequest) }, 200, cors);
  }

  if (key === 'GET requests') {
    const done = url.searchParams.get('status') === 'done';
    const { results } = await env.DB.prepare(
      `SELECT r.id, r.user_id, r.items_json, r.total, r.status, r.created_at, r.handled_at, u.name, u.email, u.avatar, lu.username
       FROM access_requests r JOIN users u ON u.id = r.user_id LEFT JOIN local_usernames lu ON lu.user_id = u.id
       WHERE ${done ? "r.status <> 'new'" : "r.status = 'new'"} ORDER BY r.id DESC LIMIT 100`
    ).all();
    return json({ requests: (results || []).map(readRequest) }, 200, cors);
  }

  if (key === 'GET log') {
    const { results } = await env.DB.prepare(
      `SELECT l.id, l.event_type, l.target_type, l.target_id, l.payload_json, l.created_at, a.name AS actor,
              u.name AS person, u.email AS person_email
       FROM audit_log l LEFT JOIN users a ON a.id = l.actor_user_id
       LEFT JOIN users u ON l.target_type = 'user' AND u.id = CAST(l.target_id AS INTEGER)
       WHERE l.event_type LIKE 'access.%' ORDER BY l.id DESC LIMIT 150`
    ).all();
    return json({ log: (results || []).map(({ payload_json, ...row }) => ({ ...row, payload: safeParse(payload_json, {}) })) }, 200, cors);
  }

  if (request.method !== 'POST') throw new AccessError(404, 'NOT_FOUND');
  requireSiteOrigin(request, env);
  if (action === 'file') return uploadFile(request, env, url, user, { json, cors });
  const body = await readJson(request);

  if (action === 'grant' || action === 'revoke') {
    const person = await getPerson(env, Number(body.userId));
    const codes = pickCodes(body.items);
    if (action === 'grant') await giveAccess(env, user.id, person.id, codes, SOURCES.has(body.source) ? body.source : 'gift', body.note);
    else await env.DB.batch([
      ...codes.map(code => env.DB.prepare('DELETE FROM access_grants WHERE user_id = ? AND item_code = ?').bind(person.id, code)),
      logEntry(env, 'access.revoke', user.id, 'user', person.id, { items: codes })
    ]);
    const { results } = await env.DB.prepare('SELECT item_code AS code, source, note, granted_at FROM access_grants WHERE user_id = ?').bind(person.id).all();
    return json({ ok: true, grants: results || [] }, 200, cors);
  }

  if (action === 'mode') {
    const item = BY_CODE.get(String(body.item || ''));
    if (!item) throw new AccessError(404, 'ITEM_NOT_FOUND');
    if (!MODES.has(body.mode)) throw new AccessError(400, 'BAD_MODE');
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO access_items (code, mode, updated_by, updated_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET mode = excluded.mode, updated_by = excluded.updated_by, updated_at = excluded.updated_at`).bind(item.code, body.mode, user.id, now()),
      logEntry(env, 'access.mode', user.id, 'item', item.code, { mode: body.mode })
    ]);
    return json({ ok: true, item: item.code, mode: body.mode }, 200, cors);
  }

  if (action === 'request') {
    const row = await env.DB.prepare('SELECT id, user_id, items_json, status FROM access_requests WHERE id = ?').bind(Number(body.id) || 0).first();
    if (!row) throw new AccessError(404, 'REQUEST_NOT_FOUND');
    if (row.status !== 'new') throw new AccessError(409, 'ALREADY_HANDLED');
    if (body.action !== 'approve' && body.action !== 'decline') throw new AccessError(400, 'BAD_ACTION');
    if (body.action === 'approve') {
      const codes = pickCodes(body.items && body.items.length ? body.items : safeParse(row.items_json, []));
      await giveAccess(env, user.id, row.user_id, codes, 'sale', 'Заявка №' + row.id);
    }
    await env.DB.batch([
      env.DB.prepare("UPDATE access_requests SET status = ?, handled_by = ?, handled_at = ? WHERE id = ? AND status = 'new'")
        .bind(body.action === 'approve' ? 'done' : 'declined', user.id, now(), row.id),
      ...(body.action === 'decline' ? [logEntry(env, 'access.decline', user.id, 'user', row.user_id, { request: row.id })] : [])
    ]);
    return json({ ok: true }, 200, cors);
  }
  throw new AccessError(404, 'NOT_FOUND');
}

/* ── app files ── */
async function appFile(env, code) {
  const listed = await env.BOOKS.list({ prefix: `apps/${code}/`, limit: 100 });
  return (listed.objects || []).sort((a, b) => b.uploaded - a.uploaded)[0] || null;
}
const fileInfo = entry => ({ size: entry.size, at: Math.floor(new Date(entry.uploaded).getTime() / 1000) });

async function uploadFile(request, env, url, admin, { json, cors }) {
  const item = find(url.searchParams.get('item')), rule = item && APP_FILES[item.code];
  if (!rule) throw new AccessError(404, 'ITEM_NOT_FOUND');
  if (!env.BOOKS) throw new AccessError(503, 'STORAGE_UNAVAILABLE');
  if (Number(request.headers.get('Content-Length') || 0) > MAX_FILE) throw new AccessError(413, 'TOO_LARGE');
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_FILE) throw new AccessError(413, 'TOO_LARGE');
  const names = zipNames(bytes);
  if (!names) throw new AccessError(400, 'NOT_AN_APP');
  if (!names.has('AndroidManifest.xml')) throw new AccessError(400, [...names].some(name => /\.apk$/i.test(name)) ? 'UNPACK_FIRST' : 'NOT_AN_APP');
  if (!names.has(rule.marker)) throw new AccessError(400, names.has(rule.trial) ? 'TRIAL_APP' : 'PERSONAL_APP');
  const saved = await env.BOOKS.put(`apps/${item.code}/${rule.name}`, bytes, {
    httpMetadata: { contentType: 'application/vnd.android.package-archive' }, customMetadata: { uploadedBy: String(admin.id) }
  });
  await env.DB.batch([logEntry(env, 'access.file', admin.id, 'item', item.code, { size: bytes.byteLength })]);
  return json({ ok: true, file: fileInfo(saved) }, 200, cors);
}

/** Names of the files inside a zip (an .apk is one); null when it is not a complete zip. */
export function zipNames(buffer) {
  const view = new DataView(buffer), size = buffer.byteLength, text = new TextDecoder(), names = new Set();
  let end = size - 22;
  for (const stop = Math.max(0, size - 65557); end >= stop && view.getUint32(end, true) !== 0x06054b50; end--);
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) return null;
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left--) {
    if (at + 46 > end || view.getUint32(at, true) !== 0x02014b50) return null;
    const length = view.getUint16(at + 28, true);
    names.add(text.decode(new Uint8Array(buffer, at + 46, Math.min(length, size - at - 46))));
    at += 46 + length + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return names;
}

/* ── helpers ── */
const publicItem = item => ({ code: item.code, kind: item.kind, title: item.title, url: item.url, img: item.img });
const readRequest = ({ items_json, ...row }) => ({ ...row, items: safeParse(items_json, []) });
function safeParse(text, fallback) { try { return JSON.parse(text); } catch { return fallback; } }

function giveAccess(env, adminId, userId, codes, source, note) {
  const text = String(note || '').trim().slice(0, 200), at = now();
  return env.DB.batch([
    ...codes.map(code => env.DB.prepare(
      `INSERT INTO access_grants (user_id, item_code, source, note, granted_by, granted_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, item_code) DO NOTHING`).bind(userId, code, source, text, adminId, at)),
    logEntry(env, 'access.grant', adminId, 'user', userId, { items: codes, source, ...(text ? { note: text } : {}) })
  ]);
}
function logEntry(env, type, actor, targetType, targetId, payload) {
  return env.DB.prepare('INSERT INTO audit_log (event_type, actor_user_id, target_type, target_id, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(type, actor, targetType, String(targetId), JSON.stringify(payload), now());
}
function pickCodes(list) {
  const codes = [...new Set((Array.isArray(list) ? list : []).map(String))].filter(code => BY_CODE.has(code));
  if (!codes.length) throw new AccessError(400, 'NO_ITEMS');
  return codes;
}
async function getPerson(env, id) {
  const row = Number.isInteger(id) && id > 0 ? await env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.avatar, u.created_at, lu.username FROM users u LEFT JOIN local_usernames lu ON lu.user_id = u.id WHERE u.id = ?`
  ).bind(id).first() : null;
  if (!row) throw new AccessError(404, 'USER_NOT_FOUND');
  return row;
}
async function readJson(request) {
  if (Number(request.headers.get('Content-Length') || 0) > 32768) throw new AccessError(413, 'TOO_LARGE');
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') throw new AccessError(400, 'BAD_JSON');
  return body;
}
// The session travels in a cookie, so changes are accepted only from the site's own pages.
function requireSiteOrigin(request, env) {
  const origin = (request.headers.get('Origin') || '').replace(/\/$/, '');
  const allowed = [env.FRONT_ORIGIN, ...String(env.ALLOWED_ORIGINS || '').split(',')].map(v => String(v || '').trim().replace(/\/$/, '')).filter(Boolean);
  if (!allowed.includes(origin)) throw new AccessError(403, 'BAD_ORIGIN');
}
