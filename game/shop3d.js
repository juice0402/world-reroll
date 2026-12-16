// お店の 舞台（ボクセル）：宝石屋の 水晶の 棚と 台・必殺技屋の 訓練場
// はじめて 開く ときに 作る。動かない 箱は 舞台ごとに InstancedMesh 1つ（batch）・動く 物（火・火花・カード）と 店主は べつ
// 鍛冶屋は forge.js（朝の 工房）・スキル屋は study.js（朝の 書斎）＝指南書 45。光と 空気感（指南書 43）：光源に 理由を・箱の 色に 光と 接地の かげを 焼きこむ（bake）・足もとに 短く 淡い かげ（blob）
const radTex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [o, col] of stops) r.addColorStop(o, col); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
let BLOB = null;
function blob(g, x, z, sx, sz, op = .45) {   // 接地の かげ（床の 上に 平たい 板）
  BLOB = BLOB || radTex([[0, 'rgba(20,16,12,1)'], [.55, 'rgba(20,16,12,.6)'], [1, 'rgba(20,16,12,0)']]);
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false, opacity: op })); m.rotation.x = -Math.PI / 2; m.position.set(x, .006, z); m.scale.set(sx, sz, 1); m.renderOrder = 1; g.add(m); return m;
}
// 色の 焼きこみ：光源の 近くは その 色を 少し まぜる・床との さかいと 角は 少し くらく（AO の かわり）
function bake(L, lights, floorY = 0) {
  for (const b of L) {
    const [w, h, , x, y, z] = b; let c = b[6];
    for (const [lx, ly, lz, col, r, k] of lights) { const d = Math.hypot(x - lx, (y - ly) * 1.3, z - lz); if (d < r) c = mix(c, col, k * (1 - d / r) ** 1.5); }
    const low = y - h / 2 - floorY; if (low < .05 && h < 1.5 && y > floorY) c = dark(c, .9 + .1 * Math.min(1, (y - floorY) / .4));   // 床に ふれる 箱の 下
    if (y < floorY && z < -1.05) c = dark(c, .86);   // 壁ぎわの 床
    b[6] = c;
  }
}
import { T, bx, batch, makeRnd } from '../engine/core.js';
import { buildKeeper, animKeeper } from './keepers.js';
import { forge } from './forge.js';
import { study } from './study.js';
import { SHOP_LOOK } from './data/shops.js';
const MORNING = { forge, study };   // 指南書 45 の 朝の 舞台（data/shops.js の stage の 名前 → 作る 関数）
import { dark, mix } from './noise.js';

const glowMat = (c, e) => new T.MeshStandardMaterial({ color: c, emissive: e ?? c, emissiveIntensity: 1, roughness: .7 });

