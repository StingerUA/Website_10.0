import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { handleCosmosProgress } from '../../../cloudflare-worker/cosmos-progress-backend.js';
import * as P from '../app/progress.js';

// Настоящий SQLite с тем же интерфейсом, что у D1
const sql = new DatabaseSync(':memory:');
const DB = { prepare(q) { const st = sql.prepare(q); let a = []; return { bind(...v) { a = v; return this; }, async first() { return st.get(...a) || null; }, async run() { return st.run(...a); } }; } };
const call = (method, user, body, type = 'application/json') => handleCosmosProgress(new Request('https://x/api/cosmos/progress', { method, headers: { 'Content-Type': type }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), { DB }, user, 1798160000000);

test('без входа — отказ', async () => { assert.equal((await call('GET', null)).status, 401); assert.equal((await call('POST', null, { state: {} })).status, 401); });
test('телефон и планшет объединяются, чужой прогресс не виден', async () => {
  const phone = P.blank(), tablet = P.blank(), T = 1798160000000;
  P.answer(phone, 'Q-SYS-001', true, 10, T); P.answer(tablet, 'Q-SYS-001', true, 10, T); P.answer(tablet, 'Q-MON-001', true, 20, T);
  assert.deepEqual((await call('GET', { id: 7 })).body, { state: null });
  assert.equal(P.totalXp((await call('POST', { id: 7 }, { state: phone })).body.state), 10);
  assert.equal(P.totalXp((await call('POST', { id: 7 }, { state: tablet })).body.state), 30);
  assert.equal(P.totalXp((await call('GET', { id: 7 })).body.state), 30);
  assert.equal(P.totalXp((await call('POST', { id: 7 }, { state: phone })).body.state), 30, 'старое состояние не затирает новое');
  assert.equal((await call('GET', { id: 8 })).body.state, null);
});
test('плохие запросы отклоняются', async () => {
  assert.equal((await call('POST', { id: 7 }, '{oops')).status, 400);
  assert.equal((await call('POST', { id: 7 }, { state: [] })).status, 400);
  assert.equal((await call('POST', { id: 7 }, { state: {} }, 'text/plain')).status, 415);
  assert.equal((await call('POST', { id: 7 }, 'x'.repeat(200001))).status, 413);
  assert.equal((await call('DELETE', { id: 7 })).status, 405);
  assert.equal(P.totalXp((await call('GET', { id: 7 })).body.state), 30);
});
