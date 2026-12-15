// 見た目の 点検（描かずに たしかめる・指南書 45）：node tools/look.mjs
// ① ホームの 石門の 先頭 35個が めりこまない ② お店を 開け閉めしても 見える 舞台は 1つだけ
// ③ 鍛冶屋の 金づち（12秒＝721フレーム）が 金床の 赤い 鉄の 上面 0.584 に ぴったり 当たる
// 目で 見る 物（火花の 見た目・速さ・面の ちらつき）は tools/shot.py と 実機で
import assert from 'node:assert/strict';
const imp = p => import(new URL('../' + p, import.meta.url).href);
const stub = new Proxy(() => stub, { get: () => stub });
globalThis.document = { createElement: () => ({ getContext: () => stub }) };
const { T } = await imp('engine/core.js');
const { garden } = await imp('game/garden.js');
const p = new T.Group(); garden(p)(true, 2);
const stones = [];
for (let i = 0; i < 35; i++) {
  const m = new T.Matrix4(); p.children[0].children[0].getMatrixAt(i, m);
  const b = m.elements;
  for (const c of stones) assert(![0, 1, 2].every(k => Math.abs(b[12 + k] - c[12 + k]) < (b[k * 5] + c[k * 5]) / 2 - 1e-6), '石門の 石が めりこんでいる');
  stones.push(b);
}
const { forge } = await imp('game/forge.js');
const { g, pg, update } = forge();
const { makeShops } = await imp('game/shop3d.js');
const sc = new T.Scene(), shops = makeShops(sc);
for (const id of ['smith', 'scholar', 'smith', 'jeweler', 'master', null]) {
  shops.show(id); shops.upd(.016, .5);
  assert.equal(sc.children.filter(c => c.visible).length, id ? 1 : 0, 'お店の 舞台が 2つ 見えている');
}
let min = 10, max = -10;
for (let i = 0; i <= 720; i++) {
  update(1 / 60, i / 60); g.updateMatrixWorld(true);
  const m = pg.wg.children[1], pos = m.getWorldPosition(new T.Vector3());
  assert([pos.x, pos.y, pos.z].every(Number.isFinite));
  if (i % 72 === 0) {
    const e = m.matrixWorld.elements, bottom = pos.y - (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) / 2;
    min = Math.min(min, bottom); max = Math.max(max, bottom);
    assert(Math.abs(pos.x + .87) < .24 && Math.abs(pos.z - .94) < .18, '金づちが 金床から はずれた');
  }
}
assert(min > .582 && max < .586, `金づちの 底 ${min.toFixed(4)}〜${max.toFixed(4)}（0.584 に 当たらない）`);
console.log(`見た目の 点検 OK（石門 ${stones.length}・お店 5・金づち 721フレーム 底 ${min.toFixed(3)}〜${max.toFixed(3)}）`);
