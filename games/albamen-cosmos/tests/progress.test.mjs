import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../app/progress.js';

const T = Date.parse('2026-12-25T09:00:00'), DAY = 864e5;
const topic = { q: Array.from({ length: 10 }, (_, i) => 'q' + i), c: Array.from({ length: 10 }, (_, i) => 'c' + i) };
const v1 = { xp: 910, answered: 70, correct: 60, studied: 2, streak: 4, lastPlayDate: '2026-12-24', onboardingComplete: true, quiz: { q1: { correct: true, at: 5 }, q2: { correct: false, at: 6 } }, cards: { c1: 'learned', c2: 'hard' }, cardTimes: { c1: 7 }, dailyRewards: { '2026-12-25:login': true, '2026-12-01:quiz': true } };

test('старый прогресс сохраняет очки, ответы, карточки и достижения', () => {
  const s = P.normalize(v1, T);
  assert.equal(P.totalXp(s), 910);
  assert.equal(P.solvedCount(s), 1);
  assert.deepEqual(P.missedIds(s), ['q2']);
  assert.equal(s.cards.c1.s, 'learned');
  assert.equal(s.cards.c2.s, 'review');
  assert.ok(s.ach.quiz50 && s.ach.xp500 && s.ach.streak3 && !s.ach.xp1000);
  assert.equal(s.onboarded, true);
  assert.equal(P.claimDaily(s, T), 0, 'сегодняшний вход уже награждён');
  assert.equal(P.answer(s, 'q1', true, 10, T), 0, 'решённый вопрос не даёт очков снова');
  assert.equal(P.studyCard(s, 'c1', true, T), 0);
});
test('повторная нормализация ничего не меняет', () => {
  const s = P.normalize(v1, T);
  assert.deepEqual(P.normalize(JSON.parse(JSON.stringify(s)), T), s);
});
test('мусор вместо прогресса не ломает игру', () => {
  for (const x of [null, undefined, 5, 'x', [], { v: 2, quiz: 'a', cards: null, streak: 'NaN', baseXp: -5 }, { xp: 'abc', quiz: { a: null } }]) assert.equal(P.totalXp(P.normalize(x, T)), 0);
});
test('очки за вопрос — один раз, ошибка не портит решённый вопрос', () => {
  const s = P.blank();
  assert.equal(P.answer(s, 'q1', false, 10, T), 0);
  assert.equal(P.answer(s, 'q1', true, 10, T), 10);
  assert.equal(P.answer(s, 'q1', true, 10, T), 0);
  assert.equal(P.answer(s, 'q1', false, 10, T), 0);
  assert.equal(s.quiz.q1.ok, 1);
  assert.equal(s.quiz.q1.miss, 1);
  assert.equal(P.totalXp(s), 10);
});
test('два устройства объединяются без потерь и удвоения', () => {
  const base = P.normalize(v1, T), a = structuredClone(base), b = structuredClone(base);
  P.answer(a, 'q3', true, 10, T); P.studyCard(a, 'c5', true, T);
  P.answer(b, 'q3', true, 10, T + 5); P.answer(b, 'q4', true, 20, T + 9); P.finishGame(b, 'ay', 3, T);
  const m = P.merge(a, b);
  assert.equal(P.totalXp(m), 910 + 10 + 5 + 20 + P.XP.game);
  assert.deepEqual(P.merge(b, a), m, 'порядок не важен');
  assert.deepEqual(P.merge(m, a), m, 'повтор ничего не добавляет');
});
test('серия дней растёт от занятий и обрывается после пропуска', () => {
  const s = P.blank();
  P.answer(s, 'q1', true, 10, T); P.answer(s, 'q2', true, 10, T + 60000);
  assert.equal(P.currentStreak(s, T), 1);
  P.answer(s, 'q3', true, 10, T + DAY);
  assert.equal(P.currentStreak(s, T + DAY), 2);
  assert.equal(P.currentStreak(s, T + 2 * DAY), 2, 'вчерашняя серия ещё жива');
  assert.equal(P.currentStreak(s, T + 3 * DAY), 0);
  P.answer(s, 'q4', true, 10, T + 5 * DAY);
  assert.equal(P.currentStreak(s, T + 5 * DAY), 1);
});
test('три звезды дают наклейку один раз', () => {
  const s = P.blank();
  topic.c.forEach(c => P.studyCard(s, c, true, T));
  topic.q.slice(0, 7).forEach(q => P.answer(s, q, true, 10, T));
  P.finishGame(s, 'ay', 1, T);
  assert.equal(P.claimSticker(s, 'ay', topic, T), false);
  P.answer(s, 'q7', true, 10, T);
  assert.equal(P.stopStars(s, 'ay', topic).total, 3);
  assert.equal(P.claimSticker(s, 'ay', topic, T), true);
  assert.equal(P.claimSticker(s, 'ay', topic, T), false);
  assert.equal(P.totalXp(s), 50 + 80 + P.XP.game + P.XP.sticker);
});
test('ежедневные задания награждаются один раз в день', () => {
  const s = P.blank();
  topic.q.slice(0, 5).forEach(q => P.answer(s, q, true, 10, T));
  assert.equal(P.claimDaily(s, T), 50);
  assert.equal(P.claimDaily(s, T), 0);
  assert.equal(P.claimDaily(s, T + DAY), 20);
});
test('раунд сначала берёт нерешённые и ошибки', () => {
  const s = P.blank();
  topic.q.slice(0, 6).forEach(q => P.answer(s, q, true, 10, T));
  P.answer(s, 'q2', false, 10, T);
  const r = P.pickRound(s, topic.q, 5, P.seeded('x'));
  assert.deepEqual([...r].sort(), ['q2', 'q6', 'q7', 'q8', 'q9']);
  assert.equal(new Set(P.pickRound(s, topic.q, 50)).size, 10);
});
test('верный ответ равномерно попадает на все места', () => {
  const rng = P.seeded('2026'), n = [0, 0, 0, 0];
  for (let i = 0; i < 4000; i++) n[P.shuffle(['a', 'b', 'c', 'd'], rng).indexOf('b')]++;
  for (const k of n) assert.ok(k > 880 && k < 1120, String(n));
});
