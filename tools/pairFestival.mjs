// ペアの 突発イベント（game/net/fest.js）の 計算だけを 見る：番号・知らせの まとめ方・早く 届いた 分・1回だけの ゲージ・そろえ直し・引きつぎ・こわれた 知らせ
// node --test tools/pairFestival.mjs（2画面の 点検は tools/pairFestival.py）
import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.window = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
const { ctx } = await import('../game/state.js');
const { FEST: F, TUNE } = await import('../game/data/tune.js');
const FE = await import('../game/net/fest.js');

const mate = { on: true, pos: { x: 0, z: 0 } };
const fest = roll => ({ roll, ground: [], active: {}, t: 0, ids: [] });
// auth：計算する 側の 端末として／puppet：写しの 端末として
function as(role, roll = 3) {
  ctx.puppet = role === 'puppet' ? () => {} : null;
  ctx.R = { phase: 'hunt', gauge: 0 }; ctx.fest = fest(roll);
  FE.resetFest(mate); FE.festRole(role === 'auth', 0);
  return ctx.fest;
}
const orb = (x, sec = 1.5) => ({ x, z: 0, t: 0, rank: 2, sec });

test('計算する 側：番号を つけて、同じ 種類の 知らせを 1つに まとめる', () => {
  const s = as('auth'), a = orb(1), b = orb(2), t = { id: 'power', x: 3, z: 4, t: 0 };
  for (const o of [a, b, t]) { s.ground.push(o); FE.made(s, o); }
  assert.deepEqual([a.n, b.n, t.n], [1, 2, 3]);
  FE.taken(s, a); FE.began(s, ['blessing'], ['power', 'rain', 'giant']);
  assert.deepEqual(FE.out(), [['fg', 3, [1, 2, 1, 0, 1.5], [2, 2, 2, 0, 1.5], [3, 'power', 3, 4, 0]], ['fx', 3, 1], ['fe', 3, ['blessing'], ['power', 'rain', 'giant']]]);
  assert.equal(FE.out().length, 0);
});

test('ソロと 相手が ぬけた あと：番号も 知らせも なし', () => {
  const s = as('auth'); FE.resetFest(null);
  const o = orb(1); FE.made(s, o); FE.taken(s, o); FE.began(s, ['power']);
  assert.equal(o.n, undefined); assert.equal(FE.out().length, 0); assert.deepEqual(FE.syncOut(), []);
});

test('写し：届いた 物だけ 出す・同じ 番号は 1回・相手が 拾った オーブは 相手へ 飛ぶ', () => {
  const s = as('puppet');
  FE.take(['fg', 3, [1, 2, 1, 0, 1.5], [2, 0, 2, 0, .15]], false); FE.take(['fg', 3, [1, 2, 1, 0, 1.5]], false);
  assert.deepEqual(s.ground.map(o => o.n), [1, 2]);
  FE.take(['fx', 3, 1], false);
  assert.equal(s.ground[0].to, mate); assert.equal(s.ground[0].mag, true);
  FE.taken(s, s.ground[0]); assert.equal(FE.claimsOut().length, 0, '相手へ 飛ぶ 物は 自分の 拾得に しない');
  FE.taken(s, s.ground[1]); assert.deepEqual(FE.claimsOut(), [['fp', 3, 2]]);
});

test('写し：イベントの 入れ物が できる 前に 届いた 分は 取って おき、同じ ロールで だけ 入れる', () => {
  as('puppet', 3); ctx.fest = null;
  FE.take(['fg', 4, [7, 1, 1, 1, .5]], false); FE.take(['fe', 4, ['torrent'], []], false);
  const old = fest(3); ctx.fest = old; FE.join(old); assert.equal(old.ground.length, 0, '前の ロールには 入れない');
  const s = fest(4); ctx.fest = s; FE.join(s);
  assert.deepEqual(s.ground.map(o => o.n), [7]); assert.deepEqual(s.begin, { ids: ['torrent'], ex: [], age: 0 });
  const again = fest(4); FE.join(again); assert.equal(again.ground.length, 0, '1回だけ');
  ctx.fest = null; FE.take(['fg', 4, [8, 1, 2, 2, .5]], false);
  const next = fest(5); ctx.fest = next; FE.join(next); assert.equal(next.ground.length, 0, '古い ロールの 分は すてる');
});

