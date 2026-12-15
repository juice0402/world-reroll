// フィールド：左右 2つの 世界（side 0＝左・1＝右）。地面と かざりの 箱を 片側ごとに InstancedMesh 1つで 描く
// 片側の ようす state：ok（あそべる）→ warn（くずれる 警告・まだ 歩ける）→ fall（落ちる・もう 歩けない）→ gone（ない）→ build（組み上がる）→ ok
// 床の 当たり（歩けるか）は 箱の 動きと べつ（演出の 箱は 落ちても、当たりは state で すぐ 決まる）
import { T, BOX, makeRnd, bounce } from '../engine/core.js';
import { TUNE } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { DECOR } from './data/models.js';
import { ctx } from './state.js';

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
const C = new T.Color(), WARN = new T.Color(0xd8644a), CRACK = new T.Color(0x3b2e26);
const MAT = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .92, metalness: 0 });
const NB = 10;   // 箱 1つの 数字：x y z はば 高さ おく 回り 層 列（中心からの 近さ 0〜1） 乱数
export const F = { W: 32, H: 48, hw: 16, sides: [null, null] };

const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// 片側を 作る（箱の 並びと 通れない マス）
function makeSide(i, dim, seed) {
  const D = DIMS[dim], hw = F.hw, H = F.H, W = F.W, rnd = makeRnd(seed), blocked = new Uint8Array(hw * H);
  const nearC = lx => i === 0 ? lx >= hw - 2 : lx <= 1;   // まん中の 2列は 通れる（左右を 行き来できる）
  const at = (lx, lz) => lx >= 0 && lz >= 0 && lx < hw && lz < H && blocked[lz * hw + lx];
  // 世界は 縦長の 楕円（はば W・たて H の 四角に 入る）。外の マスは 2（地面なし）。rad：楕円の まん中 0 〜 ふち 1
  const cx = lx => (i === 0 ? lx : hw + lx) - W / 2 + .5, cz = lz => lz - H / 2 + .5;
  const rad = (lx, lz) => Math.hypot(cx(lx) / (W / 2), cz(lz) / (H / 2));
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) if (rad(lx, lz) > 1) blocked[lz * hw + lx] = 2;
  // 岩山：3〜5マスの かたまりを 少しだけ（TUNE.mounts こ）。ほかの 岩山・楕円の ふち・まん中の 2列の となりには 置かない
  // ＝かたまりどうしの 間は いつも 1マス 以上 あく → かこまれた 所が できない
  const okCell = (x, z) => {
    if (nearC(x) || x < 0 || z < 0 || x >= hw || z >= H || blocked[z * hw + x]) return false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (at(x + a, z + b)) return false;
    return true;
  };
  const mounts = [];
  for (let tries = 0; mounts.length < TUNE.mounts && tries < 80; tries++) {
    const sx = rnd() * hw | 0, sz = rnd() * H | 0; if (!okCell(sx, sz)) continue;
    const size = TUNE.mountMin + (rnd() * (Math.max(TUNE.mountMin, TUNE.mountMax) - TUNE.mountMin + 1) | 0), cells = [[sx, sz]], own = new Set([sz * hw + sx]);
    for (let k = 0; k < 40 && cells.length < size; k++) {
      const [bx, bz] = cells[rnd() * cells.length | 0], [dx, dz] = D4[rnd() * 4 | 0], nx = bx + dx, nz = bz + dz;
      if (own.has(nz * hw + nx) || !okCell(nx, nz)) continue;
      cells.push([nx, nz]); own.add(nz * hw + nx);
    }
    if (cells.length < TUNE.mountMin) continue;
    for (const [x, z] of cells) blocked[z * hw + x] = 1;
    mounts.push({ cells, own });
  }
  const decos = [];
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) {
    if (blocked[lz * hw + lx]) continue;
    for (const [k, p] of D.deco) if (rnd() < p) { decos.push([lx, lz, k]); break; }
  }
  const B = [];
  const push = (x, y, z, w, h, d, ry, c, layer, near) => B.push(x, y, z, w, h, d, ry, layer, near, rnd(), c);
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) {
    if (blocked[lz * hw + lx] === 2) continue;
    const x = cx(lx), z = cz(lz);
    const near = i === 0 ? lx / (hw - 1) : 1 - lx / (hw - 1);
    const bump = rnd() * .08, depth = .8 + Math.min(1, (1 - rad(lx, lz)) * 4) * 2.4 + rnd() * .5;   // ふちは うすく・まん中は あつい（浮かぶ 島）
    push(x, (bump - .5) / 2, z, 1, .5 + bump, 1, 0, D.top[rnd() * D.top.length | 0], 1, near);
    push(x, -.775, z, 1, .55, 1, 0, D.soil[rnd() * D.soil.length | 0], 0, near);
    const dh = Math.max(.2, depth - .55); push(x, -1.05 - dh / 2, z, 1, dh, 1, 0, D.deep, 0, near);
  }
  const nearOf = lx => i === 0 ? lx / (hw - 1) : 1 - lx / (hw - 1);
  const model = (k, x, z, y0, near) => {
    const ry = (rnd() * 4 | 0) * Math.PI / 2, sc = .9 + rnd() * .22, cs = Math.cos(ry), sn = Math.sin(ry);
    for (const [w, h, d, bx, by, bz, c] of DECOR[k]) push(x + (bx * cs + bz * sn) * sc, y0 + by * sc, z + (-bx * sn + bz * cs) * sc, w * sc, h * sc, d * sc, ry, c, 2, near);
  };
  for (const [lx, lz, k] of decos) model(k, cx(lx), cz(lz), 0, nearOf(lx));
  // 岩山の 形：まん中の マスほど 高い 柱＋上に 小さな 岩＋てっぺんの 色（コケ・雪）。ときどき 上に 木など
  const MT = D.mount, pick = l => l[rnd() * l.length | 0];
  for (const { cells, own } of mounts) {
    const topAt = rnd() < MT.top[1] ? rnd() * cells.length | 0 : -1;
    cells.forEach(([lx, lz], ci) => {
      const x = cx(lx), z = cz(lz), near = nearOf(lx);
      let nb = 0; for (const [dx, dz] of D4) if (own.has((lz + dz) * hw + lx + dx)) nb++;
      const h = 1.1 + nb * .5 + rnd() * .5;
      push(x, h / 2, z, .98, h, .98, 0, pick(MT.rock), 2, near);
      const w2 = .5 + rnd() * .22, h2 = .3 + rnd() * .35, ox = (rnd() - .5) * .35, oz = (rnd() - .5) * .35;
      push(x + ox, h + h2 / 2 - .04, z + oz, w2, h2, w2, 0, pick(MT.rock), 2, near);
      if (MT.cap) { push(x, h - .04, z, 1.02, .12, 1.02, 0, MT.cap, 2, near); push(x + ox, h + h2 - .05, z + oz, w2 + .04, .1, w2 + .04, 0, MT.cap, 2, near); }
      if (ci === topAt) model(MT.top[0], x - ox * .6, z - oz * .6, h, near);
    });
  }
  const n = B.length / 11, a = new Float32Array(n * NB), col = new Float32Array(n * 3);
  for (let j = 0; j < n; j++) {
    for (let q = 0; q < NB; q++) a[j * NB + q] = B[j * 11 + q];
    C.setHex(B[j * 11 + 10]); col[j * 3] = C.r; col[j * 3 + 1] = C.g; col[j * 3 + 2] = C.b;
  }
  const im = new T.InstancedMesh(BOX, MAT, n);
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  for (let j = 0; j < n; j++) { C.setRGB(col[j * 3], col[j * 3 + 1], col[j * 3 + 2]); im.setColorAt(j, C); }
  ctx.scene.add(im);
  return { i, dim, blocked, a, col, n, im, state: 'ok', t: 0, warnSec: 1, shook: false };
}

