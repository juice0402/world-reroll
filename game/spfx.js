// 必殺技の 見た目（指南書 41 の U01〜U16 から 足した 分・12/16）：効果は game/proc.js・ここは 光と かけらだけ（当たりは 持たない）
import { bit, burst } from './bits.js';
import { ring } from './fx3d.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const n = k => ctx.lite ? Math.ceil(k / 2) : k;
// 大地の衝撃：茶色の 岩が 外へ はね、輪が 2重に 広がる（炎の 見た目に しない）
// 雷：2点を むすぶ ぎざぎざの 光（枝分かれは 呼ぶ がわが 点を つなぐ）
export function boltFx(x0, z0, x1, z1) {
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, z1 - z0) * 3));
  for (let i = 0; i <= n; i++) { const t = i / n, j = i && i < n ? (((i * 7919) % 5) - 2) * .09 : 0; bit(x0 + (x1 - x0) * t + j, .9 + j, z0 + (z1 - z0) * t - j, 0, 0, 0, i % 3 ? 0xfff6b0 : 0xffffff, i % 2 ? .13 : .09, .16 + t * .05, 0); }
  ring(x1, z1, .15, .8, .22, 0xffe14a, .8); burst(x1, .8, z1, 0xfff6b0, 4, 3, .08, .2);
}
export function quakeFx(x, z, r) {
  ring(x, z, .4, r, .5, 0xd8c08a, 1); ring(x, z, .2, r * .62, .36, 0xfff1d0, .8);
  for (let k = 0; k < n(26); k++) { const a = k / n(26) * 6.283, d = r * (.35 + Math.random() * .6), v = 2 + Math.random() * 2; bit(x + Math.sin(a) * d, .1, z + Math.cos(a) * d, Math.sin(a) * v, 4 + Math.random() * 3, Math.cos(a) * v, k % 3 ? 0x9a7e5a : 0xc9b08a, .2 + Math.random() * .12, .7, 14); }
  ctx.shake = .4; sfx('boom');
}
// 白銀の息吹：青白い 結晶が 立ち上がり、冷たい 輪と 雪の つぶ
export function frostFx(x, z, r) {
  ring(x, z, .3, r, .55, 0xbfe8ff, 1); ring(x, z, .2, r * .5, .4, 0xffffff, .7);
  for (let k = 0; k < n(18); k++) { const a = k / n(18) * 6.283 + Math.random() * .2, d = r * (.5 + Math.random() * .45); bit(x + Math.sin(a) * d, .1, z + Math.cos(a) * d, 0, 3.2 + Math.random() * 2, 0, k % 2 ? 0xd6f3ff : 0x8fd0f2, .18, .8, 9); }
  for (let k = 0; k < n(20); k++) { const a = Math.random() * 6.283, d = Math.random() * r; bit(x + Math.sin(a) * d, 1.4 + Math.random(), z + Math.cos(a) * d, 0, -.6, 0, 0xffffff, .07, 1.1, 1); }
  ctx.shake = .22; sfx('ready');
}
// 星降り：空から 金の 星が 落ちて、当たった 所に 小さな 輪
export function starFx(x, z, i = 0) {
  for (let k = 0; k < 5; k++) bit(x - .5 + k * .1, 5 - k * .9, z - .3 + k * .06, 1.2, -16, .7, k ? 0xffe9a8 : 0xffffff, .2 - k * .02, .32, 0);
  ring(x, z, .15, 1.3, .3, 0xffe28a, .9); burst(x, .3, z, 0xfff1c0, n(7), 3.5, .12, .4);
  if (!i) { ctx.shake = Math.max(ctx.shake || 0, .16); sfx('boom'); }
}
// 一点突破：ねらった 敵へ 白い 光の すじと 大きな 火花
export function smiteFx(px, pz, x, z) {
  const dx = x - px, dz = z - pz, L = Math.hypot(dx, dz) || 1;
  for (let k = 0; k < 12; k++) { const t = k / 12; bit(px + dx * t, .7, pz + dz * t, dx / L * 2, 0, dz / L * 2, k % 2 ? 0xffffff : 0xffe28a, .2 - t * .08, .22 + t * .1, 0); }
  ring(x, z, .2, 1.8, .32, 0xffffff, 1); ring(x, z, .1, 1, .22, 0xffe28a, .9); burst(x, .6, z, 0xfff6e0, n(16), 6, .16, .5);
  ctx.shake = .3; sfx('boom');
}
// 無彩の奔流：白い 輪が 1回ごとに 少し 大きく
export function torrentFx(x, z, r, i) {
  ring(x, z, .3, r, .3, i % 2 ? 0xfff6e0 : 0xffffff, .95);
  for (let k = 0; k < n(12); k++) { const a = k / n(12) * 6.283 + i; bit(x + Math.sin(a) * .4, .5, z + Math.cos(a) * .4, Math.sin(a) * r * 2.6, .6, Math.cos(a) * r * 2.6, 0xf4f0e6, .16, .3, 1); }
  ctx.shake = Math.max(ctx.shake || 0, .14); sfx('swing');
}
// 極光の調べ：緑と 青と 紫の 光の 帯が ゆっくり 上る
export function auroraFx(x, z) {
  const C = [0x9fe8a8, 0x9fd8ff, 0xc9b3ff];
  for (let k = 0; k < n(24); k++) { const a = k / n(24) * 6.283, d = .9 + (k % 3) * .25; bit(x + Math.sin(a) * d, .2 + (k % 4) * .15, z + Math.cos(a) * d, -Math.cos(a) * .9, 1.5 + (k % 3) * .4, Math.sin(a) * .9, C[k % 3], .13, 1.2, -.3); }
  ring(x, z, .3, 2.2, .6, 0x9fe8a8, .7); ring(x, z, .2, 1.5, .45, 0xc9b3ff, .6); sfx('ready');
}
// 精霊大行進：紫の 輪と 光の 柱
export function marchFx(x, z) {
  ring(x, z, .3, 2.4, .5, 0xc9b3ff, .9);
  for (let k = 0; k < n(10); k++) { const a = k / n(10) * 6.283; bit(x + Math.sin(a) * 1.1, .1, z + Math.cos(a) * 1.1, 0, 3.4, 0, k % 2 ? 0xe6dcff : 0xc9b3ff, .12, .7, 2); }
  sfx('ready');
}
