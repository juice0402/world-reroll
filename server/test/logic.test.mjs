import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, join, drop, ready, go, end, view, stale, nextSweep, makeCode, cleanCode, validCode, allowMake, LIMIT } from '../src/logic.js';

const K = n => String(n).repeat(20), M = n => ({ key: K(n), ver: 'a', ready: 1 });   // M＝待つ 画面に いる 人
const pair = () => { const r = newRoom('ABCDE', 0); join(r, M(1), 1); join(r, M(2), 2); return r; };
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
  const r = pair();
  assert.equal(go(r, 1, { seed: 5, start: 0 }, 3).err, 'host');
  assert.equal(go(r, 0, { seed: 0, start: 0 }, 3).err, 'arg');
  assert.equal(go(r, 0, { seed: 5, start: 15 }, 3).err, 'arg');
  assert.ok(go(r, 0, { seed: 777, start: 10 }, 3).ok);
  assert.equal(go(r, 0, { seed: 778, start: 10 }, 4).err, 'phase');
  const v = view(r, 1); assert.equal(v.seed, 777); assert.equal(v.phase, 'run'); assert.equal(v.you, 1);
  assert.deepEqual(v.seats.map(s => s.run), [1, 1]);
  assert.ok(!JSON.stringify(v).includes(K(1)));   // 合鍵は 出さない
});
test('出撃は 2人とも 待つ 画面に いる ときだけ', () => {
  const r = newRoom('ABCDE', 0); join(r, M(1), 1);
  assert.equal(go(r, 0, { seed: 5, start: 0 }, 2).err, 'wait');   // 1人
  join(r, { key: K(2), ver: 'a' }, 2);
  assert.equal(go(r, 0, { seed: 5, start: 0 }, 3).err, 'wait');   // 相手が ほかの 画面（ソロの 冒険中 など）
  ready(r, 1, 1, 4); ready(r, 0, 0, 4);
  assert.equal(go(r, 0, { seed: 5, start: 0 }, 5).err, 'wait');   // 自分が ほかの 画面
  ready(r, 0, 1, 6); assert.ok(go(r, 0, { seed: 5, start: 0 }, 7).ok);
  assert.equal(r.run, 1);
});
test('終える：2人とも 終えたら ロビー・片方が 冒険中の 間は 次の 出撃が できない', () => {
  const r = pair(); go(r, 0, { seed: 9, start: 0 }, 3);
  end(r, 0, 1, 4); assert.equal(r.phase, 'run'); assert.deepEqual(r.seats.map(s => s.run), [0, 1]);
  ready(r, 0, 1, 5); assert.equal(go(r, 0, { seed: 10, start: 0 }, 6).err, 'phase');   // ゲストは まだ 戦って いる
  end(r, 1, 7, 7); assert.equal(r.phase, 'run');   // 番号が ちがう 知らせは 何も しない
  end(r, 1, 1, 8); assert.equal(r.phase, 'lobby');
  assert.equal(go(r, 0, { seed: 10, start: 0 }, 9).err, 'wait');   // ゲストが 待つ 画面に もどる まで
  ready(r, 1, 1, 10); assert.ok(go(r, 0, { seed: 10, start: 0 }, 11).ok); assert.equal(r.run, 2);
});
test('ことわる：出撃の しゅんかんに 待つ 画面を はなれて いた 人は ぬける（のこった 人だけの 冒険に なる）', () => {
  const r = pair(); go(r, 0, { seed: 9, start: 0 }, 3);
  end(r, 1, 1, 4); assert.equal(r.phase, 'run'); assert.equal(r.seats[1].run, 0);
  end(r, 0, 1, 5); assert.equal(r.phase, 'lobby');
});
test('つなぎ直し：切れて いる 間に 終えた 冒険は あいさつの done で 伝わる', () => {
  const r = pair(); go(r, 0, { seed: 9, start: 0 }, 3);
  drop(r, 0, 4); assert.equal(r.phase, 'run');            // ホストが 切れた まま 帰還
  end(r, 1, 1, 5); assert.equal(r.phase, 'lobby');         // ゲストも 終えた：つながって いる 人は だれも 冒険に いない
  assert.deepEqual(join(r, { ...M(1), done: 1 }, 6), { seat: 0, fresh: false });
  assert.equal(r.seats[0].run, 0); assert.equal(r.phase, 'lobby');
  const h = pair(); go(h, 0, { seed: 9, start: 0 }, 3); end(h, 1, 1, 4); drop(h, 0, 5); assert.equal(h.phase, 'lobby');
  join(h, { ...M(1), ready: 0, done: 0 }, 6); assert.equal(h.phase, 'run');   // まだ 冒険中の ホストが もどった：次の 出撃は まだ
  const q = pair(); go(q, 0, { seed: 9, start: 0 }, 3); drop(q, 0, 4);
  join(q, { ...M(1), ready: 0, done: 1 }, 5); assert.equal(q.seats[0].run, 0); assert.equal(q.phase, 'run');   // ゲストは まだ 冒険中
  end(q, 1, 1, 6); assert.equal(q.phase, 'lobby');
  const p = pair(); go(p, 0, { seed: 9, start: 0 }, 3); drop(p, 1, 4);
  join(p, { ...M(2), done: 0 }, 5); assert.equal(p.seats[1].run, 1);   // 出撃を 受けそこねた：まだ 入って いる（部屋の 知らせで 出撃する）
});
test('切れる：冒険の とちゅうは 席が のこる・ロビーの ゲストは あく', () => {
  const r = pair();
  drop(r, 1, 3); assert.equal(r.seats[1], null);
  assert.equal(go(r, 0, { seed: 9, start: 0 }, 4).err, 'wait');   // 相手が はなれた すぐ あとに 1人で 出撃しない
  join(r, M(2), 4); go(r, 0, { seed: 9, start: 0 }, 5);
  drop(r, 1, 6); assert.equal(r.seats[1].on, false);
  assert.deepEqual(join(r, M(2), 7), { seat: 1, fresh: false });
  assert.equal(join(r, { ...M(2), ver: 'b' }, 7).err, 'ver');   // 同じ 席でも 版が ちがえば もどれない
  drop(r, 1, 8); end(r, 0, 1, 9); assert.equal(r.seats[1], null); assert.equal(r.phase, 'lobby');
});
test('ホストが 出たら のこった 人が ホスト', () => {
  const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: 'a' }, 1); join(r, { key: K(2), ver: 'a' }, 2);
  drop(r, 0, 3, true); assert.equal(r.host, 1); assert.equal(r.seats[0], null);
  drop(r, 1, 4, true); assert.equal(join(r, M(3), 5).err, 'none');
});
test('だれも いない まま 30分で 古くなる', () => {
  const r = newRoom('ABCDE', 0); join(r, { key: K(1), ver: 'a' }, 1); assert.ok(!stale(r, 1e9));
  drop(r, 0, 10); assert.ok(!stale(r, 10 + LIMIT.idleMs)); assert.ok(stale(r, 11 + LIMIT.idleMs));
  assert.equal(nextSweep(r, 60e3), 10 + LIMIT.idleMs + 500);   // 次に 見るのは、さいごの 人が 出てから 30分
});