function setM(s, j, dy, rx, rz, k) {
  const a = s.a, o = j * NB;
  E.set(rx, a[o + 6], rz); Q.setFromEuler(E); P.set(a[o], a[o + 1] + dy, a[o + 2]); S.set(a[o + 3] * k, a[o + 4] * k, a[o + 5] * k);
  M.compose(P, Q, S); s.im.setMatrixAt(j, M);
}
function rest(s) { for (let j = 0; j < s.n; j++) setM(s, j, 0, 0, 0, 1); s.im.instanceMatrix.needsUpdate = true; }
function paint(s) { for (let j = 0; j < s.n; j++) { C.setRGB(s.col[j * 3], s.col[j * 3 + 1], s.col[j * 3 + 2]); s.im.setColorAt(j, C); } s.im.instanceColor.needsUpdate = true; }
function drop(s) { if (!s) return; ctx.scene.remove(s.im); s.im.dispose(); }

// 両側を 作りなおす（はじめ・もう一度）
export function initField(dimL, dimR, seed = 1) {
  drop(F.sides[0]); drop(F.sides[1]);
  F.W = TUNE.fieldW; F.H = TUNE.fieldH; F.hw = F.W / 2;
  F.sides = [makeSide(0, dimL, seed * 7 + 1), makeSide(1, dimR, seed * 7 + 2)];
  for (const s of F.sides) rest(s);
}

// ロール（roll.js から）
export function warnSide(i, sec) { const s = F.sides[i]; s.state = 'warn'; s.t = 0; s.warnSec = sec; }
export function collapseSide(i) { const s = F.sides[i]; s.state = 'fall'; s.t = 0; }
export function rebuildSide(i, dim, seed) {
  drop(F.sides[i]); const s = makeSide(i, dim, seed); s.state = 'build'; s.t = 0; F.sides[i] = s; animate(s, 0);
}

