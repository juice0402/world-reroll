// こまかい ボクセルの 立体（指南書 47）：形の レシピ（data/volumes.js）→ おもての 面だけの 形 1つ
// となりと 接する 面は 描かない・奥まった 面は 暗く・色の 微差は 座標から（乱数を 引かない）。一覧・展示・手に 持つ 物で 同じ 形を 使う
import { T } from '../engine/core.js';
import { VOL, VPAL, HAND, WLOOK } from './data/volumes.js';
import { SHAPES, DECOS } from './data/volshapes.js';
import { ARM } from './data/volarmor.js';
import { VARIANT } from './data/volvariants.js';
import { IVAR } from './data/voliconvars.js';
import { WEAPON_MODEL } from './data/models.js';

const { cos, sin, round, abs, hypot, min, max, ceil } = Math, TAU = Math.PI * 2;
const key = (x, y, z) => (x + 128) * 65536 + (y + 128) * 256 + (z + 128);

// レシピの 道具：put 1こ・box 箱・orb 玉（gem＝ひし形）・line 線・hoop 輪・crystal 結晶・handle 柄
function tools(map, pal, ox = 0, oy = 0, oz = 0) {
  const b = {};
  b.put = (x, y, z, c) => { x = round(x) + ox; y = round(y) + oy; z = round(z) + oz; if (b.soft && map.has(key(x, y, z))) return; map.set(key(x, y, z), [x, y, z, pal[c] ?? c]); };   // b.soft＝すでに ある こまは ぬりかえない（つきぬけて 見えない ように）
  b.cut = (x, y, z) => map.delete(key(round(x), round(y), round(z)));
  b.box = (x, y, z, a, e, d, c) => { for (let i = x; i <= a; i++) for (let j = y; j <= e; j++) for (let k = z; k <= d; k++) b.put(i, j, k, c); };
  b.orb = (x, y, z, a, e, d, c, gem = false) => {
    for (let i = -a; i <= a; i++) for (let j = -e; j <= e; j++) for (let k = -d; k <= d; k++) {
      const q = gem ? abs(i / a) + abs(j / e) + abs(k / d) : (i / a) ** 2 + (j / e) ** 2 + (k / d) ** 2;
      if (q <= 1.07) b.put(x + i, y + j, z + k, c);
    }
  };
  b.line = (A, B, c, r = 0) => {
    const n = ceil(hypot(...B.map((v, i) => v - A[i])) * 2) || 1;
    for (let i = 0; i <= n; i++) { const [x, y, z] = A.map((v, k) => round(v + (B[k] - v) * i / n)); if (r) b.orb(x, y, z, r, r, r, c); else b.put(x, y, z, c); }
  };
  b.hoop = (x, y, z, a, e, c, flat = false, r = 0) => {
    for (let i = 0; i < 180; i++) {
      const u = i * TAU / 180, X = x + a * cos(u), Y = flat ? y : y + e * sin(u), Z = flat ? z + e * sin(u) : z;
      if (r) b.orb(X, Y, Z, r, r, r, c); else b.put(X, Y, Z, c);
    }
  };
  b.crystal = (x, y, z, r, h, c = 'c', hi = 'i', dark = 'a') => {
    for (let j = -h; j <= h; j++) {
      const a = round(r * (1 - abs(j) / (h + .45)));
      for (let u = -a; u <= a; u++) for (let v = -a; v <= a; v++) if (abs(u) + abs(v) <= a) b.put(x + u, y + j, z + v, j === h ? 'w' : u < 0 && v >= 0 ? hi : j < 0 || v < 0 ? dark : c);
    }
  };
  b.handle = (y, a, c1 = 'h', c2 = 'b') => { for (let j = y; j <= a; j++) b.box(-1, j, -1, 1, j, 1, j % 3 === 0 ? c2 : c1); b.box(-2, y - 1, -2, 2, y, 2, 'g'); b.box(-1, y - 2, -1, 1, y - 2, 1, 'y'); };
  b.sparks = () => { for (let n = 0; n < 12; n++) { const a = 2.4 * n; b.put(15 * cos(a), 12 * sin(a), 7 * sin(n * 3.6), n % 3 ? 'w' : 'y'); } };   // スキルの まわりの 光の 粒
  return b;
}

const CELLS = new Map(), GEO = new Map();
const mix = (a, b, t) => [16, 8, 0].reduce((v, s) => v | (round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s), 0);
// 形の こま（[x,y,z,色]）と はしの 範囲。name は レシピの 名前・o は 作り分け（色ちがい・片手 など）
export function volCells(name, o) {
  const k = name + (o ? JSON.stringify(o) : ''); if (CELLS.has(k)) return CELLS.get(k);
  const map = new Map(), base = o && o.pal ? { ...VPAL, ...o.pal } : VPAL;   // pal：色の ぬりかえ（武器ごと）
  const pal = o && o.c != null ? { ...base, C: o.c, L: mix(o.c, 0xffffff, .5), D: mix(o.c, 0x1a1830, .42) } : base;   // c：品の 色（C・明るい L・影 D）
  (VOL[name] || SHAPES[name] || ARM[name])(tools(map, pal), o || {});
  if (o && o.v && VARIANT[o.v]) VARIANT[o.v](tools(map, pal), o);   // 2本目・3本目の 形の ちがい
  if (o && o.iv && IVAR[o.iv]) IVAR[o.iv](tools(map, pal), o);   // 品ごとの アイコンの 部品（data/voliconvars.js）
  if (o && o.d && DECOS[o.d]) {   // ワンポイントの かざり：右下の 手前の はしに つける
    let best = null, bv = -1e9; for (const c of map.values()) { const v = c[0] * .8 - c[1] * .7 + c[2] * .5; if (v > bv) { bv = v; best = c; } }
    let k = 0;   // 形に めりこまない ように 右へ ずらす（重なりが 3こま 以下に なる いちばん 近く＝くっついた まま）
    for (; k < 8; k++) { const t = new Map(); DECOS[o.d](tools(t, VPAL, best[0] + 1 + k, best[1], best[2] + 2)); let ov = 0; for (const q of t.keys()) if (map.has(q)) ov++; if (ov <= 3) break; }
    DECOS[o.d](tools(map, VPAL, best[0] + 1 + k, best[1], best[2] + 2));
  }
  const cells = [...map.values()], lo = [0, 1, 2].map(a => min(...cells.map(c => c[a]))), hi = [0, 1, 2].map(a => max(...cells.map(c => c[a])));
  const v = { k, map, cells, lo, hi }; CELLS.set(k, v); return v;
}

