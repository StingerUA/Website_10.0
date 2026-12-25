import baseWorker, { GameRoomDO } from './worker-auth.quick.index.js';
import { isAccountSettingsRoute, handleAccountSettingsRequest } from './account-settings-backend.js';
import { isAccessRoute, handleAccessRequest, modelAccess, modelPath, canOpen, accessState } from './access-backend.js';
import { COSMOS_PROGRESS_PATH, handleCosmosProgress } from './cosmos-progress-backend.js';

export { GameRoomDO };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cors = buildCors(request, env);

    if (request.method === 'OPTIONS' && (isAccountSettingsPath(url.pathname) || isBookAccessPath(url.pathname) || isAccessRoute(url.pathname) || url.pathname === COSMOS_PROGRESS_PATH)) {
      return new Response(null, { status: 204, headers: cors });
    }

    // Paid model pages, games, apps and the administrator's section share one access system.
    if (isAccessRoute(url.pathname)) {
      try {
        return await handleAccessRequest(request, env, { getUser: () => getBookSessionUser(request, env, ctx), json, cors });
      } catch (error) {
        const status = Number(error?.status || 500);
        if (status >= 500) console.error('Access route failed', url.pathname, error);
        return json({ error: status < 500 ? error.code || 'REQUEST_FAILED' : 'ACCESS_UNAVAILABLE' }, status, cors);
      }
    }
    if ((url.pathname === '/product-access' || url.pathname === '/model') && request.method === 'GET') {
      const answer = await handleModelAccess(request, env, ctx, cors, url);
      if (answer) return answer;
    }

    if (url.pathname === COSMOS_PROGRESS_PATH) {
      try {
        const { status, body } = await handleCosmosProgress(request, env, await getBookSessionUser(request, env, ctx));
        return json(body, status, cors);
      } catch (error) {
        console.error('Cosmos progress failed', error);
        return json({ error: 'PROGRESS_UNAVAILABLE' }, 503, cors);
      }
    }

    if (url.pathname === '/api/book-access' && request.method === 'GET') {
      return handleBookAccessCheck(request, env, ctx, cors);
    }

    if (url.pathname === '/api/albamen-book' && (request.method === 'GET' || request.method === 'HEAD')) {
      return handleAlbamenBookFile(request, env, ctx, cors);
    }

    // Emergency resource switch: keep online QR/payment workflows and legacy
    // offline sync intact, but do not generate any new large offline snapshot.
    // Set OFFLINE_STAFF_BOOTSTRAP_ENABLED=true later to re-enable deliberately.
    if (url.pathname === '/api/staff/offline/bootstrap'
      && request.method === 'POST'
      && String(env.OFFLINE_STAFF_BOOTSTRAP_ENABLED || 'false').toLowerCase() !== 'true') {
      return json({ error: 'OFFLINE_SNAPSHOT_DISABLED' }, 503, cors);
    }

    if (isAccountSettingsRoute(url.pathname, request.method)) {
      try {
        return await handleAccountSettingsRequest(request, env, cors);
      } catch (error) {
        const status = Number(error?.status || 500);
        const code = error?.code || (status < 500 ? String(error?.message || 'request_failed') : 'Internal Server Error');
        if (status >= 500) console.error('Account settings route failed', error);
        return json({ error: code }, status, cors);
      }
    }

    return baseWorker.fetch(request, env, ctx);
  },

  async scheduled(controller, env, ctx) {
    if (typeof baseWorker.scheduled === 'function') {
      return baseWorker.scheduled(controller, env, ctx);
    }
  }
};

function isAccountSettingsPath(pathname) {
  return pathname === '/auth/account/settings'
    || pathname === '/auth/account/username'
    || pathname === '/auth/account/password'
    || pathname === '/auth/login';
}

function isBookAccessPath(pathname) {
  return pathname === '/api/book-access' || pathname === '/api/albamen-book';
}

// Reuse the existing AlbaSpace session validator. Calling the wrapped worker
// directly keeps cookie/Bearer handling identical to the rest of the API.
async function getBookSessionUser(request, env, ctx) {
  const meRequest = new Request(new URL('/me', request.url), {
    method: 'GET',
    headers: request.headers
  });
  const response = await baseWorker.fetch(meRequest, env, ctx);
  if (!response.ok) return null;
  try { return await response.json(); } catch { return null; }
}

