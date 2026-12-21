// 曲の 表の 点検：表の 曲が ぜんぶ ファイルに ある・場面の 表が 知らない 曲を 指して いない・assets/bgm に 使わない 曲が ない
import { readdirSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
import { BGM, BGM_FILES } from '../game/data/bgm.js';
import { BOSS_IDS } from '../game/data/bosses.js';
import { SHOP_LOOK as SHOPS } from '../game/data/shops.js';

const root = new URL('../', import.meta.url), ids = Object.keys(BGM_FILES);
for (const id of ids) {
  const it = BGM_FILES[id], st = statSync(new URL(it.f, root));
  assert.ok(st.size > 50000, id + ' が 小さすぎる');
  assert.ok(it.loop > 20 && it.loop < 200, id + ' の loop');
  const sec = st.size * 8 / 96000;   // 96kbps の めやす
  assert.ok(Math.abs(sec - it.loop) < 1.5, `${id} の loop ${it.loop} と ファイルの 長さ ${sec.toFixed(1)} が ちがう`);
}
const on = readdirSync(new URL('assets/bgm/', root)).filter(f => f.endsWith('.mp3')).map(f => 'assets/bgm/' + f).sort();
assert.deepEqual(on, ids.map(id => BGM_FILES[id].f).sort(), 'assets/bgm と 表が ちがう');
const used = [BGM.home.asa, BGM.home.yu, 'pair', BGM.other, BGM.practice, ...Object.values(BGM.shops), ...BGM.field.flatMap(f => f.ids), ...Object.values(BGM.boss), ...BGM.bossAny];
for (const id of used) assert.ok(BGM_FILES[id], '表に ない 曲：' + id);
for (const id of ids) assert.ok(used.includes(id), '使われて いない 曲：' + id);
for (const s of Object.keys(SHOPS)) assert.ok(BGM.shops[s], 'お店の 曲が ない：' + s);
for (const b of Object.keys(BGM.boss)) assert.ok(BOSS_IDS.includes(b), '知らない 界主：' + b);
assert.equal(BGM.field[0].from, 0);
for (const f of BGM.field) assert.ok(new Set(f.ids).size === f.ids.length && f.ids.length >= 2);
console.log('bgmTable OK', ids.length, '曲');
