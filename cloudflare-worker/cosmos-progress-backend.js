// Прогресс игры ALBAMEN Cosmos в аккаунте: GET — прочитать, POST — объединить с присланным и сохранить.
// Правила объединения общие с игрой, поэтому два устройства не затирают друг друга.
import { merge, normalize } from '../games/albamen-cosmos/app/progress.js';

export const COSMOS_PROGRESS_PATH = '/api/cosmos/progress';
const MAX_BYTES = 200000;
let tableReady = false;

async function ensureTable(db) {
  if (tableReady) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS cosmos_progress (user_id TEXT PRIMARY KEY, state_json TEXT NOT NULL, updated_at INTEGER NOT NULL)').run();
  tableReady = true;
}

export async function handleCosmosProgress(request, env, user, now = Date.now()) {
  if (!user || user.id === undefined || user.id === null) return { status: 401, body: { error: 'AUTH_REQUIRED' } };
  if (request.method !== 'GET' && request.method !== 'POST') return { status: 405, body: { error: 'METHOD_NOT_ALLOWED' } };
  const id = String(user.id);
  let incoming = null;
  if (request.method === 'POST') {
    if (!/^application\/json/i.test(request.headers.get('Content-Type') || '')) return { status: 415, body: { error: 'JSON_REQUIRED' } };
    const raw = await request.text();
    if (raw.length > MAX_BYTES) return { status: 413, body: { error: 'TOO_LARGE' } };
    try { incoming = JSON.parse(raw)?.state; } catch { return { status: 400, body: { error: 'BAD_JSON' } }; }
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return { status: 400, body: { error: 'BAD_STATE' } };
  }
  await ensureTable(env.DB);
  const row = await env.DB.prepare('SELECT state_json FROM cosmos_progress WHERE user_id = ? LIMIT 1').bind(id).first();
  let saved = null;
  if (row) try { saved = normalize(JSON.parse(row.state_json), now); } catch { saved = null; }
  if (!incoming) return { status: 200, body: { state: saved } };
  const state = saved ? merge(saved, incoming) : normalize(incoming, now), text = JSON.stringify(state);
  if (text.length > MAX_BYTES) return { status: 413, body: { error: 'TOO_LARGE' } };
  if (!row || text !== row.state_json) {
    await env.DB.prepare('INSERT INTO cosmos_progress (user_id, state_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at').bind(id, text, now).run();
  }
  return { status: 200, body: { state } };
}