// null = this slug is not in the catalogue or the tables are unavailable: the older code answers.
async function handleModelAccess(request, env, ctx, cors, url) {
  const slug = url.searchParams.get('slug');
  try {
    const user = await getBookSessionUser(request, env, ctx);
    const answer = await modelAccess(env, user, slug);
    if (!answer) return null;
    if (url.pathname === '/product-access') {
      if (answer.access !== 'premium' && user) {
        // accounts listed by hand in the older code keep their models
        const older = await baseWorker.fetch(request.clone(), env, ctx).then(r => r.ok ? r.json() : null).catch(() => null);
        if (older && older.access === 'premium') return json({ access: 'premium', mode: answer.mode, authenticated: true, model: modelPath(slug) }, 200, cors);
      }
      return json(answer, 200, cors);
    }
    if (answer.access !== 'premium' || !env.MODELS) return null;
    const object = await env.MODELS.get(answer.model.slice('/assets/models/'.length));
    if (!object) return null;
    return new Response(object.body, { headers: { ...cors, 'Content-Type': 'model/gltf-binary', 'Content-Length': String(object.size), 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Model access lookup failed', error);
    return null;
  }
}

const BOOK_LANGS = ['tr', 'en', 'ru'];

async function handleBookAccessCheck(request, env, ctx, cors) {
  const user = await getBookSessionUser(request, env, ctx);
  const lang = String(new URL(request.url).searchParams.get('lang') || '').toLowerCase();
  try {
    const { items } = await accessState(env, user);
    const langs = BOOK_LANGS.filter(code => items['book-' + code].allowed);
    return json({ authenticated: !!user, allowed: BOOK_LANGS.includes(lang) ? langs.includes(lang) : langs.length > 0, langs, fallback: '/iss/' }, 200, cors);
  } catch (error) {
    console.error('Albamen book access lookup failed', error);
    return json({ error: 'BOOK_ACCESS_UNAVAILABLE' }, 503, cors);
  }
}

async function handleAlbamenBookFile(request, env, ctx, cors) {
  const url = new URL(request.url);
  const lang = String(url.searchParams.get('lang') || '').toLowerCase();
  if (!BOOK_LANGS.includes(lang)) return json({ error: 'INVALID_BOOK_LANGUAGE' }, 400, cors);
  const user = await getBookSessionUser(request, env, ctx);
  let allowed;
  try {
    allowed = await canOpen(env, user, 'book-' + lang);
  } catch (error) {
    console.error('Albamen book grant lookup failed', error);
    return json({ error: 'BOOK_ACCESS_UNAVAILABLE' }, 503, cors);
  }
  if (!allowed) return json({ error: user ? 'BOOK_ACCESS_DENIED' : 'AUTH_REQUIRED' }, user ? 403 : 401, cors);
  if (!env.BOOKS) return json({ error: 'BOOK_STORAGE_UNAVAILABLE' }, 503, cors);

  const filename = `albamen_and_lara_${lang}.pdf`;
  const key = 'albamen-books/' + filename;
  const rangeHeader = request.headers.get('Range');
  let object;
  try {
    object = request.method === 'HEAD'
      ? await env.BOOKS.head(key)
      : await env.BOOKS.get(key, rangeHeader ? { range: request.headers } : undefined);
  } catch (error) {
    console.error('Albamen private book read failed', error);
    return json({ error: 'BOOK_READ_FAILED' }, 502, cors);
  }
  if (!object) return json({ error: 'BOOK_NOT_FOUND' }, 404, cors);

  const headers = new Headers(cors);
  if (typeof object.writeHttpMetadata === 'function') object.writeHttpMetadata(headers);
  headers.set('Content-Type', 'application/pdf');
  headers.set('Content-Disposition', 'inline; filename="' + filename + '"');
  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('Pragma', 'no-cache');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cross-Origin-Resource-Policy', 'same-site');
  headers.set('Access-Control-Expose-Headers', 'Accept-Ranges, Content-Range, Content-Length, ETag');
  headers.set('Vary', 'Cookie, Authorization, Range');
  if (object.httpEtag) headers.set('ETag', object.httpEtag);

  let status = 200;
  if (object.range && Number.isFinite(object.range.offset) && Number.isFinite(object.range.length)) {
    const start = object.range.offset;
    const end = start + object.range.length - 1;
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + object.size);
    headers.set('Content-Length', String(object.range.length));
    status = 206;
  } else {
    headers.set('Content-Length', String(object.size));
  }

  return new Response(request.method === 'HEAD' ? null : object.body, { status, headers });
}

function buildCors(request, env) {
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin'
  };
  const origin = request.headers.get('Origin');
  const allowed = new Set();
  if (env.FRONT_ORIGIN) allowed.add(env.FRONT_ORIGIN.replace(/\/$/, ''));
  if (env.ALLOWED_ORIGINS) {
    for (const item of env.ALLOWED_ORIGINS.split(',')) {
      const value = item.trim().replace(/\/$/, '');
      if (value) allowed.add(value);
    }
  }
  if (origin && allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  return headers;
}

function json(payload, status, cors = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors }
  });
}