function stage(id) {
  const L = [], rnd = makeRnd(id.length * 31 + 7), r = (a, b) => a + rnd() * (b - a), put = (w, h, d, x, y, z, c) => L.push([w, h, d, x, y, z, c]);
  const g = new T.Group(), fx = {}, pick = (a, n) => a[((n % a.length) + a.length) % a.length];   // マイナスでも 色を えらべる
  const ST = [0xb9b3a6, 0xa9a397, 0xc2bcae, 0x9d978a], WD = [0x8a5a34, 0x7a4e2e, 0x95653c], GR = [0x86b44e, 0x7aa846, 0x92bc56];
  const tiles = (cols, x0, x1, z0, z1, s = .4) => {   // 目地（すきま）の 下に くらい 床を しく（空が すけて 白い 線に ならない）
    put(x1 - x0, .08, z1 - z0, (x0 + x1) / 2, -.09, (z0 + z1) / 2, dark(cols[0], .55));
    for (let x = x0; x < x1 - .01; x += s) for (let z = z0; z < z1 - .01; z += s) put(s - .02, .12, s - .02, x + s / 2, -.06, z + s / 2, pick(cols, Math.round(x / s) * 3 + Math.round(z / s) * 5 + (rnd() * 2 | 0)));
  };
  const bricks = (x0, x1, y0, y1, z, d = .22) => { let row = 0; for (let y = y0; y < y1 - .01; y += .22, row++) for (let x = x0 - (row & 1) * .2; x < x1 - .01; x += .4) { const a = Math.max(x, x0), b = Math.min(x + .4, x1); if (b - a > .05) put(b - a - .02, .2, d, (a + b) / 2, y + .11, z, ST[(row * 3 + Math.round(x * 5)) & 3]); } };
  const plinth = () => { for (let x = -2.4; x < 2.4; x += .4) for (let k = 0; k < 3; k++) put(.38, .16, .3, x + .2, -.2 - k * .17, 1.25, ST[(Math.round(x * 5) + k) & 3]); };
  if (id === 'jeweler') {
    tiles(ST, -2.4, 2.4, -1.4, 1.4); plinth(); for (let z = -1.2; z < 1.2; z += .4) put(.9, .13, .38, 0, -.05, z + .2, z > .3 ? 0x9a2f3a : 0x8a2a34);
    bricks(-2.4, 2.4, 0, .6, -1.4);
    for (const x of [-1.0, 1.0]) for (let y = .6; y < 2.6; y += .22) put(.3, .2, .3, x, y + .11, -1.35, ST[(Math.round(y * 9) + (x > 0 ? 1 : 0)) & 3]);
    for (let k = 0; k < 9; k++) put(.3, .2, .3, -.8 + k * .2, 2.55 + Math.sin(k / 8 * Math.PI) * .35, -1.35, ST[k & 3]);
    // 左の 棚と 水晶
    put(.1, 2.2, .5, -2.25, 1.1, -.95, WD[0]); put(.1, 2.2, .5, -1.25, 1.1, -.95, WD[0]);
    const CR = [[0xa98af0, 0x6a4ad0], [0x6fc0ff, 0x2f80e0], [0xffd86a, 0xd8a020]];
    for (const y of [.5, 1.2, 1.9]) { put(1.0, .06, .5, -1.75, y, -.95, WD[1]); for (let i = 0; i < 4; i++) { const [c, e] = CR[(rnd() * 3) | 0], h = r(.18, .38), m = new T.Mesh(new T.BoxGeometry(.1, h, .1), glowMat(c, e)); m.material.emissiveIntensity = .35; m.position.set(-2.1 + i * .22 + r(-.03, .03), y + h / 2, -.95 + r(-.1, .1)); m.rotation.z = r(-.3, .3); g.add(m); } }
    // 宝箱（左前・ひらいて 水晶）
    put(.7, .32, .46, -1.55, .16, .55, WD[1]); put(.74, .05, .5, -1.55, .3, .55, 0xd9a441); put(.7, .32, .06, -1.55, .5, .32, WD[0]);
    for (let i = 0; i < 5; i++) { const [c, e] = CR[i % 3], m = new T.Mesh(new T.BoxGeometry(.12, r(.15, .3), .12), glowMat(c, e)); m.material.emissiveIntensity = .45; m.position.set(-1.8 + i * .12, .4, .55 + r(-.1, .1)); m.rotation.set(r(-.4, .4), 0, r(-.5, .5)); g.add(m); }
    // 台（前）と 赤い 布・右の 首かざりの 台
    put(1.9, .5, .5, .2, .25, .6, WD[1]); put(2.0, .06, .56, .2, .52, .6, WD[0]); put(1.2, .04, .58, .2, .56, .6, 0x9a2f3a); put(.12, .05, .6, -.4, .58, .6, 0xd9a441); put(.12, .05, .6, .8, .58, .6, 0xd9a441);
    put(.2, .14, .16, .85, .66, .55, 0x5c5f66); put(.06, .14, .06, .85, .78, .55, 0x5c5f66);
    put(.14, .7, .14, 1.7, .35, -.25, WD[0]); put(.36, .14, .3, 1.7, .76, -.25, 0x3a3640); put(.26, .4, .2, 1.7, 1.02, -.25, 0x3a3640); put(.14, .14, .16, 1.7, 1.28, -.25, 0x3a3640);
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; put(.04, .04, .04, 1.7 + Math.cos(a) * .15, 1.1 - Math.sin(a) * .2, -.13, 0xe8c25a); }
    const pend = new T.Mesh(new T.BoxGeometry(.1, .1, .06), glowMat(0x3fa0ff, 0x1f6fd0)); pend.position.set(1.7, .86, -.13); pend.rotation.z = .785; g.add(pend);
  } else {
    tiles(GR, -2.4, 2.4, -1.4, 1.4, .3); plinth(); for (let z = -1.2; z < 1.3; z += .4) put(.6, .13, .36, .1 + Math.sin(z * 3) * .06, -.04, z + .2, ST[(Math.round(z * 5) + 4) & 3]);
    for (const [x0, x1] of [[-2.4, -.9], [.9, 2.4]]) bricks(x0, x1, 0, .9, -1.35, .3);
    for (const x of [-.8, .8]) for (let y = 0; y < 2.2; y += .22) put(.3, .2, .3, x, y + .11, -1.35, ST[(Math.round(y * 9) + (x > 0 ? 1 : 0)) & 3]);
    for (let k = 0; k < 8; k++) put(.3, .2, .3, -.7 + k * .2, 2.2 + Math.sin(k / 7 * Math.PI) * .3, -1.35, ST[k & 3]);
    for (let i = 0; i < 6; i++) { const len = r(.3, .8); put(.06, len, .06, r(-.9, .9), 2.3 - len / 2, -1.18, 0x6a9a3e); }
    // 的（右）
    for (const [x, z] of [[1.35, -.5], [2.0, -.15]]) { put(.08, .9, .08, x, .45, z, WD[0]); const RG = [[.56, 0xc94a3a], [.42, 0xf4f0ea], [.28, 0xc94a3a], [.13, 0xf4f0ea]]; RG.forEach(([s, c], i) => put(s, s, .05, x, 1.0, z + .05 + i * .012, c)); put(.6, .6, .04, x, 1.0, z + .03, WD[1]); }
    // 旗（左・交差した 剣）
    put(.06, 2.2, .06, -1.9, 1.1, -.6, WD[0]); put(.5, .74, .03, -1.6, 1.75, -.6, 0x8e2a36); put(.06, .5, .04, -1.62, 1.75, -.58, 0xe8d9b8); put(.5, .06, .04, -1.6, 2.1, -.58, 0xd9a441);
    // 巻物の 台（右前・金の 光）
    put(.6, .36, .44, 1.25, .18, .65, ST[2]); put(.66, .06, .5, 1.25, .38, .65, ST[0]); put(.46, .12, .3, 1.25, .46, .65, WD[1]); put(.1, .1, .36, 1.0, .5, .65, 0xf2e6c8);
    const burst = new T.Group(); burst.position.set(1.32, .62, .65); g.add(burst); fx.burst = burst; const bm = glowMat(0xffe27a, 0xffb020);
    for (let i = 0; i < 8; i++) { const m = new T.Mesh(new T.BoxGeometry(.04, i & 1 ? .26 : .4, .04), bm); m.rotation.z = i / 8 * Math.PI * 2; m.position.set(Math.sin(-m.rotation.z) * .12, Math.cos(m.rotation.z) * .12 + .08, 0); burst.add(m); }
  }
  const im = batch(L, g); im.receiveShadow = true; im.castShadow = false;   // 動かない 箱は 影を 受けるだけ（自分どうしの 影の しまもようを さける）
  const pg = buildKeeper(id); pg.g.position.set(0, 0, -.1); g.add(pg.g);
  pg.g.scale.setScalar(1.18);   // 店主を 少し 大きく（顔と 衣装が わかる 大きさ・指南書 44）
  blob(g, 0, pg.g.position.z, 1.0, .8, .38);
  return { g, pg, fx, sparkT: [] };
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
      if (id && !S[id]) { const mk = MORNING[SHOP_LOOK[id].stage]; S[id] = mk ? mk() : stage(id); if (SHOP_LOOK[id].shell) shell(S[id].g, SHOP_LOOK[id].shell); scene.add(S[id].g); }
      for (const k in S) S[k].g.visible = k === id; cur = id && S[id];
    },
    upd(dt, t) {
      if (!cur) return;
      if (cur.update) { cur.update(dt, t); return; }   // 鍛冶屋と スキル屋は 自分で 動かす（金づちと 火花・本を めくる）
      const { pg, fx } = cur; animKeeper(pg, t, dt);
      if (fx.burst) { fx.burst.rotation.z = t * .5; fx.burst.scale.setScalar(1 + Math.sin(t * 3) * .12); }
    },
    react() { if (cur) cur.react ? cur.react() : cur.pg.hop = .6; },
  };
}
