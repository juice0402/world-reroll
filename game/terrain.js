// 地形づくり：片側の 箱の 並びと 通れない マス（field.js が 描く・動かす）
// 1マスを res × res の 小さな ボクセルに わける（TUNE.res：1・2・4）。歩けるかは 1マス ごと
// 地面の 色は 大きな まだら（ノイズ）で まぜる＝市松もように ならない。ふちは 小さな ボクセルで 丸く・下は 浮かぶ 島
import { makeRnd } from '../engine/core.js';
import { TUNE } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { DECOR } from './data/models.js';

const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// なめらかな ノイズ（0〜1）
const hash = (x, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// 戻り値：blocked（0 歩ける・1 岩山・2 地面なし）と B（箱 1つ 11こ：x y z はば 高さ おく 回り 層 近さ 乱数 色）
export function buildSide(i, dim, seed, W, H) {
  const D = DIMS[dim], hw = W / 2, rnd = makeRnd(seed), blocked = new Uint8Array(hw * H);
  const r = Math.max(1, TUNE.res | 0), s = 1 / r, sd = seed % 9973;
  const nearC = lx => i === 0 ? lx >= hw - 2 : lx <= 1;   // まん中の 2列は 通れる（左右を 行き来できる）
  const at = (lx, lz) => lx >= 0 && lz >= 0 && lx < hw && lz < H && blocked[lz * hw + lx];
  const cx = lx => (i === 0 ? lx : hw + lx) - W / 2 + .5, cz = lz => lz - H / 2 + .5;
  const radP = (x, z) => Math.hypot(x / (W / 2), z / (H / 2));   // 楕円の まん中 0 〜 ふち 1
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) if (radP(cx(lx), cz(lz)) > 1) blocked[lz * hw + lx] = 2;

  // 岩山：3〜5マスの かたまりを 少しだけ。ほかの 岩山・ふち・まん中の 2列の となりには 置かない＝かこまれた 所が できない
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
  const nearMt = (lx, lz) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (at(lx + a, lz + b) === 1) return true; return false; };
  // 岩山からの きょりで 少し くらく（かげ・ふちに むかって なめらかに 明るく）
  const mtShade = (lx, lz, x, z) => {
    let d = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (at(lx + a, lz + b) === 1) {
      const mx = cx(lx + a), mz = cz(lz + b), ex = Math.max(0, Math.abs(x - mx) - .5), ez = Math.max(0, Math.abs(z - mz) - .5);
      d = Math.min(d, Math.hypot(ex, ez));
    }
    return 1 - .16 * Math.max(0, 1 - d / .9);
  };

  const B = [], near = x => 1 - Math.abs(x) / (W / 2);
  const push = (x, y, z, w, h, d, ry, c, layer) => B.push(x, y, z, w, h, d, ry, layer, near(x), rnd(), c);
  const pal = (l, x, z, k) => l[Math.min(l.length - 1, Math.floor((noise(x * .22, z * .22, sd + k) * .7 + noise(x * .8, z * .8, sd + k + 5) * .3) * l.length * 1.15) % l.length)];
  const depthAt = (x, z) => .55 + Math.min(1, (1 - radP(x, z)) * 4) * 2.6 + noise(x * .5, z * .5, sd + 9) * .6;   // ふちは うすく・まん中は あつい

  // 地面（上は 小さな ボクセル・まわりの 土は ふちだけ 小さく）
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) {
    const b = blocked[lz * hw + lx]; if (b === 2) continue;
    const x0 = cx(lx) - .5, z0 = cz(lz) - .5;
    let edge = false;
    for (const [dx, dz] of D4) { const nx = lx + dx, nz = lz + dz; if (nz < 0 || nz >= H || (nx >= 0 && nx < hw && blocked[nz * hw + nx] === 2) || (i === 0 ? nx < 0 : nx >= hw)) edge = true; }
    const shade = b !== 1 && nearMt(lx, lz);   // 岩山の そばは 少し くらく（かげ）
    for (let u = 0; u < r; u++) for (let v = 0; v < r; v++) {
      const x = x0 + (u + .5) * s, z = z0 + (v + .5) * s;
      if (edge && r > 1 && radP(x, z) > 1) continue;
      const rel = r > 1 ? noise(x * .7, z * .7, sd + 3) * .07 + rnd() * .035 : rnd() * .08;   // ほんの 少しの でこぼこ（光と かげの きめ）
      let c = pal(D.top, x, z, 1); if (shade) c = dark(c, mtShade(lx, lz, x, z));
      push(x, (rel - .5) / 2, z, s, .5 + rel, s, 0, c, 1);
      if (edge || r === 1) { const dp = depthAt(x, z); push(x, -.5 - .25, z, s, .5, s, 0, pal(D.soil, x, z, 2), 0); push(x, -1 - (dp - .5) / 2, z, s, Math.max(.2, dp - .5), s, 0, D.deep, 0); }
    }
    if (!edge && r > 1) { const x = cx(lx), z = cz(lz), dp = depthAt(x, z); push(x, -.75, z, 1, .5, 1, 0, pal(D.soil, x, z, 2), 0); push(x, -1 - (dp - .5) / 2, z, 1, Math.max(.2, dp - .5), 1, 0, D.deep, 0); }
  }

  // 通れる かざり（花・草・小石）
  const model = (k, x, z, y0) => {
    const ry = (rnd() * 4 | 0) * Math.PI / 2, sc = .9 + rnd() * .22, cs = Math.cos(ry), sn = Math.sin(ry);
    for (const [w, h, d, bx, by, bz, c] of DECOR[k]) push(x + (bx * cs + bz * sn) * sc, y0 + by * sc, z + (-bx * sn + bz * cs) * sc, w * sc, h * sc, d * sc, ry, c, 2);
  };
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) {
    if (blocked[lz * hw + lx]) continue;
    for (const [k, p] of D.deco) if (rnd() < p * (r > 1 ? 1.6 : 1)) { model(k, cx(lx) + (rnd() - .5) * .4, cz(lz) + (rnd() - .5) * .4, .05); break; }
  }

  // 岩山：小さな ボクセルの 柱。ふちから 内へ 高く（段々の 山）・下は こい 岩・上は 岩・てっぺんは コケや雪
  const MT = D.mount;
  for (const { cells, own } of mounts) {
    const mem = new Map();   // 小さな マス → ふちからの きょり
    for (const [lx, lz] of cells) for (let u = 0; u < r; u++) for (let v = 0; v < r; v++) mem.set(((lz * r + v) << 12) | (lx * r + u), 0);
    const q = [];
    for (const k of mem.keys()) { const gx = k & 4095, gz = k >> 12; if (D4.some(([dx, dz]) => !mem.has(((gz + dz) << 12) | (gx + dx)))) { mem.set(k, 1); q.push(k); } }
    for (let h = 0; h < q.length; h++) { const k = q[h], gx = k & 4095, gz = k >> 12, d = mem.get(k); for (const [dx, dz] of D4) { const n = ((gz + dz) << 12) | (gx + dx); if (mem.get(n) === 0) { mem.set(n, d + 1); q.push(n); } } }
    let top = null, topH = 0;
    for (const [k, d] of mem) {
      const gx = k & 4095, gz = k >> 12, x = cx(0) - .5 + (gx + .5) * s, z = -H / 2 + (gz + .5) * s;
      const hRaw = .55 + d * s * 1.15 + noise(x * 1.3, z * 1.3, sd + 11) * .45, h = Math.max(s, Math.round(hRaw / s) * s);
      const lo = Math.max(s, Math.round(h * .45 / s) * s);
      push(x, lo / 2, z, s, lo, s, 0, dark(pal(MT.rock, x, z, 4), .82), 2);
      if (h - lo > s) push(x, lo + (h - lo - s) / 2, z, s, h - lo - s, s, 0, pal(MT.rock, x, z, 5), 2);
      push(x, h - s / 2, z, s, s, s, 0, MT.cap || pal(MT.rock, x, z, 6), 2);
      if (h > topH) { topH = h; top = [x, z]; }
    }
    if (top && rnd() < MT.top[1]) model(MT.top[0], top[0], top[1], topH);
  }
  return { blocked, B };
}
// 色を くらく
function dark(c, k) { return (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k); }
