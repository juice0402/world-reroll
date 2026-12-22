// 曲の 表の 点検：表の 曲が ぜんぶ ファイルに ある・場面の 表が 知らない 曲を 指して いない・assets/bgm に 使わない 曲が ない
import { readdirSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
import { BGM, BGM_FILES } from '../game/data/bgm.js';
import { BOSS_IDS } from '../game/data/bosses.js';
import { SHOP_LOOK as SHOPS } from '../game/data/shops.js';
import { DIMS } from '../game/data/dims.js';
import { KING } from '../game/data/legend.js';

const root = new URL('../', import.meta.url), ids = Object.keys(BGM_FILES);
for (const id of ids) {
  const it = BGM_FILES[id], st = statSync(new URL(it.f, root));
  assert.ok(st.size > 50000, id + ' が 小さすぎる');
  const len = it.once || it.loop, sec = st.size * 8 / 96000;   // 96kbps の めやす
  assert.ok(it.once ? !it.loop && len > 3 && len < 40 : len > 20 && len < 200, id + ' の 長さ');
  assert.ok(Math.abs(sec - len) < 1.5, `${id} の 長さ ${len} と ファイルの 長さ ${sec.toFixed(1)} が ちがう`);
}
const on = readdirSync(new URL('assets/bgm/', root)).filter(f => f.endsWith('.mp3')).map(f => 'assets/bgm/' + f).sort();
assert.deepEqual(on, ids.map(id => BGM_FILES[id].f).sort(), 'assets/bgm と 表が ちがう');
const used = [BGM.home.asa, BGM.home.yu, 'pair', BGM.other, BGM.practice, ...Object.values(BGM.shops), ...BGM.field.flatMap(f => f.ids), ...Object.values(BGM.boss), ...BGM.bossAny,
  BGM.king.a, BGM.king.b, ...BGM.reso, BGM.event, ...Object.values(BGM.special), ...Object.values(BGM.jingle)];
for (const id of used) assert.ok(BGM_FILES[id], '表に ない 曲：' + id);
for (const id of ids) assert.ok(used.includes(id), '使われて いない 曲：' + id);
for (const s of Object.keys(SHOPS)) assert.ok(BGM.shops[s], 'お店の 曲が ない：' + s);
for (const b of Object.keys(BGM.boss)) assert.ok(BOSS_IDS.includes(b), '知らない 界主：' + b);
assert.equal(BGM.field[0].from, 0);
for (const b of BOSS_IDS) assert.ok(BGM.boss[b], '界主の 曲が ない：' + b);
assert.equal(new Set(Object.values(BGM.boss)).size, BOSS_IDS.length, '界主の 曲が かぶって いる');
for (const d of Object.keys(BGM.special)) assert.ok(DIMS[d], '知らない 世界：' + d);
for (const j of Object.values(BGM.jingle)) assert.ok(BGM_FILES[j].once, 'ジングルに once が ない：' + j);

// 場面 → 曲（画面を 開かずに）
globalThis.window = globalThis.window || {};
const { battleOf, fieldOf, baseOf } = await import('../game/bgm.js');
const R0 = { roll: 3, base: 1234, phase: 'hunt', side: 0, cands: [], pick: null, post: false };
const name = (R, env) => battleOf(R, false, env).name;
const pool = [...BGM.field.flatMap(f => f.ids), ...Object.values(BGM.special)];
const list = seed => pool.map((_, i) => fieldOf(i * 10, seed));
const seq = list(1234);
assert.deepEqual(seq.slice().sort(), pool.slice().sort());
assert.notDeepEqual(list(11), seq);
assert.deepEqual(list(1234), seq);
assert.equal(fieldOf(9, 1234), seq[0]);
assert.equal(name({...R0, post:true, phase:'warn', roll:10}),seq[1]);
assert.equal(new Set([20, 30].map(r => fieldOf(r, 9))).size, 2);
const boss = (id, hp) => ({ hp, max: 100, k: id, big: { boss: 1 } }), mid = k => ({ hp: 50, max: 100, k, big: { reso: 1 } });
assert.equal(name({ ...R0, roll: 10, phase: 'boss', pick: 'bossFlame' }), 'boss-flame');
assert.equal(name({ ...R0, roll: 10, phase: 'boss', pick: KING }, { bigs: [boss(KING, 80)] }), BGM.king.a);
assert.equal(name({ ...R0, roll: 10, phase: 'boss', pick: KING }, { bigs: [boss(KING, 50)] }), BGM.king.b);
assert.equal(battleOf({ ...R0, phase: 'build', pick: KING }, false).next, BGM.king.a);
assert.equal(name({ ...R0, phase: 'warn', cands: ['bossBoar', 'bossGolem', KING] }), null);
assert.equal(name(R0, { bigs: [mid('queenBee')] }), 'reso-a');
assert.equal(name(R0, { bigs: [mid('giantScorp')] }), 'reso-b');
assert.ok(pool.includes(name(R0, { bigs: [{ hp: 0, max: 9, k: 'queenBee', big: { reso: 1 } }] })), 'たおした 中ボスでは 鳴らさない');
const fest = (on, id = 'rush') => ({ started: on ? 4 : undefined, ids: [id], active: on ? { [id]: 12 } : {} });
assert.equal(name(R0, { fest: fest(true) }), BGM.event);
assert.notEqual(name(R0, { fest: fest(false) }), BGM.event);
assert.notEqual(name(R0, { fest: { started: 4, ids: ['phoenix'], active: { phoenix: Infinity } } }), BGM.event, 'ずっと つづく 効果では 鳴らしつづけない');
assert.equal(name(R0, { dims: ['grass', 'gold'] }), name(R0));
assert.equal(name({ ...R0, side: 0 }, { dims: ['slime', 'star'] }), name(R0));
assert.equal(name({ ...R0, side: 1 }, { dims: ['slime', 'star'] }), name(R0));
assert.equal(name(R0, { bigs: [mid('queenBee')], fest: fest(true), dims: ['gold', 'gold'] }), 'reso-a', '中ボスが いちばん 先');
assert.equal(name({ ...R0, roll: 10, phase: 'boss', pick: 'bossBoar' }, { bigs: [mid('queenBee')], dims: ['gold', 'gold'] }), 'boss-boar');
assert.equal(baseOf('home', '', true), 'home-yu');
for (const f of BGM.field) assert.ok(new Set(f.ids).size === f.ids.length && f.ids.length >= 2);
console.log('bgmTable OK', ids.length, '曲');