test('冒険中に両回線が落ちても、どちらが先に戻っても同じ2席と冒険を復元する', () => {
  for (const firstOut of [0, 1]) for (const firstIn of [0, 1]) {
    const r = pair();
    go(r, 0, { seed: 777, start: 10 }, 3);
    drop(r, firstOut, 4); drop(r, 1 - firstOut, 5);
    assert.equal(nextSweep(r, 5), 5 + LIMIT.idleMs + 500);
    assert.ok(stale(r, nextSweep(r, 5)));
    assert.equal(join(r, M(3), 6).err, 'full');
    for (const i of [firstIn, 1 - firstIn]) {
      assert.deepEqual(join(r, { ...M(i + 1), ready: 0, done: 0 }, 7), {seat:i,fresh:false});
    }
    assert.deepEqual([r.phase, r.run, r.seed, r.start], ['run', 1, 777, 10]);
    assert.deepEqual(r.seats.map(s => s.run), [1, 1]);
    end(r, 0, 1, 8); end(r, 1, 1, 9);
    assert.equal(r.phase, 'lobby');
  }
});

test('両回線の切断中に終えた冒険には戻さない', () => {
  for (const first of [0, 1]) {
    const r = pair();
    go(r, 0, { seed: 1 }, 3);
    drop(r, 0, 4); drop(r, 1, 5);
    for (const i of [first, 1 - first]) join(r, { ...M(i + 1), done: 1 }, 6);
    assert.equal(r.phase, 'lobby');
    assert.deepEqual(r.seats.map(s => s.run), [0, 0]);
    assert.ok(go(r, 0, { seed: 2 }, 7).ok);
    assert.deepEqual(r.seats.map(s => s.run), [2, 2]);
  }
});
test('部屋を 作る 回数：10分に 20回・1日に 200回まで（同じ 回線）', () => {
  const [n, ms] = LIMIT.makeShort, [day, dayMs] = LIMIT.makeDay; let list, t = 1e9;
  for (let i = 0; i < n; i++) { const g = allowMake(list, t += 1000); assert.ok(g.ok, 'i=' + i); list = g.list; }
  const no = allowMake(list, t + 1000); assert.equal(no.ok, false); assert.equal(no.list.length, n);
  assert.equal(no.wait, Math.ceil((list[0] + ms - (t + 1000)) / 1000));        // いちばん 古い 1回が 窓を 出るまで
  assert.equal(allowMake(list, list[0] + ms - 1).ok, false);
  const again = allowMake(list, list[0] + ms); assert.ok(again.ok); assert.equal(again.list.length, n + 1);
  // 1日の 上限：10分ごとに 20回ずつ 作りつづける
  list = undefined; t = 2e9; let made = 0;
  for (let k = 0; k < 20; k++, t += ms) for (let i = 0; i < n; i++) { const g = allowMake(list, t + i); if (g.ok) { made++; list = g.list; } }
  assert.equal(made, day); assert.equal(list.length, day);
  const late = allowMake(list, t); assert.equal(late.ok, false); assert.ok(late.wait > 3600 && late.wait <= dayMs / 1000);
  assert.ok(allowMake(list, list[0] + dayMs).ok);                              // 1日 たてば また 作れる
  // こわれた 表・先の 時刻・古い 時刻は 数えない
  for (const bad of [null, 'x', {}, [t + 5e9], [1]]) { const g = allowMake(bad, t); assert.ok(g.ok); assert.deepEqual(g.list, [t]); }
});