const MAT = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .78, metalness: 0, vertexColors: true });
const QUAD = [[-1, -1], [1, -1], [1, 1], [-1, 1]], col = new T.Color();

function geoOf(v, gain = 1) {   // gain：スキルは 少し 明るく（光の 芯を のこす）
  const gk = v.k + '*' + gain; if (GEO.has(gk)) return GEO.get(gk);
  const { map, cells, lo, hi } = v, ctr = lo.map((l, a) => (l + hi[a]) / 2), P = [], N = [], C = [], I = [];
  let radius = 0;
  for (const [x, y, z, c] of cells) {
    const p = [x - ctr[0], y - ctr[1], z - ctr[2]]; radius = max(radius, hypot(...p) + .78);
    const noise = 1 + (((x * 37 + y * 19 + z * 17 + 10000) % 7) - 3) * .018;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const n = [0, 0, 0]; n[a] = s; if (map.has(key(x + n[0], y + n[1], z + n[2]))) continue;
      let occ = 0; for (let e = 0; e < 3; e++) if (e !== a) for (const q of [-1, 1]) { const t = [x + n[0], y + n[1], z + n[2]]; t[e] += q; if (map.has(key(...t))) occ++; }
      const f = gain * noise * (1 - .09 * occ), u = (a + 1) % 3, w = (a + 2) % 3, i0 = P.length / 3;
      col.setHex(c);
      for (const [du, dw] of QUAD) { const q = [p[0], p[1], p[2]]; q[a] += s * .5; q[u] += du * .5; q[w] += dw * .5; P.push(q[0], q[1], q[2]); N.push(n[0], n[1], n[2]); C.push(col.r * f, col.g * f, col.b * f); }
      if (s > 0) I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else I.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  geo.setIndex(I); geo.computeBoundingSphere();
  const out = { geo, radius, ctr }; GEO.set(gk, out); return out;
}

// 立体の 部品（まん中が 0・1こま＝1）。userData に 半径と まん中
export function volMesh(name, o, glow = false, sh = false) {
  const g = geoOf(volCells(name, o), glow ? 1.3 : 1), m = new T.Mesh(g.geo, MAT);
  m.castShadow = sh; m.userData.radius = g.radius; m.userData.ctr = g.ctr; return m;
}

// 手に 持つ 武器：立体が ある 物は 箱の 模型と 同じ 大きさ・同じ 握りに 合わせる（ない 物は 箱の まま）
export function weaponParts(model, add, sh, id) {   // id：装備の id（色ちがい＝data/volumes.js の WLOOK）
  const H0 = HAND[model], list = WEAPON_MODEL[model], H = H0 && WLOOK[id] ? { ...H0, vol: WLOOK[id].vol || H0.vol, o: { ...H0.o, ...WLOOK[id], v: id } } : H0;
  if (!H) return list;   // 箱の まま（呼ぶ がわが bx で 置く）
  const ax = 'xyz'.indexOf(H.fit || 'y'), v = volCells(H.vol, H.o), m = volMesh(H.vol, H.o, false, sh), ctr = m.userData.ctr;
  let b0 = 9, b1 = -9; for (const b of list) { b0 = min(b0, b[3 + ax] - b[ax] / 2); b1 = max(b1, b[3 + ax] + b[ax] / 2); }
  const s = (b1 - b0) / (v.hi[ax] - v.lo[ax] + 1) * (H.k || 1), sq = H.sq || [1, 1, 1], g = new T.Group(), off = H.off || [0, 0, 0];
  m.position.set(ctr[0], ctr[1], ctr[2]);   // こまの 座標の まま（0 が レシピの 原点）
  const inner = new T.Group(); inner.add(m); inner.scale.set(s * sq[0], s * sq[1], s * sq[2]); if (H.rot) inner.rotation.set(...H.rot);
  g.add(inner); g.position.set(off[0], off[1], off[2]);
  if (H.fit !== 'none') {   // そろえる 軸の 下の はしを 箱と 同じ 所へ
    inner.updateMatrix(); let lo = 1e9; const p = new T.Vector3();
    for (let i = 0; i < 8; i++) { p.set(i & 1 ? v.hi[0] + .5 : v.lo[0] - .5, i & 2 ? v.hi[1] + .5 : v.lo[1] - .5, i & 4 ? v.hi[2] + .5 : v.lo[2] - .5).applyMatrix4(inner.matrix); lo = min(lo, p.getComponent(ax)); }
    g.position.setComponent(ax, off[ax] + b0 - lo);
  }
  add.add(g); return null;
}

// 体に つける かざり（防具）：高さ h（世界の 長さ）に そろえた 部品。まん中が 0
export function volPart(name, o, h, sh) {
  const v = volCells(name, o), m = volMesh(name, o, false, sh), g = new T.Group();
  g.add(m); g.scale.setScalar(h / (v.hi[1] - v.lo[1] + 1)); return g;
}
