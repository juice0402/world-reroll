// 草むら：風で そよぐ・主人公や 敵が 通ると 押されて ゆれる・剣や 大きな 衝撃で 切れる（TUNE.regrow 秒で 生えなおす）・花は 花びらが 舞う
// 世界ごとの 草は data/dims.js の flora。片側が 作りかわったら その側の 草も 作りなおす（くずれる 側は いっしょに 落ちる・組み上がる 側は あとから 生える）
// 描くのは 見えている あたりだけ（むれ描き 2つ・影なし）。押される 強さは マスごとの 表（毎こま うすれる）
import { makeRnd } from '../engine/core.js';
import { createSwarm } from '../engine/swarm.js';
import { DIMS } from './data/dims.js';
import { TUNE } from './data/tune.js';
import { BLADE, FLOWER } from './data/models.js';
import { F } from './field.js';
import { foes } from './enemies.js';
import { bit } from './bits.js';
import { ctx } from './state.js';

const SIDE = [null, null], LIST = [[], []];
let swB = null, swF = null, PX = null, PZ = null, CELL = null, gw = 0, gh = 0;
const PALS = new Map(), pal = (a, b, h) => { const k = a + ',' + b + ',' + h; let p = PALS.get(k); if (!p) PALS.set(k, p = { a, b, h, w: 0xfff2b0 }); return p; };

export function makeGrass() {
  swB = createSwarm(ctx.scene, BLADE, 2600, { shadow: false });
  swF = createSwarm(ctx.scene, FLOWER, 320, { shadow: false });
}
export function clearGrass() { SIDE[0] = SIDE[1] = null; LIST[0] = []; LIST[1] = []; CELL = null; }

// 片側の 草を 作る（同じ シードなら 同じ 草＝ペアでも そろう）
function grow(i, s) {
  const D = DIMS[s.dim], fl = D.flora, r = makeRnd(s.seed * 3 + 11), L = [];
  if (fl) for (let iz = 0; iz < F.H; iz++) for (let ix = 0; ix < F.W; ix++) {
    if ((ix < F.split[iz] ? 0 : 1) !== i || s.blocked[iz * F.W + ix]) continue;
    const cx = ix - F.W / 2 + .5, cz = iz - F.H / 2 + .5, u = r();
    if (u < fl.fl && fl.fc.length) L.push({ f: 1, x: cx + (r() - .5) * .6, z: cz + (r() - .5) * .6, lx: 0, lz: 0, h: .9 + r() * .3, pal: pal(0x5f8f3e, 0, fl.fc[r() * fl.fc.length | 0]), cut: 0, bx: 0, bz: 0, puff: 0, d: r() });
    else if (u < fl.fl + fl.p) {
      const n = fl.n[0] + (r() * (fl.n[1] - fl.n[0] + 1) | 0), c = fl.c[r() * fl.c.length | 0], ox = cx + (r() - .5) * .5, oz = cz + (r() - .5) * .5;
      for (let k = 0; k < n; k++) { const a = r() * 6.28, d = .06 + r() * .14; L.push({ f: 0, x: ox + Math.cos(a) * d, z: oz + Math.sin(a) * d, lx: Math.cos(a) * .38, lz: Math.sin(a) * .38, h: .75 + r() * .6, pal: pal(c[0], c[1], 0), cut: 0, bx: 0, bz: 0, puff: 0, d: r() }); }
    }
  }
  SIDE[i] = s; LIST[i] = L; index();
}
// マスごとの 草の 番号（切る ときに 近くだけ 見る）
function index() {
  if (gw !== F.W || gh !== F.H) { gw = F.W; gh = F.H; PX = new Float32Array(gw * gh); PZ = new Float32Array(gw * gh); }
  CELL = new Map();
  for (const L of LIST) for (const p of L) { const k = Math.floor(p.z + F.H / 2) * F.W + Math.floor(p.x + F.W / 2); let a = CELL.get(k); if (!a) CELL.set(k, a = []); a.push(p); }
}
function near(x, z, r, fn) {
  if (!CELL) return;
  for (let iz = Math.floor(z - r + F.H / 2); iz <= Math.floor(z + r + F.H / 2); iz++) for (let ix = Math.floor(x - r + F.W / 2); ix <= Math.floor(x + r + F.W / 2); ix++) {
    const a = CELL.get(iz * F.W + ix); if (a) for (const p of a) if (Math.hypot(p.x - x, p.z - z) <= r) fn(p);
  }
}

