// 地形づくり：片側の 箱の 並びと 通れない マス（field.js が 描く・動かす）
// 1マスを res × res の 小さな ボクセルに わける（TUNE.res）。歩けるかは 1マス ごと
// 島の 形は 縦長の 楕円を でこぼこに（ところどころ 欠ける・ふちの 外に かけらが 浮かぶ）
// 左右の さかいは まっすぐ ではない：split[行] より 左が 左側（field.js の makeSplit）。並びは はば W の まま（相手側の マスは OTHER）
// コースの 表情：上（北）に 小高い 山・下（南）に 池と 奈落へ 落ちる 滝（世界ごとの 色と かざり・dims.js の hill と water）
import { makeRnd } from '../engine/core.js';
import { TUNE } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { COURSES, landmark } from './data/battleCourse.js';
import { DECOR } from './data/models.js';
import { noise, dark, mix } from './noise.js';

const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// マスの 種類：0 地面（歩ける） 1 岩山 2 島の 外 3 池 4 山（北） 5 相手側の 地面。歩けるのは 0 だけ
export const K = { GROUND: 0, MOUNT: 1, OUT: 2, WATER: 3, HILL: 4, OTHER: 5 };

export function buildSide(i, dim, seed, W, H, split, res = TUNE.res) {
  const D = DIMS[dim], HW = W / 2, hw = W, rnd = makeRnd(seed), kind = new Uint8Array(W * H);   // hw：並びの はば（= W）
  const r = Math.max(1, res | 0), s = 1 / r, sd = seed % 9973;
  const own = (lx, lz) => i === 0 ? lx < split[lz] : lx >= split[lz];
  const nearC = (lx, lz) => i === 0 ? lx >= split[lz] - 2 : lx <= split[lz] + 1;   // さかいの 2列は 地面のまま（左右を 行き来できる）
  const near3 = (lx, lz) => i === 0 ? lx >= split[lz] - 3 : lx <= split[lz] + 2;
  const at = (lx, lz) => lx >= 0 && lz >= 0 && lx < hw && lz < H ? kind[lz * hw + lx] : K.OUT;
  const cx = lx => lx - W / 2 + .5, cz = lz => lz - H / 2 + .5;
  const radP = (x, z) => Math.hypot(x / (W / 2), z / (H / 2));
  // でこぼこの ふち：ゆるい 波＋ノイズ＋ところどころ 欠ける
  const p1 = rnd() * 6.28, p2 = rnd() * 6.28;
  const edgeR = (x, z) => { const th = Math.atan2(z / (H / 2), x / (W / 2)); return .975 + .03 * Math.sin(3 * th + p1) + .025 * Math.sin(7 * th + p2) + (noise(x * .2, z * .2, sd + 21) - .5) * .1 - Math.max(0, noise(x * .5, z * .5, sd + 23) - .64) * .35; };
  const inside = (x, z) => radP(x, z) <= edgeR(x, z);
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) kind[lz * hw + lx] = !inside(cx(lx), cz(lz)) ? K.OUT : own(lx, lz) ? K.GROUND : K.OTHER;
  const colTop = lx => { for (let lz = 0; lz < H; lz++) if (kind[lz * hw + lx] === K.GROUND) return lz; return H >> 1; };
  const colBot = lx => { for (let lz = H - 1; lz >= 0; lz--) if (kind[lz * hw + lx] === K.GROUND) return lz; return H >> 1; };
  const mid = i === 0 ? (HW - 3) / 2 : W - (HW - 3) / 2 - 1;   // 片側の まん中の 列（さかいの 2列を さけた はばの）
  const blob = (k, lxC, lzC, rx, rz, salt) => {
    for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) {
      if (kind[lz * hw + lx] !== K.GROUND || near3(lx, lz)) continue;
      const e = ((lx - lxC) / rx) ** 2 + ((lz - lzC) / rz) ** 2 + (noise(lx * .45, lz * .45, sd + salt) - .5) * .7;
      if (e <= 1) kind[lz * hw + lx] = k;
    }
  };
  // 北の 小高い 山・南の 池（池は 南の ふちに つながる＝滝に なる）
  const hx = mid + (rnd() - .5) * 4; blob(K.HILL, hx, colTop(Math.round(hx)) + 2.2, 3.6 + rnd() * 1.8, 2.6 + rnd() * 1.2, 31);
  const px = mid + (rnd() - .5) * 4; blob(K.WATER, px, colBot(Math.round(px)) - 1.2, 2.3 + rnd() * .9, 1.7 + rnd() * .6, 37);

  // 岩山：3〜5マスの かたまりを 少しだけ。ほかの ものと ふちと まん中の 2列の となりには 置かない
  const okCell = (x, z) => {
    if (x < 0 || z < 0 || x >= hw || z >= H || nearC(x, z) || kind[z * hw + x]) return false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (at(x + a, z + b)) return false;
    return true;
  };
  // 道沿いの目印も岩山と同じ判定。境界の避難路・水辺・島の縁を空ける
  const [tint, width, pattern] = COURSES[dim], marks = [], dir = i ? 1 : -1;
  const roll = makeRnd(seed ^ 0x796a), phase = roll() * 6.28;
  const track = z => 4.1 + 1.4 * Math.sin(z * .38 + phase) + .6 * Math.sin(z * .7);
  for (const [j,offset] of TUNE.courseRows.entries()) {
    const row = Math.floor(H * offset) + Math.floor(roll() * 3) - 1;
    const bend = j % 2 ? 2 + Math.floor(roll()*3) : 0;
    const col = HW - (i ? 0 : 1) + dir * Math.max(Math.floor(track(cz(row))) + bend, dir*(split[row]-HW) + 3);
    const flip = roll() < .5 ? -1 : 1, cluster = [];
    for (const [a,b] of pattern) {
      const x = col + dir*a, z = row+b*flip;
      if (near3(x,z) || !okCell(x,z)) continue;
      if ((a || b) && roll() < .32) continue;
      cluster.push([x,z,a===0 && b===0,roll()]);
    }
    for (const [x,z] of cluster) kind[z*hw+x] = K.MOUNT;
    marks.push(...cluster);
  }
  const mounts = [];
  for (let tries = 0; mounts.length < TUNE.mounts && tries < 80; tries++) {
    const sx = (i === 0 ? 0 : HW - 3) + (rnd() * (HW + 3) | 0), sz = rnd() * H | 0; if (!okCell(sx, sz)) continue;
    const size = TUNE.mountMin + (rnd() * (Math.max(TUNE.mountMin, TUNE.mountMax) - TUNE.mountMin + 1) | 0), cells = [[sx, sz]], own = new Set([sz * hw + sx]);
    for (let k = 0; k < 40 && cells.length < size; k++) {
      const [bx, bz] = cells[rnd() * cells.length | 0], [dx, dz] = D4[rnd() * 4 | 0], nx = bx + dx, nz = bz + dz;
      if (own.has(nz * hw + nx) || !okCell(nx, nz)) continue;
      cells.push([nx, nz]); own.add(nz * hw + nx);
    }
    if (cells.length < TUNE.mountMin) continue;
    for (const [x, z] of cells) kind[z * hw + x] = K.MOUNT;
    mounts.push({ cells, own });
  }
  // 石の アーチ（草原・設定画 07）：柱 2本〔通れない〕と 上の 梁。あいだの マスは くぐれる
  const arches = [];
  for (let n = 0, tries = 0; D.arch && n < D.arch.n && tries < 60; tries++) {
    const ax = (i === 0 ? 1 : HW) + (rnd() * (HW - 6) | 0), az = 6 + (rnd() * (H - 12) | 0);
    if (![0, 1, 2].every(d => okCell(ax + d, az))) continue;
    kind[az * hw + ax] = K.MOUNT; kind[az * hw + ax + 2] = K.MOUNT; arches.push([ax, az]); n++;
  }
  // まん中から 行けない 地面は 山に する（とじこめられた 所を のこさない）
  const seen = new Uint8Array(hw * H), q = [];
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) if (nearC(lx, lz) && kind[lz * hw + lx] === K.GROUND && Math.abs(lz - H / 2) < H * .3) { seen[lz * hw + lx] = 1; q.push(lz * hw + lx); }
  for (let h = 0; h < q.length; h++) {
    const k = q[h], lx = k % hw, lz = (k / hw) | 0;
    for (const [dx, dz] of D4) { const nx = lx + dx, nz = lz + dz; if (nx < 0 || nz < 0 || nx >= hw || nz >= H) continue; const n = nz * hw + nx; if (!seen[n] && kind[n] === K.GROUND) { seen[n] = 1; q.push(n); } }
  }
  for (let k = 0; k < hw * H; k++) if (kind[k] === K.GROUND && !seen[k]) kind[k] = K.HILL;

  // ここから 箱
  const B = [], near = x => Math.max(0, 1 - Math.abs(x) / (W / 2));
  const push = (x, y, z, w, h, d, ry, c, layer) => B.push(x, y, z, w, h, d, ry, layer, near(x), rnd(), c);
  const pal = (l, x, z, k) => l[Math.min(l.length - 1, Math.floor((noise(x * .22, z * .22, sd + k) * .7 + noise(x * .8, z * .8, sd + k + 5) * .3) * l.length * 1.15) % l.length)];
  const depthAt = (x, z) => .55 + Math.min(1, (1 - radP(x, z) / edgeR(x, z)) * 4) * 2.6 + noise(x * .5, z * .5, sd + 9) * .6;   // ふちは うすく・まん中は あつい
  const shadeAt = (lx, lz, x, z) => {   // 岩山と 山の そばは なめらかに くらく
    let d = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const t = at(lx + a, lz + b); if (t === K.MOUNT || t === K.HILL) { const ex = Math.max(0, Math.abs(x - cx(lx + a)) - .5), ez = Math.max(0, Math.abs(z - cz(lz + b)) - .5); d = Math.min(d, Math.hypot(ex, ez)); } }
    return 1 - .16 * Math.max(0, 1 - d / .9);
  };
  const wetAt = (lx, lz, x, z) => {   // 池の ほとりは しめった 色
    let d = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (at(lx + a, lz + b) === K.WATER) { const ex = Math.max(0, Math.abs(x - cx(lx + a)) - .5), ez = Math.max(0, Math.abs(z - cz(lz + b)) - .5); d = Math.min(d, Math.hypot(ex, ez)); }
    return Math.max(0, 1 - d / .8);
  };
  const W8 = D.water, falls = [], ponds = [];
  // 島の ふち（設定画 07）：厚みの ある 石レンガ（段ごとに ずれる）と たれる つた（氷原は 雪）
  const RM = D.rim, BR = .22;
  const rimAt = (x, z) => !inside(x + s, z) || !inside(x - s, z) || !inside(x, z + s) || !inside(x, z - s);
  function wall(x, z, dp) {
    for (let j = 0; j < 4; j++) {
      const id = Math.floor((x * .9 + z * .9) / .62 + (j % 2) * .5), h = noise(id * 3.1, j * 7.3, sd + 61), w = s * (.97 + h * .06);
      push(x, -.5 - BR * (j + .5), z, w, BR - .012, w, 0, RM.brick[Math.floor(h * RM.brick.length * .999)], 0);
    }
    const bot = -.5 - BR * 4; if (dp + .5 > -bot + .1) push(x, (bot - .5 - dp) / 2, z, s * .94, .5 + dp + bot, s * .94, 0, D.deep, 0);
    if (RM.vine && noise(x * .9, z * .9, sd + 63) > 1 - RM.p) {   // つた：上から たれる・長さは いろいろ
      const len = .25 + noise(x * 2.1, z * 2.1, sd + 65) * .75, c = RM.vine[Math.floor(noise(x * 3, z * 3, sd + 67) * RM.vine.length * .999)];
      push(x, -.5 - len / 2 + .02, z, s * 1.06, len, s * 1.06, 0, c, 0);
      if (len > .5) push(x, -.5 - len + .04, z, s * 1.12, .1, s * 1.12, 0, mix(c, 0xffffff, .15), 0);
    }
  }

  // 地面と 池（上は 小さな ボクセル・土は ふちだけ 小さく）
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) {
    const k = kind[lz * hw + lx]; if (k === K.OUT || k === K.OTHER) continue;
    const x0 = cx(lx) - .5, z0 = cz(lz) - .5;
    let edge = false;
    for (const [dx, dz] of D4) if (at(lx + dx, lz + dz) === K.OUT) edge = true;
    for (let u = 0; u < r; u++) for (let v = 0; v < r; v++) {
      const x = x0 + (u + .5) * s, z = z0 + (v + .5) * s;
      if (edge && !inside(x, z)) continue;
      if (k === K.WATER) {
        push(x, -.32, z, s, .36, s, 0, pal(W8.c, x, z, 7), 1);
        if (!inside(x, z + s)) { falls.push([x, z + s / 2, s]); fallColumn(x, z + s / 2); }   // ふちに 来たら 滝
        if (u === 0 && v === 0) ponds.push([cx(lx), cz(lz)]);
      } else {
        const rel = r > 1 ? noise(x * .7, z * .7, sd + 3) * .07 + rnd() * .035 : rnd() * .08;
        let c = pal(D.top, x, z, 1), rl = rel; c = dark(c, shadeAt(lx, lz, x, z)); const wt = wetAt(lx, lz, x, z); if (wt > 0) c = mix(c, D.bank, wt * .75);
        if (D.ripple) { const q = (x * .8 + z * .45) * D.ripple.k + noise(x * .3, z * .3, sd + 51) * 1.4; const fq = q - Math.floor(q); if (fq < .22) c = mix(c, D.ripple.c, D.ripple.a); else if (fq < .36) c = mix(c, 0xfff4dc, D.ripple.a * .3); }   // 砂の ななめの さざ波（うすい かげの すじと 日の あたる すじ・見やすさ優先で うすく）
        // 歩ける道。火山・星空・結晶には枝分かれする細い鉱脈
        const dist = Math.abs(dir*x - track(z)), wear = noise(x*.91,z*.91,sd+71);
        const vein = width < .5 && Math.abs(dir*x - 7 + 2*Math.sin(z*.63 + phase)) < width*.8;
        if (dist < width + (wear-.5)*.78 || vein) c = mix(c,tint,(width < .5 ? .68 : .43) * (.5 + wear*.66));
        push(x, (rl - .5) / 2, z, s, .5 + rl, s, 0, c, 1);
      }
      if (edge || r === 1) { const dp = depthAt(x, z); if (RM && rimAt(x, z)) wall(x, z, dp); else { push(x, -.75, z, s, .5, s, 0, pal(D.soil, x, z, 2), 0); push(x, -1 - (dp - .5) / 2, z, s, Math.max(.2, dp - .5), s, 0, D.deep, 0); } }
    }
    if (!edge && r > 1) { const x = cx(lx), z = cz(lz), dp = depthAt(x, z); push(x, -.75, z, 1, .5, 1, 0, pal(D.soil, x, z, 2), 0); push(x, -1 - (dp - .5) / 2, z, 1, Math.max(.2, dp - .5), 1, 0, D.deep, 0); }
  }
  // 滝：池の ふちから 奈落へ（下ほど 白く 細く・ところどころ とぎれる）
  function fallColumn(x, z) {
    const len = 6 + rnd() * 3;
    for (let y = -.14, n = 0; y > -len; y -= .5, n++) {
      const t = -y / len; if (n > 2 && rnd() < .12) continue;
      push(x + (rnd() - .5) * .06, y - .25, z + .12 + t * .5, s * (1 - t * .35), .5, s * .7, 0, mix(W8.fall, 0xffffff, t * .7), 2);
    }
  }

  // 浮かぶ かけら（ふちの 外・ところどころ）
  for (let n = 0; n < 6; n++) {
    const th = (i === 0 ? Math.PI / 2 : -Math.PI / 2) + (rnd() - .5) * Math.PI * .95, R0 = .99, out = 1.2 + rnd() * 2.6;
    const ex = Math.cos(th) * W / 2 * R0, ez = Math.sin(th) * H / 2 * R0;
    const fx = ex + Math.cos(th) * out, fz = ez + Math.sin(th) * out, y0 = -.3 - rnd() * 2.4, m = 2 + (rnd() * 5 | 0);
    for (let k = 0; k < m; k++) {
      const x = fx + ((rnd() * 3 | 0) - 1) * s, z = fz + ((rnd() * 3 | 0) - 1) * s, th2 = .25 + rnd() * .4;
      push(x, y0 - th2 / 2, z, s, th2, s, 0, pal(D.top, x, z, 1), 2); push(x, y0 - th2 - .3, z, s * .9, .6, s * .9, 0, pal(D.soil, x, z, 2), 2);
    }
  }

  // 通れる かざり（花・草・小石）
  const model = (k, x, z, y0) => {
    const ry = (rnd() * 4 | 0) * Math.PI / 2, sc = .9 + rnd() * .22, cs = Math.cos(ry), sn = Math.sin(ry);
    for (const [w, h, d, bx, by, bz, c] of DECOR[k]) push(x + (bx * cs + bz * sn) * sc, y0 + by * sc, z + (-bx * sn + bz * cs) * sc, w * sc, h * sc, d * sc, ry, c, 2);
  };
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) {
    if (kind[lz * hw + lx]) continue;
    for (const [k, p] of D.deco) if (rnd() < p * (r > 1 ? 1.6 : 1)) { model(k, cx(lx) + (rnd() - .5) * .4, cz(lz) + (rnd() - .5) * .4, .05); break; }
  }

  // 段々の 柱（岩山も 山も）：ふち〔歩ける 所との さかい〕から 内へ 高く
  const terrace = (cells, hf, look) => {
    const mem = new Map();
    for (const [lx, lz] of cells) for (let u = 0; u < r; u++) for (let v = 0; v < r; v++) mem.set(((lz * r + v) << 12) | (lx * r + u), 0);
    const qq = [], open = (gx, gz) => { const t = at(Math.floor(gx / r), Math.floor(gz / r)); return t === K.GROUND || t === K.WATER; };
    for (const k of mem.keys()) { const gx = k & 4095, gz = k >> 12; if (D4.some(([dx, dz]) => !mem.has(((gz + dz) << 12) | (gx + dx)) && open(gx + dx, gz + dz))) { mem.set(k, 1); qq.push(k); } }
    for (let h = 0; h < qq.length; h++) { const k = qq[h], gx = k & 4095, gz = k >> 12, d = mem.get(k); for (const [dx, dz] of D4) { const n = ((gz + dz) << 12) | (gx + dx); if (mem.get(n) === 0) { mem.set(n, d + 1); qq.push(n); } } }
    const tops = [];
    for (const [k, d0] of mem) {
      const gx = k & 4095, gz = k >> 12, x = cx(0) - .5 + (gx + .5) * s, z = -H / 2 + (gz + .5) * s;
      if (!inside(x, z)) continue;
      const d = d0 || 9, h = Math.max(s, Math.round(hf(d, x, z) / s) * s), lo = Math.max(s, Math.round(h * .45 / s) * s);
      push(x, lo / 2, z, s, lo, s, 0, dark(look.side(x, z), .82), 2);
      if (h - lo > s) push(x, lo + (h - lo - s) / 2, z, s, h - lo - s, s, 0, look.side(x, z), 2);
      push(x, h - s / 2, z, s, s, s, 0, look.top(x, z), 2);
      tops.push([x, z, h]);
    }
    return tops;
  };
  const MT = D.mount;
  for (const { cells } of mounts) {
    const tops = terrace(cells, (d, x, z) => .55 + d * s * 1.15 + noise(x * 1.3, z * 1.3, sd + 11) * .45, { side: (x, z) => pal(MT.rock, x, z, 5), top: (x, z) => MT.cap || pal(MT.rock, x, z, 6) });
    const t = tops.reduce((a, b) => (b[2] > a[2] ? b : a), [0, 0, 0]);
    if (t[2] > 0 && rnd() < MT.top[1]) model(MT.top[0], t[0], t[1], t[2]);
  }
  for (const [ax, az] of arches) {   // 石の アーチ：台・柱（石を 積む）・柱の 頭・梁と かなめ石・苔
    const AR = D.arch, st = (k) => AR.stone[k % AR.stone.length];
    for (const d of [0, 2]) {
      const x = cx(ax + d), z = cz(az); push(x, .12, z, .86, .24, .86, 0, st(1), 2);
      for (let k = 0; k < 4; k++) push(x + (k % 2 ? .02 : -.02), .24 + .3 * (k + .5), z, .58, .29, .58, 0, st(k), 2);
      push(x, 1.55, z, .78, .2, .78, 0, st(2), 2);
    }
    const mx = cx(ax + 1), z = cz(az);
    for (let k = -3; k <= 3; k++) push(mx + k * .4, 1.8 + (Math.abs(k) < 2 ? .04 : 0), z, .38, .3, .66, 0, st(k + 3), 2);   // 梁（石を ならべる）
    push(mx, 1.83, z + .01, .3, .38, .7, 0, AR.key || st(0), 2);   // かなめ石
    push(mx - .7, 1.98, z, .9, .08, .5, 0, AR.moss, 2); push(cx(ax + 2), 1.5, z + .3, .3, .5, .06, 0, AR.moss, 2);   // 苔と たれる つた
  }
  const HL = D.hill, hc = [];
  for (let lz = 0; lz < H; lz++) for (let lx = 0; lx < hw; lx++) if (kind[lz * hw + lx] === K.HILL) hc.push([lx, lz]);
  const htops = terrace(hc, (d, x, z) => { const h = .45 + Math.min(d, 9) * s * HL.slope + noise(x * .9, z * .9, sd + 41) * .4; return HL.flat ? Math.min(h, HL.flat + noise(x * .3, z * .3, sd + 43) * .3) : h; },
    { side: (x, z) => pal(HL.side, x, z, 8), top: (x, z) => pal(HL.top || D.top, x, z, 1) });
  for (const [x, z, h] of htops) if (rnd() < HL.deco[1] * s * s) model(HL.deco[0], x, z, h);

  for (const [x,z,main,v] of marks) landmark(push, dim, cx(x), cz(z), main, v);
  const blocked = new Uint8Array(hw * H);   // 0 歩ける・1 通れない・2 地面なし・3 水（弾は 通る）
  for (let k = 0; k < hw * H; k++) blocked[k] = kind[k] === K.GROUND ? 0 : kind[k] === K.OUT ? 2 : kind[k] === K.WATER ? 3 : 1;
  return { blocked, B, feats: { falls, ponds, water: W8 } };
}