test('計算する 側：写しが 拾った 秒は ゲージに 1回だけ（核は 核の 秒）・自分が 先に 拾った 物は 数えない', () => {
  const s = as('auth'), a = orb(1, 6), b = orb(2, 3), core = { id: 'core', x: 5, z: 5, t: 0 }, c = orb(3, 9);
  for (const o of [a, b, core, c]) { s.ground.push(o); FE.made(s, o); }
  s.ground.splice(s.ground.indexOf(c), 1); FE.taken(s, c);   // 自分が 拾った
  FE.take(['fp', 3, a.n, core.n, c.n, 999], true); FE.take(['fp', 3, a.n], true); FE.take(['fp', 2, b.n], true);
  assert.ok(Math.abs(ctx.R.gauge - (6 + F.coreSeconds) / TUNE.gaugeSec) < 1e-9, String(ctx.R.gauge));
  assert.equal(a.to, mate); assert.ok(!s.ground.includes(core)); assert.ok(!b.to);
  ctx.R.phase = 'warn'; FE.take(['fp', 3, b.n], true);
  assert.ok(Math.abs(ctx.R.gauge - (6 + F.coreSeconds) / TUNE.gaugeSec) < 1e-9, '3択の 間は 足さない');
});

test('そろえ直し：地面は 計算する 側の 物に・とちゅうからの イベント・まだ 送って いない 自分の 拾得は もどさない', () => {
  const s = as('auth'), a = orb(1), b = orb(2), t = { id: 'rain', x: 3, z: 4, t: 0 };
  for (const o of [a, b, t]) { s.ground.push(o); FE.made(s, o); }
  Object.assign(s, { t: 12, started: 4, ids: ['blessing'], bless: ['power', 'rain', 'giant'] });
  const rows = FE.syncOut(); FE.out();
  assert.deepEqual(rows[0], ['F', 3, [['blessing'], ['power', 'rain', 'giant']], 8]); assert.equal(rows.length, 4);
  assert.ok(rows.every(r => r.length !== 3 && r.length !== 12), '落とし物の 行と まぎれない 長さ');
  const p = as('puppet');
  p.ground.push({ n: 50, x: 0, z: 0, t: 1, rank: 0, sec: .15 }, { n: a.n, x: 1, z: 0, t: 1, rank: 2, sec: 1.5, mag: true });
  FE.take(['fg', 3, [b.n, 2, 2, 0, 1.5]], false); FE.taken(p, p.ground[2]); p.ground.splice(2, 1);   // b を 拾った（まだ 送って いない）
  FE.syncIn([[1, 'leaf', 2], ...rows]);
  assert.deepEqual(p.ground.map(o => o.n), [a.n, t.n]); assert.equal(p.ground[0].mag, true, '手元で 飛んで いる 物は そのまま');
  assert.deepEqual(p.begin, { ids: ['blessing'], ex: ['power', 'rain', 'giant'], age: 8 });
  p.started = 1; p.begin = null; FE.syncIn(rows); assert.equal(p.begin, null, '始まって いれば やり直さない');
});

test('引きつぎ：まだ 送って いない 拾得は 自分の ゲージへ・番号は 新しい 世代から', () => {
  const s = as('puppet');
  FE.take(['fg', 3, [1, 2, 1, 0, 6], [2, 'core', 2, 0, 0]], false);
  for (const o of s.ground.splice(0)) FE.taken(s, o);
  ctx.puppet = null; FE.festRole(true, 1);
  assert.ok(Math.abs(ctx.R.gauge - (6 + F.coreSeconds) / TUNE.gaugeSec) < 1e-9);
  assert.equal(FE.claimsOut().length, 0);
  const o = orb(1); FE.made(s, o); assert.equal(o.n, 1e6 + 1);
});

test('こわれた 知らせは 出さない・止まらない', () => {
  const s = as('puppet');
  const bad = [['fg', 3, [1, 'constructor', 0, 0, 0], 'x', null, [2, 9, 0, 0, 1], [-1, 0, 0, 0, 1], [3.5, 1, 0, 0, 1], [4, 'toString', 0, 0, 0]], ['fg', 'x', [5, 1, 0, 0, 1]], ['fx', 3, 'y', null, -5],
    ['fe', 3, 'no', 7], ['fe', 3, ['__proto__', 'nothing'], ['constructor']], ['fq', 3, 1], ['fp', 3, 1], 'z', null, ['fg'], []];
  for (const e of bad) FE.take(e, false);
  FE.syncIn('x'); FE.syncIn([['F', 'x'], ['f']]); FE.syncIn([['F', 3, 'x', 'y'], ['f', 'a'], ['f', 6, 1, 1e9, 'q', 1e9, 1]]);
  assert.deepEqual(s.ground.map(o => [o.n, o.x, o.z, o.sec]), [[6, 40, 0, 60]]); assert.equal(s.begin, undefined);
  as('auth'); for (const e of bad) FE.take(e, true);
  assert.equal(ctx.R.gauge, 0);
});
