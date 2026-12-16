// お店の 舞台（ボクセル）：data/shops.js の stage の 名前 → MORNING の 朝の 舞台（指南書 45）
// 鍛冶屋 forge.js（朝の 工房）・スキル屋 study.js（朝の 書斎）・宝石屋 gemshop.js（朝の 宝石店）・必殺技屋 dojo.js（朝の 稽古場）
// はじめて 開く ときに 作る。動かない 箱は 舞台ごとに InstancedMesh 1つ（batch）・動く 物と 店主は べつ。舞台の ない お店は 店主だけ（新しい お店を 足す とき）
import { T, batch } from '../engine/core.js';
import { buildKeeper, animKeeper } from './keepers.js';
import { forge } from './forge.js';
import { study } from './study.js';
import { gemshop } from './gemshop.js';
import { dojo } from './dojo.js';
import { SHOP_LOOK } from './data/shops.js';
const MORNING = { forge, study, gemshop, dojo };   // 指南書 45 の 朝の 舞台（data/shops.js の stage の 名前 → 作る 関数）

function bare(id) {   // 舞台が まだ ない お店：店主だけ（まん中・ゆっくり 動く）
  const g = new T.Group(), pg = buildKeeper(id); pg.g.position.set(0, 0, -.1); pg.g.scale.setScalar(1.18); g.add(pg.g);
  return { g, pg, fx: {}, update(dt, t) { animKeeper(pg, t, dt); } };
}

// お店の 外がわ（data/shops.js の shell）：うしろの 壁と 床を 画面の はしまで（12/16 しょーくん「お店が 途中で 切れてて 背景が 透けて 見えるから、来店してる 感覚が なくなる」）
function shell(g, [wall, floor, top]) {
  const L = [];
  for (let y = -1, i = 0; y < top - .01; y += .22, i++) L.push([80, Math.min(.22, top - y), .1, 0, y + Math.min(.22, top - y) / 2, -1.82, wall[i & 1]]);
  let i = 0; for (let z = -1.77; z < 7.4; z += .45, i++) L.push([80, .1, .45, 0, -.31, z + .225, floor[i & 1]]);
  for (let y = -.36; y > -16; y -= .125, i++) L.push([80, .125, .1, 0, y - .0625, 7.5, floor[i & 1]]);   // カメラより 手前は 描けないので、床の 前の はしから 下へ 同じ しまを つづける（画面では 床が つづいて 見える）
  batch(L, g);
}
export function makeShops(scene) {
  const S = {}; let cur = null;
  return {
    show(id) {
      if (id && !S[id]) { const mk = MORNING[SHOP_LOOK[id].stage]; S[id] = mk ? mk() : bare(id); if (SHOP_LOOK[id].shell) shell(S[id].g, SHOP_LOOK[id].shell); scene.add(S[id].g); }
      for (const k in S) S[k].g.visible = k === id; cur = id && S[id];
    },
    upd(dt, t) {
      if (!cur) return;
      cur.update(dt, t);   // 舞台が 自分で 動かす（金づちと 火花・本を めくる・石を みがく・突き）
    },
    react() { if (cur) cur.react ? cur.react() : cur.pg.hop = .6; },
    turn() { if (cur && cur.turn) cur.turn(); },   // 46 の 画面の 解放：ぴょんは なしで、その 店らしい 動きを 1回（書斎は 本を めくる）
  };
}
