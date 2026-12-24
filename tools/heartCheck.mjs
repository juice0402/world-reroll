// ハートの 計算（game/heartCalc.js・数は game/data/heart.js）：node tools/heartCheck.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { HEART } from '../game/data/heart.js';
import { tidy, count, nextIn, spend, clock } from '../game/heartCalc.js';

const M = 60000, S = HEART.chargeMin * M, T = 1.7e12;

test('数は しょーくんの 決めた とおり（3こ・1こ 20分）', () => { assert.equal(HEART.max, 3); assert.equal(HEART.chargeMin, 20); });

test('まんたんから 1こずつ へり、0 より 下には ならない', () => {
  let f = 0; assert.equal(count(f, T), HEART.max); assert.equal(nextIn(f, T), 0);
  for (let i = 1; i <= HEART.max; i++) { f = spend(f, T); assert.equal(count(f, T), HEART.max - i); assert.equal(nextIn(f, T), S); }
  const more = spend(f, T); assert.equal(more, f); assert.equal(count(more, T), 0);   // 0 から さらに へらしても 待つ 長さは のびない
});

test('1こ 20分で 回復・ぜんぶで 60分・冒険中も 時計で 進む', () => {
  let f = 0; for (let i = 0; i < HEART.max; i++) f = spend(f, T);
  assert.equal(count(f, T + S - 1), 0); assert.equal(nextIn(f, T + S - 1), 1);
  assert.equal(count(f, T + S), 1); assert.equal(nextIn(f, T + S), S);
  assert.equal(count(f, T + 2 * S + 5 * M), 2); assert.equal(nextIn(f, T + 2 * S + 5 * M), 15 * M);
  assert.equal(count(f, T + HEART.max * S), HEART.max); assert.equal(nextIn(f, T + HEART.max * S), 0);
});

test('回復の とちゅうで へると、いまの 待ちに 1こぶん 足す', () => {
  const f = spend(0, T), g = spend(f, T + 5 * M);   // 5分 たって もう 1こ
  assert.equal(count(g, T + 5 * M), 1); assert.equal(nextIn(g, T + 5 * M), 15 * M);
  assert.equal(count(g, T + 20 * M), 2); assert.equal(count(g, T + 40 * M), 3);
});

test('こわれた 記録・時計を もどした ときも、待つのは ぜんぶで 60分まで', () => {
  for (const bad of [NaN, undefined, null, 'x', -5, Infinity]) assert.equal(count(bad, T), HEART.max);
  const far = T + 999 * S; assert.equal(tidy(far, T), T + HEART.max * S); assert.equal(count(far, T), 0); assert.equal(nextIn(far, T), S);
});

test('のこりの 時間の 形', () => { assert.equal(clock(S), '20:00'); assert.equal(clock(61500), '1:02'); assert.equal(clock(1), '0:01'); assert.equal(clock(0), '0:01'); });
