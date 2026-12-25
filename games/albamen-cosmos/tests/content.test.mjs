import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url), site = new URL('../../../', import.meta.url);
const read = p => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const meta = read('content/meta.json');
const langs = { tr: read('content/tr.json'), en: read('content/en.json'), ru: read('content/ru.json') };
const has = src => existsSync(src.startsWith('/') ? new URL('.' + src, site) : new URL(src, root));

test('15 тем по 10 вопросов и 10 карточек', () => {
  assert.equal(meta.topics.length, 15);
  for (const t of meta.topics) { assert.equal(t.q.length, 10, t.id); assert.equal(t.c.length, 10, t.id); }
  assert.ok(Object.values(meta.q).filter(q => q.d === 'h').length >= 25, 'сложных вопросов должно быть много');
});
test('у каждого вопроса и карточки есть тексты на трёх языках и картинки', () => {
  for (const [l, d] of Object.entries(langs)) for (const t of meta.topics) {
    assert.ok(d.topics[t.id], `${l} ${t.id}`);
    for (const id of t.q) {
      const [q, o, e] = d.q[id];
      assert.ok(q && e && o.length === 4 && o.every(Boolean), `${l} ${id}`);
      assert.equal(new Set(o.map(x => x.toLowerCase())).size, 4, `${l} ${id}: варианты повторяются`);
    }
    for (const id of t.c) assert.ok(d.c[id].length === 3 && d.c[id].every(Boolean), `${l} ${id}`);
  }
  for (const m of [...Object.values(meta.q), ...Object.values(meta.c)]) { assert.ok(has('assets/topic-images/' + m.f), m.f); assert.ok(has('assets/topic-images/' + m.b), m.b); }
});
test('длина варианта не выдаёт верный ответ', () => {
  for (const [l, d] of Object.entries(langs)) {
    const longest = Object.entries(d.q).filter(([, [, o]]) => o[0].length > 1.25 * Math.max(...o.slice(1).map(x => x.length)) && o[0].length > 14).map(([id]) => id);
    assert.deepEqual(longest, [], `${l}: верный ответ заметно длиннее`);
    const top = Object.values(d.q).filter(([, o]) => o[0].length > Math.max(...o.slice(1).map(x => x.length))).length;
    assert.ok(top <= 75, `${l}: верный ответ самый длинный в ${top} вопросах из 150`);
  }
});
test('данные мини-игр полные', () => {
  for (const [l, d] of Object.entries(langs)) for (const t of meta.topics) {
    const g = d.g[t.id];
    if (t.game === 'catch') { assert.equal(g.length, 6); for (const r of g) { assert.equal(r.length, 4); assert.equal(new Set(r).size, 4); assert.ok(r.slice(1).every(x => x.length <= 15), `${l} ${r}`); assert.ok(r[0].length <= 52, `${l} ${r[0]}`); } }
    if (t.game === 'order') { assert.ok(g.t && g.items.length >= 5); for (const i of g.items) assert.ok(has(i[0]) && i[1]); }
    if (t.game === 'pairs') { assert.equal(g.length, 6); for (const i of g) assert.ok(has(i[0]) && i[1]); }
  }
});
test('страницы, куда ведут наклейки, существуют', () => {
  for (const t of meta.topics) for (const h of Object.values(t.href)) { const p = h.split('?')[0]; assert.ok(has(p.endsWith('/') ? p + 'index.html' : p), h); }
});
test('имена героев верные', () => {
  const all = l => JSON.stringify(langs[l]);
  assert.ok(!/Albena/i.test(all('tr') + all('en') + all('ru')));
  assert.ok(!/Albamen/i.test(all('en')) && !/Альбамен/i.test(all('ru')));
});