// 切る（剣の 扇・大きな 衝撃）。切れた 草は 先が 飛ぶ
let clip = 0;
function cut(p) {
  if (p.cut > ctx.t) return; p.cut = ctx.t + TUNE.regrow;   // 生えなおす 時こく（戦いの 時間・遠くに いても すすむ）
  if (clip-- <= 0) return;
  const c = p.f ? p.pal.h : p.pal.b, a = Math.random() * 6.3;
  bit(p.x, .32, p.z, Math.sin(a) * 1.8, 2 + Math.random() * 1.5, Math.cos(a) * 1.8, c, p.f ? .09 : .07, .55, 12);
  if (p.f) for (let k = 0; k < 3; k++) bit(p.x, .35, p.z, (Math.random() - .5) * 2, 1.5 + Math.random(), (Math.random() - .5) * 2, c, .07, .9, 3);
}
export function cutArc(x, z, r, aim, half) {
  clip = 14;
  near(x, z, r, p => { let a = Math.atan2(p.x - x, p.z - z) - aim; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; if (Math.abs(a) <= half) cut(p); });
}
export function cutCircle(x, z, r) { clip = 18; near(x, z, r, cut); }
// 押す（歩く・衝撃）：マスの 表に 外向きの 強さ
function push(x, z, r, k) {
  if (!PX) return;
  for (let iz = Math.floor(z - r + F.H / 2); iz <= Math.floor(z + r + F.H / 2); iz++) for (let ix = Math.floor(x - r + F.W / 2); ix <= Math.floor(x + r + F.W / 2); ix++) {
    if (ix < 0 || iz < 0 || ix >= gw || iz >= gh) continue;
    const dx = ix - F.W / 2 + .5 - x, dz = iz - F.H / 2 + .5 - z, d = Math.hypot(dx, dz); if (d > r) continue;
    const w = (1 - d / r) * k / Math.max(.25, d), c = iz * gw + ix; PX[c] += dx * w; PZ[c] += dz * w;
  }
}
export const blast = (x, z, r) => push(x, z, r + .5, 1.6);

export function updGrass(dt) {
  for (let i = 0; i < 2; i++) if (F.sides[i] && F.sides[i] !== SIDE[i]) grow(i, F.sides[i]);
  if (!PX) return;
  const fade = Math.exp(-dt * 5); for (let c = 0; c < PX.length; c++) { PX[c] *= fade; PZ[c] *= fade; }
  const P = ctx.P, x0 = P.pos.x - 11, x1 = P.pos.x + 11, z0 = P.pos.z - 18, z1 = P.pos.z + 13, kk = Math.min(1, dt * 12);
  if (!P.down) push(P.pos.x, P.pos.z, .95, P.moving ? 1.1 : .5);
  for (const e of foes) if (!e.fall && e.drop <= 0 && e.x > x0 && e.x < x1 && e.z > z0 && e.z < z1) push(e.x, e.z, .7, .6);
  const t = ctx.t, wind = TUNE.wind * .14;
  swB.begin(); swF.begin();
  for (let i = 0; i < 2; i++) {
    const s = SIDE[i]; if (!s || s.state === 'gone') continue;
    let grow = 1, fallT = -1;
    if (s.state === 'build') grow = Math.max(0, Math.min(1, (s.t - TUNE.buildSec * .55) / .45));
    else if (s.state === 'fall') fallT = s.t;
    for (const p of LIST[i]) {
      if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue;
      let y = 0, h = p.h * grow;
      if (fallT >= 0) { const tt = fallT - p.d * TUNE.fallSec * .7; if (tt > 0) { y = -11 * tt * tt; if (y < -8) continue; } }
      const left = p.cut - t; if (left > 0) h *= left > 1 ? .3 : .3 + (1 - left) * .7;
      if (h <= .02) continue;
      const c = Math.floor(p.z + F.H / 2) * gw + Math.floor(p.x + F.W / 2), px = PX[c] || 0, pz = PZ[c] || 0, L = Math.hypot(px, pz), m = L > 1 ? 1 / L : 1;
      const w = wind * (Math.sin(t * 1.6 + p.x * .55 + p.z * .35) * .6 + Math.sin(t * 2.7 + p.x * 1.3 + p.d * 5) * .4);
      p.bx += (px * m + w - p.bx) * kk; p.bz += (pz * m * .6 - p.bz) * kk;
      if (p.f && L > .5 && (p.puff -= dt) <= 0 && Math.random() < .5) { p.puff = 1.4; bit(p.x, .36, p.z, (Math.random() - .5) * .8, .9, (Math.random() - .5) * .8, p.pal.h, .06, 1.1, 1.2); }
      else if (p.f) p.puff -= dt;
      (p.f ? swF : swB).put(p.x, y + .02, p.z, 0, 1, h, 1, p.pal, 0, p.bz * .85 + p.lz, -p.bx * .85 - p.lx);   // 向きは そろえる（曲がる 向きが 世界の 向きの まま）・草むらの 1本ずつは 外へ 少し ひらく（lx・lz）
    }
  }
  swB.end(); swF.end();
}