// 毎こま：警告の 点めつ・落ちる・組み上がる
export function updField(dt) { for (const s of F.sides) if (s) { s.t += dt; animate(s, dt); } }
function animate(s, dt) {
  const a = s.a, n = s.n;
  if (s.state === 'warn') {
    const left = Math.max(0, s.warnSec - s.t), k = 1 - left / s.warnSec;
    const blink = (.5 + .5 * Math.sin(s.t * (5 + k * 16))) * (.25 + .4 * k);
    for (let j = 0; j < n; j++) {
      if (a[j * NB + 7] !== 1) continue;
      C.setRGB(s.col[j * 3], s.col[j * 3 + 1], s.col[j * 3 + 2]);
      if (a[j * NB + 9] < k * .45) C.lerp(CRACK, .35 + .25 * k);   // ひびが ふえる
      C.lerp(WARN, blink); s.im.setColorAt(j, C);
    }
    s.im.instanceColor.needsUpdate = true;
    if (left < 2) { const amp = .05 * (1 - left / 2); for (let j = 0; j < n; j++) setM(s, j, Math.sin(s.t * 47 + a[j * NB + 9] * 30) * amp, 0, 0, 1); s.im.instanceMatrix.needsUpdate = true; s.shook = true; }
  } else if (s.state === 'fall') {
    const T0 = TUNE.fallSec * .55;
    for (let j = 0; j < n; j++) {
      const o = j * NB, d = ((1 - a[o + 8]) * .7 + a[o + 9] * .3) * T0 + (a[o + 7] === 2 ? 0 : .05), t = s.t - d;
      if (t <= 0) { setM(s, j, 0, 0, 0, 1); continue; }
      const dy = -12 * t * t - 1.2 * t, sp = (a[o + 9] - .5) * 1.6 * t;
      setM(s, j, dy, sp, sp * .7, Math.max(0, 1 + dy / 9));   // 落ちながら 小さく なって 消える
    }
    s.im.instanceMatrix.needsUpdate = true;
    if (s.t > TUNE.fallSec + .4) { s.state = 'gone'; s.im.visible = false; }
  } else if (s.state === 'build') {
    const span = Math.max(.3, TUNE.buildSec - .45);
    for (let j = 0; j < n; j++) {
      const o = j * NB, d = ((a[o + 7] === 0 ? 0 : a[o + 7] === 1 ? .3 : .62) + (1 - a[o + 8]) * .25 + a[o + 9] * .13) * span, t = (s.t - d) / .45;
      if (t <= 0) setM(s, j, 0, 0, 0, 0); else if (t < 1) setM(s, j, (1 - bounce(t)) * 5, 0, 0, 1); else setM(s, j, 0, 0, 0, 1);
    }
    s.im.instanceMatrix.needsUpdate = true;
    if (s.t > TUNE.buildSec) { s.state = 'ok'; rest(s); }
  } else if (s.shook) { s.shook = false; rest(s); paint(s); }
}

// 当たり
export const sideOf = x => x < 0 ? 0 : 1;
export function walkCell(ix, iz) {
  if (ix < 0 || iz < 0 || ix >= F.W || iz >= F.H) return false;
  const i = ix < F.hw ? 0 : 1, s = F.sides[i];
  if (!s || (s.state !== 'ok' && s.state !== 'warn')) return false;
  return !s.blocked[iz * F.hw + (i === 0 ? ix : ix - F.hw)];
}
export const cellOf = (x, z) => [Math.floor(x + F.W / 2), Math.floor(z + F.H / 2)];
export function walkAt(x, z) { const [ix, iz] = cellOf(x, z); return walkCell(ix, iz); }
// 半径 r の 体が x,z に いられるか（4すみを 見る）
export function free(x, z, r) { return walkAt(x - r, z - r) && walkAt(x + r, z - r) && walkAt(x - r, z + r) && walkAt(x + r, z + r); }
export const sideState = i => F.sides[i] ? F.sides[i].state : 'gone';
export const sideDim = i => F.sides[i] && F.sides[i].dim;

// 片側の あいた マスを 1つ（cond(x,z) が true の 所）
export function randomSpot(i, rnd, cond) {
  for (let k = 0; k < 40; k++) {
    const ix = (i === 0 ? 0 : F.hw) + (rnd() * F.hw | 0), iz = rnd() * F.H | 0;
    if (!walkCell(ix, iz)) continue;
    const x = ix - F.W / 2 + .5, z = iz - F.H / 2 + .5;
    if (!cond || cond(x, z)) return [x, z];
  }
  return null;
}
