import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, join, drop, go, back, view, stale, makeCode, cleanCode, validCode, LIMIT } from '../src/logic.js';

const K = n => String(n).repeat(20);
test('コード：読みまちがう 字を 使わない', () => {
  for (let i = 0; i < 200; i++) { const c = makeCode(); assert.ok(validCode(c)); assert.ok(!/[01OIL]/.test(c)); }
  assert.equal(cleanCode(' ab-c2 3'), 'ABC23'); assert.ok(!validCode('ABC'));
});
test('入る：2人まで・同じ 合鍵は 同じ 席', () => {
  const r = newRoom('ABCDE', 0);
  assert.deepEqual(join(r, { key: K(1), ver: 'a' }, 1), { seat: 0, fresh: true });
  assert.deepEqual(join(r, { key: K(2), ver: 'a' }, 2), { seat: 1, fresh: true });
  assert.equal(join(r, { key: K(3), ver: 'a' }, 3).err, 'full');
  assert.deepEqual(join(r, { key: K(2), ver: 'a' }, 4), { seat: 1, fresh: false });
  assert.equal(join(r, { key: 'x', ver: 'a' }, 5).err, 'key');
});
test('版が ちがうと 入れない', () => {
  const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: 'a' }, 1);
  assert.equal(join(r, { key: K(2), ver: 'b' }, 2).err, 'ver');
});
test('出撃は ホストだけ・シードを おぼえる', () => {
  const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: 'a' }, 1); join(r, { key: K(2), ver: 'a' }, 2);
  assert.equal(go(r, 1, { seed: 5, start: 0 }, 3).err, 'host');
  assert.equal(go(r, 0, { seed: 0, start: 0 }, 3).err, 'arg');
  assert.equal(go(r, 0, { seed: 5, start: 15 }, 3).err, 'arg');
  assert.ok(go(r, 0, { seed: 777, start: 10 }, 3).ok);
  assert.equal(go(r, 0, { seed: 778, start: 10 }, 4).err, 'phase');
  const v = view(r, 1); assert.equal(v.seed, 777); assert.equal(v.phase, 'run'); assert.equal(v.you, 1);
  assert.ok(!JSON.stringify(v).includes(K(1)));   // 合鍵は 出さない
});
test('切れる：冒険の とちゅうは 席が のこる・ロビーの ゲストは あく', () => {
  const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: 'a' }, 1); join(r, { key: K(2), ver: 'a' }, 2);
  drop(r, 1, 3); assert.equal(r.seats[1], null);
  join(r, { key: K(2), ver: 'a' }, 4); go(r, 0, { seed: 9, start: 0 }, 5);
  drop(r, 1, 6); assert.equal(r.seats[1].on, false);
  assert.deepEqual(join(r, { key: K(2), ver: 'a' }, 7), { seat: 1, fresh: false });
  drop(r, 1, 8); back(r, 0, 9); assert.equal(r.seats[1], null); assert.equal(r.phase, 'lobby');
});
test('ホストが 出たら のこった 人が ホスト', () => {
  const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: 'a' }, 1); join(r, { key: K(2), ver: 'a' }, 2);
  drop(r, 0, 3, true); assert.equal(r.host, 1); assert.equal(r.seats[0], null);
});
test('だれも いない まま 30分で 古くなる', () => {
  const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: 'a' }, 1); assert.ok(!stale(r, 1e9));
  drop(r, 0, 10); assert.ok(!stale(r, 10 + LIMIT.idleMs)); assert.ok(stale(r, 11 + LIMIT.idleMs));
});
