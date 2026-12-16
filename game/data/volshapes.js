// アイコンの 形（装飾品・自動スキル・カスタム・素材・ツリーの 点で 共有）を こまかい 立体に（指南書 47 の 作り方）
// 色は 品ごと：C＝その 品の 色・L＝明るい 所・D＝影（game/volume.js が 作る）。ふやす とき：ここに 1つ → data/iconmodels.js の ICON_OF で 名前を 使う
import { blade, VOL } from './volumes.js';
const { cos, sin, round, abs, min, max, sqrt, PI, atan2, hypot } = Math, TAU = PI * 2;
// 平たい 形（x,y の 中に あるか f・あつみ d）を 前が 明るく うしろが 影に なる ように 置く
function slab(b, R, f, d = 2) {
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const k = f(x, y); if (k <= 0) continue; const t = min(d, round(k)); for (let z = -t; z <= t; z++) b.put(x, y, z, z === t ? (x < -1 && y > 1 ? 'L' : 'C') : z === -t ? 'D' : x > 2 || y < -3 ? 'D' : 'C'); }
}
// 多角形の 中か（boltIc）・炎の 形（flameIc：もとの 炎と 左右の 小さな 炎）
const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const tear = (x, y, cx, cy, r, h, bend) => hypot(x - cx, y - cy) < r || (y > cy && y < cy + h && abs(x - cx - bend * ((y - cy) / h) ** 2) < r * (1 - (y - cy) / h) ** .9);
const disc = (b, x, y, z, r, c) => { for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) if (i * i + k * k <= r * r + 1) b.put(x + i, y, z + k, c); };   // 横の 円板
const flame = (x, y) => tear(x, y, 0, -5, 7.5, 18, -3) || tear(x, y, -6, -4, 3.5, 10, -3) || tear(x, y, 6, -6, 3, 9, 2.5);
export const SHAPES = {
  gem(b) { b.crystal(0, 0, 0, 9, 11, 'C', 'L', 'D'); b.box(-3, -13, -3, 3, -12, 3, 'g'); },
  heart(b) { slab(b, 13, (x, y) => { const u = x / 10.5, v = (y + 2) / 10.5, f = (u * u + v * v - 1) ** 3 - u * u * v * v * v; return f > 0 ? 0 : 1 + min(3, -f * 40); }, 4); b.box(-6, 5, 4, -4, 7, 4, 'w'); },
  bell(b) {
    [11, 10, 8, 7, 7, 7, 6, 6, 6, 5, 5, 4, 3, 1].forEach((r, j) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) b.put(x, -6 + j, z, j < 2 ? (x < 0 ? 'w' : 'L') : x < -1 && z > 0 ? 'L' : x > 2 || z < -2 ? 'D' : 'C'); });
    b.orb(0, -9, 0, 3, 3, 3, 'y'); b.put(-1, -8, 3, 'w'); b.box(-1, 8, -1, 1, 10, 1, 'g'); b.hoop(0, 12, 0, 2, 2, 'g');
  },
  ring(b) { b.hoop(0, -2, 0, 9, 9, 'g', false, 1); b.hoop(0, -2, 2, 9, 9, 'y'); b.box(-2, 6, -2, 2, 7, 2, 'g'); b.crystal(0, 10, 0, 4, 4, 'C', 'L', 'D'); },
  feather(b) {
    for (let i = 0; i <= 60; i++) { const t = i / 60, x = -8 + 16 * t + 2 * sin(t * PI), y = -12 + 24 * t, w = t < .14 ? 0 : 5.5 * sin(PI * (t - .14) / .86) ** .7;
      for (let k = -w; k <= w; k++) b.put(x + k * .8, y - k * .55, round(abs(k) * .25), k < -.5 ? 'L' : k > .5 ? 'C' : 'w'); b.put(x, y, 1, 'w'); }
  },
  fang(b) { for (let j = 0; j <= 24; j++) { const t = j / 24, r = max(1, round(5 * (1 - t) ** .8)); b.orb(-4 + 9 * t * t, 11 - 23 * t, 0, r, 1, r, t < .12 ? 'g' : 'C'); b.put(-4 + 9 * t * t - r + 1, 11 - 23 * t, r > 1 ? 1 : 0, t < .12 ? 'y' : 'L'); } },
  cross(b) {
    for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) if (min(abs(x), abs(y)) <= 3) { const a = min(3 - min(abs(x), abs(y)), 10 - max(abs(x), abs(y))); b.box(x, y, -2, x, y, 2, 'D'); for (const s of [-1, 1]) b.put(x, y, s * (a === 0 ? 2 : 3), a === 0 ? 'C' : a === 1 ? 'L' : 'w'); }
  },
  star(b) { slab(b, 13, (x, y) => { const r = hypot(x, y), a = atan2(x, y), k = abs(((a / TAU * 5) % 1 + 1) % 1 - .5) * 2, R = 5.2 + 7.6 * k ** 1.6; return r > R ? 0 : 1 + 3 * (1 - r / R); }, 3); },
  flake(b) {
    for (let j = 0; j < 6; j++) { const a = j * TAU / 6, v = (r, t = 0, z = 0) => [r * cos(a) - t * sin(a), r * sin(a) + t * cos(a), z];
      b.line(v(0), v(13), 'D', 1); b.line(v(1, 0, 1), v(13, 0, 1), 'L'); for (const s of [-1, 1]) { b.line(v(7), v(11, 4 * s, 0), 'C', 1); b.line(v(7, 0, 1), v(11, 4 * s, 1), 'w'); } }
    b.crystal(0, 0, 0, 4, 5, 'C', 'L', 'D');
  },
  wave(b) { [[5, 'L'], [9, 'C'], [13, 'D']].forEach(([r, c]) => { for (let i = -22; i <= 22; i++) { const a = i / 22 * 1.05; b.orb(-7 + r * cos(a), r * sin(a), 0, 1, 1, 2, c); b.put(-7 + r * cos(a) - 1, r * sin(a), 2, 'w'); } }); b.orb(-8, 0, 0, 2, 2, 2, 'w', true); },
  foot(b) { slab(b, 13, (x, y) => { const r = hypot(x, y + 9), a = atan2(x, y + 9); if (r < 4.5) return 2; const R = 17 + 3.2 * cos(a * 5.2); return abs(a) < .95 && r < R ? 1 : 0; }, 2); for (const a of [-.62, 0, .62]) { b.line([0, -8, 2], [13 * sin(a), -9 + 13 * cos(a), 2], 'L'); } },
  drop(b) {
    for (let y = -11; y <= 13; y++) { const r = y <= -2 ? round(sqrt(max(0, 81 - (y + 2) ** 2))) : round(9 * (1 - (y + 2) / 15.5) ** 1.15); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) b.put(x, y, z, x < -2 && z > 1 && y < 4 ? 'L' : x > 3 || z < -3 || y < -8 ? 'D' : 'C'); }
    b.box(-5, -3, 7, -4, 0, 7, 'w');
  },
  bubble(b) {
    for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) for (let z = -10; z <= 10; z++) { const q = x * x + y * y + z * z; if (q <= 104 && q >= 60) b.put(x, y, z, x < -3 && y > 3 && z > 2 ? 'w' : x < 1 && y > -1 ? 'L' : y < -5 || x > 5 ? 'D' : 'C'); }
    b.box(-7, 3, 7, -5, 5, 8, 'w');
  },
  boom(b) {
    for (let j = 0; j < 22; j++) { const a = j * 2.4, y = (j - 10.5) / 11, r = sqrt(1 - y * y), len = 9 + j % 5; for (let i = len; i >= 3; i--) { const k = round(2 * (1 - i / len)); b.orb(i * cos(a) * r, i * y, i * sin(a) * r, k || 1, k || 1, k || 1, i > 8 ? 'D' : i > 5 ? 'C' : 'L'); } }
    b.orb(0, 0, 0, 5, 5, 5, 'w');
  },
  wind(b) { for (let k = 0; k < 3; k++) for (let i = 0; i <= 70; i++) { const t = i / 70, x = -12 + 21 * t + (t > .8 ? -40 * (t - .8) ** 2 * 5 : 0), y = (k - 1) * 8 + 3 * sin(t * PI) + (t > .8 ? 22 * (t - .8) : 0), z = 3 * sin(t * 4 + k * 2), r = t < .2 ? 0 : 1; b.orb(x, y, z, r || 1, r ? 1 : 0, 1, k === 1 ? 'C' : 'D'); b.put(x, y + 1, z + 1, 'L'); } },
  spiral(b) {
    for (let j = 0; j < 3; j++) for (let n = 0; n < 110; n++) { const t = n / 110, a = TAU * j / 3 + 5 * t, r = 13 - 11 * t, x = r * cos(a), y = 6 - 13 * t, z = r * sin(a); b.orb(x, y, z, t < .46 ? 2 : 1, 1, t < .46 ? 2 : 1, 'D'); b.put(x, y + 1, z, 'C'); b.put(x, y + 1, z + 1, 'L'); }
    b.crystal(0, -5, 0, 3, 5, 'L', 'w', 'C');
  },
  mountain(b) { const peak = (X, Z, h, s) => { for (let y = 0; y <= h; y++) { const r = round((h - y) * s); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (abs(x) + abs(z) <= r) b.put(X + x, y - 10, Z + z, y > h * .68 ? (x < 0 ? 'w' : 0xd8e2ee) : x < 0 && z >= 0 ? 'L' : x > 1 || z < -1 ? 'D' : 'C'); } }; peak(-3, 0, 20, .62); peak(7, 3, 13, .6); peak(-9, 5, 8, .6); },
  swordIc(b) { b.handle(-15, -9); blade(b, -7, 16, 3, 5, ['w', 'C', 'D', 'L']); for (let x = -6; x <= 6; x++) { b.box(x, -8, -2, x, -7, 2, 'g'); b.box(x, -7, -2, x, -7, 2, 'y'); } },
  arrow(b) { for (let y = -13; y <= 8; y++) b.box(-1, y, -1, 1, y, 1, 'h'); for (let y = 8; y <= 15; y++) { const a = round((15 - y) * .8); b.box(-a, y, -1, a, y, 1, 'C'); b.put(-a, y, 1, 'L'); } for (const q of [-1, 1]) for (let j = 0; j < 6; j++) b.box(q * 2, -13 + j, 0, q * (2 + min(3, j)), -13 + j, 0, 'L'); },
  split(b) { b.line([0, -13, 0], [0, -2, 0], 'h', 1); for (const [x, c] of [[-9, 'D'], [0, 'C'], [9, 'D']]) { b.line([0, -2, 0], [x, 9, 0], c, 1); b.orb(x * 1.15, 11, 0, 3, 3, 2, 'L', true); } b.orb(0, -2, 0, 2, 2, 2, 'g'); },
  hourglass(b) {
    for (let y = -10; y <= 10; y++) { const r = max(1, round(abs(y) * .72)); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) b.put(x, y, z, (y < -4 || (y > 2 && y < 6)) && abs(x) < r && abs(z) < r ? 'y' : x < 0 && z > 0 ? 'L' : 'C'); }
    for (const q of [-1, 1]) { b.box(-8, 11 * q, -8, 8, 12 * q, 8, 'g'); b.box(-8, 12 * q + (q > 0 ? 1 : -1), -8, 8, 12 * q + (q > 0 ? 1 : -1), 8, q > 0 ? 'y' : 't'); for (const z of [-7, 7]) b.line([7 * q, -10, z], [7 * q, 10, z], 'g'); }
  },
  boot(b) { b.box(-3, -3, -5, 3, 10, 2, 'C'); b.box(-3, -9, -5, 3, -4, 8, 'C'); b.orb(0, -7, 8, 3, 2, 3, 'C'); b.box(-3, -3, 3, 3, -3, 6, 'L'); b.box(-4, -11, -6, 4, -10, 11, 'D'); b.box(-4, 9, -6, 4, 11, 3, 'L'); b.box(-4, -1, -6, 4, 0, 3, 'g'); for (const q of [-1, 1]) { b.line([4 * q, 4, -4], [8 * q, 9, -9], 'w', 1); b.line([4 * q, 2, -4], [7 * q, 4, -8], 'w'); } },
  shieldIc(b) { VOL.shield(b, { tint: 1 }); },
  leafIc(b) { for (let i = 0; i <= 70; i++) { const t = i / 70, x = -7 + 14 * t, y = -10 + 21 * t, w = 7 * sin(PI * t) ** .75, z = round(2 * sin(PI * t)); for (let k = -w; k <= w; k++) b.put(x + k * .75, y - k * .6, z - round(abs(k) * .3), abs(k) < .6 ? 'L' : k < 0 ? 'C' : 'D'); } b.line([-7, -10, 0], [-10, -13, 0], 'h', 1); },
  chunk(b) { b.orb(0, -2, 0, 9, 7, 8, 'C', true); b.orb(-3, 3, 2, 6, 6, 5, 'L', true); b.orb(5, -3, -2, 6, 5, 6, 'D', true); b.orb(-5, -5, 4, 4, 3, 4, 'C', true); },
  shard(b) { b.crystal(0, 2, 0, 5, 11, 'C', 'L', 'D'); b.crystal(-7, -4, 2, 3, 6, 'C', 'L', 'D'); b.crystal(7, -5, -1, 3, 5, 'C', 'L', 'D'); b.crystal(2, -7, 5, 2, 3, 'L', 'w', 'C'); },
  // 品ごとの 形（12/16）：意味が 共有の 形に 合わない 品の ため
  boltIc(b) { const P = [[0, 13], [7, 13], [1, 3], [6, 3], [-7, -13], [-3, -2], [-7, -2]]; slab(b, 13, (x, y) => inPoly(P, x, y) ? 2 : 0, 2); b.line([1, 11, 3], [-2, 0, 3], 'w'); },
  flameIc(b) {
    for (let x = -13; x <= 13; x++) for (let y = -13; y <= 13; y++) { const t = flame(x, y) ? 2 : 0, u = flame(x / .62, (y + 5) / .62 - 5) ? 3 : 0, w = flame(x / .3, (y + 7) / .3 - 5) ? 4 : 0, k = w || u || t; if (!k) continue;
      for (let z = -2; z <= k; z++) b.put(x, y, z, z < k ? (z < 0 ? 'D' : 'C') : k === 4 ? 'w' : k === 3 ? 'f' : y > 6 || x < -3 ? 'L' : 'C'); }
  },
  candleIc(b) {
    for (let y = -11; y <= 3; y++) for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 17) b.put(x, y, z, y === 3 ? 'L' : x < -1 && z > 0 ? 'L' : x > 2 || z < -2 ? 'D' : 'C');
    for (const [x, z, h] of [[-3, 3, 2], [2, 4, 4], [4, -1, 1]]) b.box(x, 3 - h, z, x, 3, z, 'L');
    disc(b, 0, -12, 0, 7, 'g'); disc(b, 0, -13, 0, 7, 'g'); b.hoop(0, -12, 0, 7, 7, 'y', true); b.hoop(9, -11, 0, 2, 2, 'g', false, 1); b.box(0, 4, 0, 0, 5, 0, 'k');
    for (let y = 6; y <= 13; y++) { const r = y < 9 ? 3 : round(3 * (13 - y) / 5); b.orb(0, y, 0, r || 1, 1, r || 1, 'o'); } b.orb(0, 8, 1, 2, 2, 2, 'f'); b.put(0, 8, 3, 'w');
  },
  flaskIc(b) {
    const G = 0xcfe8ee, H = 0x98bcc8;
    for (let x = -8; x <= 8; x++) for (let y = -13; y <= 3; y++) for (let z = -8; z <= 8; z++) { const q = x * x + (y + 5) ** 2 + z * z; if (q > 66) continue; b.put(x, y, z, y > -3 ? (x < -2 && z > 2 ? 'w' : x > 3 || z < -3 ? H : G) : y === -3 ? 'L' : x < -2 && z > 1 ? 'L' : x > 2 || z < -2 || y < -10 ? 'D' : 'C'); }
    for (let y = 3; y <= 9; y++) disc(b, 0, y, 0, 3, y === 9 ? 'w' : y > 7 ? G : H); disc(b, 0, 10, 0, 4, G); b.orb(0, 12, 0, 2, 1, 2, 'h'); b.box(-5, -7, 6, -4, -4, 6, 'w');
  },
  skullIc(b) {
    const B = 0xeee5cf, S = 0xc4b691; b.orb(0, 3, 0, 9, 9, 8, B); b.orb(0, -3, 1, 7, 5, 6, B); b.box(-5, -10, -2, 5, -6, 5, S); b.box(-5, -9, 5, 5, -7, 6, B);
    for (const x of [-3, -1, 1, 3]) b.box(x, -9, 6, x, -7, 6, 'k');
    for (const s of [-1, 1]) for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (x * x + y * y <= 8) { for (let z = 4; z <= 9; z++) b.cut(s * 4 + x, 1 + y, z); b.put(s * 4 + x, 1 + y, 4, x * x + y * y <= 2 ? 'L' : 'C'); }
    b.box(-1, -4, 5, 1, -3, 7, 'k'); b.box(-6, 9, 4, -4, 10, 5, 'w');
  },
  eyeIc(b) {
    for (let x = -12; x <= 12; x++) { const h = 8 * (1 - (x / 12.6) ** 2); for (let y = -round(h); y <= round(h); y++) for (let z = -2; z <= 2; z++) b.put(x, y, z, y >= h - 2 && y > 0 ? (z === 2 ? 'k' : 0x4a4058) : z === 2 ? 0xfbf6ea : 0xd8d0c0); }
    for (const x of [-6, 0, 6]) b.line([x, 7, 0], [x * 1.4, 11, 0], 'k');
    for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const q = x * x + y * y; if (q > 28) continue; b.box(x, y, 3, x, y, q <= 7 ? 5 : 4, q <= 7 ? 'k' : y > 1 ? 'L' : y < -2 ? 'D' : 'C'); }
    b.box(-3, 1, 6, -2, 2, 6, 'w');
  },
  crownIc(b) {
    for (let i = 0; i < 180; i++) { const a = i * TAU / 180, x = 9 * cos(a), z = 9 * sin(a); b.box(x, -8, z, x, -2, z, 'y'); b.put(x, -9, z, 'g'); b.put(x * .9, -6, z * .9, 'g'); }
    for (let j = 0; j < 5; j++) { const a = PI / 2 + j * TAU / 5, x = 9 * cos(a), z = 9 * sin(a); for (let y = -1; y <= 7; y++) disc(b, x, y, z, max(1, round(2.6 * (1 - (y + 1) / 9))), 'y'); b.orb(x, 9, z, 2, 2, 2, 'C', true); b.crystal(x * 1.05, -5, z * 1.05, 2, 2, 'C', 'L', 'D'); }
  },
  tiaraIc(b) {
    for (let i = 0; i <= 120; i++) { const a = PI * (.1 + .8 * i / 120), x = 11 * cos(a), z = 9 * sin(a) - 4; b.box(x, -12, z, x, -9, z, i % 12 < 2 ? 'g' : 'y'); }
    for (const [a, h, r] of [[.5, 21, 4], [.3, 13, 3], [.7, 13, 3], [.15, 6, 2], [.85, 6, 2]]) { const x = 10 * cos(PI * a), z = 9 * sin(PI * a) - 4; for (const q of [-1, 1]) { b.line([x + q * (r + 1), -9, z], [x, -9 + h, z], 'y', 1); } b.crystal(x, -9 + h * .5, z + 2, r, r + 1, 'C', 'L', 'D'); }
  },
  magnetIc(b) {   // 赤い 本体（どの 品でも）・先は 品の 色
    const R = 0xd8463a, RL = 0xf08070, RD = 0x9a2a26;
    for (let i = 0; i <= 40; i++) { const t = PI * i / 40; b.orb(7 * cos(t), 2 + 7 * sin(t), 0, 3, 3, 3, cos(t) < -.3 ? RL : R); }
    for (const s of [-1, 1]) for (let y = 2; y >= -12; y--) disc(b, 7 * s, y, 0, 3, y < -6 ? (y === -12 ? 'L' : s < 0 ? 'L' : 'C') : s < 0 ? RL : y === -6 ? RD : R);
  },
  compassIc(b) {
    for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) { const r = hypot(x, y); if (r > 10.4) continue; const rim = r > 8.3; for (let z = -2; z <= (rim ? 2 : 1); z++) b.put(x, y, z, rim ? (z === 2 ? (x < 0 && y > 0 ? 'w' : 'y') : 'g') : z === 1 ? 0xfbf6ea : 'g'); }
    for (const [x, y] of [[0, 7], [0, -7], [7, 0], [-7, 0]]) b.put(x, y, 2, 'k');
    for (let y = -6; y <= 6; y++) { const w = round(2 * (1 - abs(y) / 6.5)); b.box(-w, y, 2, w, y, 2, y > 0 ? 'C' : 's'); b.put(0, y, 3, y > 0 ? 'L' : 'w'); }
    b.box(-1, 10, -1, 1, 11, 1, 'g'); b.hoop(0, 12, 0, 2, 1, 'y', true);
  },
  seedIc(b) {
    for (let y = -13; y <= 3; y++) { const t = (y + 13) / 16, r = round(7.5 * sin(PI * min(1, t * 1.15)) ** .7); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) b.put(x, y, z, abs(x) <= 0 && z > 0 ? 'D' : x < -1 && z > 1 ? 'L' : x > 3 || z < -3 ? 'D' : 'C'); }
    b.line([0, 3, 0], [1, 8, 0], 'e', 1); b.orb(-4, 9, 0, 4, 2, 2, 'l'); b.orb(5, 11, 0, 4, 2, 2, 'm'); b.line([-7, 9, 1], [-2, 9, 1], 'm');
  },
  hornIc(b) { for (let i = 0; i <= 60; i++) { const t = i / 60, a = PI * (1.2 - 1.05 * t), r = max(1, 5.2 * (1 - t) ** .75 + (i % 8 < 2 && t < .85 ? 1 : 0)); b.orb(3 + 10 * cos(a), -1 + 10 * sin(a), 0, r, r, r, t > .88 ? 'L' : i % 8 < 2 ? 'D' : 'C'); b.put(3 + 10 * cos(a) - .5, -1 + 10 * sin(a) + r - 1, r, t > .7 ? 'w' : 'L'); } },
  plateIc(b) {   // 甲らの 板 5まい（下ほど せまい）
    for (let i = 0; i < 5; i++) { const yc = -9 + i * 4.6, w = [5.5, 8.5, 10.5, 11, 10][i]; for (let x = -round(w); x <= round(w); x++) { const d = round(5.5 * sqrt(max(0, 1 - (x / (w + .5)) ** 2))); for (let y = yc - 2; y <= yc + 2; y++) for (let z = -2; z <= d - (y > yc + 1 ? 1 : 0); z++) b.put(x, y, z, z < 0 ? 'D' : y >= yc + 2 ? 'L' : y <= yc - 2 ? 'D' : x < -2 ? 'L' : 'C'); } }
    b.line([0, -11, 6], [0, 11, 6], 'D');
  },
  clawIc(b) {   // はさみ：手のひらと 上下の 指（先が とがる）
    b.orb(-4, -4, 0, 6, 6, 4, 'C'); b.orb(-6, -2, 2, 3, 3, 2, 'L'); b.orb(-9, -10, 0, 3, 3, 3, 'D');
    for (let i = 0; i <= 40; i++) { const t = i / 40, a = PI * (.85 - .72 * t), r = max(1, round(4.6 * (1 - t) ** .8)); b.orb(1 + 9 * cos(a), -1 + 9 * sin(a), 0, r, r, min(r, 3), t > .8 ? 'L' : 'C'); if (i % 8 === 4) b.put(1 + (9 - r) * cos(a), -1 + (9 - r) * sin(a), 0, 'w'); }
    for (let i = 0; i <= 30; i++) { const t = i / 30, a = -PI * (.5 - .33 * t), r = max(1, round(3.6 * (1 - t) ** .8)); b.orb(1 + 9 * cos(a), 1 + 9 * sin(a), 0, r, r, min(r, 3), t > .8 ? 'L' : 'D'); if (i % 8 === 4) b.put(1 + (9 - r) * cos(a), 1 + (9 - r) * sin(a), 0, 'w'); }
  },
  jarIc(b) {
    for (let y = -12; y <= 5; y++) { const r = y > 3 ? 5 : round(7.5 * sin(PI * min(1, (y + 13) / 16)) ** .4); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) b.put(x, y, z, x < -2 && z > 1 ? 'L' : x > 3 || z < -3 || y < -10 ? 'D' : 'C'); }
    for (let y = 6; y <= 8; y++) disc(b, 0, y, 0, 7 - (y > 7), y === 8 ? 'w' : 0xf1e2c0); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.box(7 * cos(a), 3 + (i & 1), 7 * sin(a), 7 * cos(a), 5, 7 * sin(a), 0xf1e2c0); }
    b.hoop(0, 5, 0, 7.5, 7.5, 'r', true); b.box(-2, -5, 7, 2, -1, 7, 'w'); b.orb(3, 1, 8, 1, 2, 1, 'L');
  },
  clockIc(b) {
    for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) { const r = hypot(x, y); if (r > 10.4) continue; const rim = r > 8.3; for (let z = -2; z <= (rim ? 2 : 1); z++) b.put(x, y, z, rim ? (z === 2 ? (x < 0 && y > 0 ? 'L' : 'C') : 'D') : z === 1 ? 0xfbf6ea : 'D'); }
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12; b.put(7 * cos(a), 7 * sin(a), 2, k % 3 ? 'n' : 'k'); }
    b.line([0, 0, 2], [0, 6, 2], 'k'); b.line([0, 0, 2], [4, -2, 2], 'k'); b.orb(0, 0, 2, 1, 1, 1, 'r');
    b.box(-1, 10, -1, 1, 11, 1, 'D'); b.box(-2, 12, -1, 2, 12, 1, 'C');
  },
  beatIc(b) { const P = [[-11, -1], [-6, -1], [-4, 4], [-1, -10], [2, 11], [5, -4], [7, -1], [11, -1]]; for (let i = 1; i < P.length; i++) { b.line([...P[i - 1], 0], [...P[i], 0], 'C', 2); b.line([P[i - 1][0], P[i - 1][1] + 1, 2], [P[i][0], P[i][1] + 1, 2], 'L'); } b.orb(11, -1, 0, 2, 2, 2, 'w'); },
  targetIc(b) { for (let x = -11; x <= 11; x++) for (let y = -11; y <= 11; y++) { const r = hypot(x, y); if (r > 11.4) continue; const k = r < 2.6 ? 0 : r < 5.2 ? 1 : r < 7.8 ? 2 : r < 10.2 ? 3 : 4, d = 3 - (k > 3); for (let z = -2; z <= d; z++) b.put(x, y, z, z < d ? 'D' : k === 4 ? 'D' : k % 2 ? 0xfbf6ea : k === 0 ? 'L' : 'C'); } },
  bagIc(b) {
    b.orb(0, -4, 0, 9, 8, 8, 'C'); b.orb(-3, -1, 3, 5, 4, 4, 'L'); b.orb(3, -8, -2, 6, 4, 5, 'D'); b.orb(0, -4, 0, 9, 8, 8, 'C');
    for (let y = 4; y <= 6; y++) disc(b, 0, y, 0, 3, 'D'); b.hoop(0, 5, 0, 4, 4, 'h', true, 1);
    for (let y = 7; y <= 10; y++) { const r = y - 4; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; b.put(r * cos(a), y + (i & 1), r * sin(a), y === 10 ? 'L' : 'C'); } }
    b.box(2, -2, 8, 5, 1, 8, 'y'); b.put(3, -1, 9, 'w');
  },
  neckIc(b) { for (let i = 0; i < 40; i++) { const a = i * TAU / 40; b.orb(9 * cos(a), 3 + 9 * sin(a), 0, 1, 1, 1, i & 1 ? 'g' : 'y'); } b.orb(0, -7, 0, 2, 2, 2, 'g'); b.crystal(0, -10, 0, 3, 3, 'C', 'L', 'D'); },
  claspIc(b) { b.hoop(-4, 0, 0, 7, 7, 'C', false, 1); b.hoop(-4, 0, 1, 7, 7, 'L'); b.hoop(4, 0, 0, 7, 7, 'D', true, 1); b.hoop(4, 1, 0, 7, 7, 'C', true); b.crystal(0, 0, 8, 2, 2, 'w', 'w', 'L'); },
  pileIc(b) {
    for (let y = -11; y <= 6; y++) { const r = 12.5 * ((6.5 - y) / 17.5) ** 1.1; for (let x = -13; x <= 13; x++) for (let z = -10; z <= 10; z++) if (x * x + z * z * 1.4 <= r * r) b.put(x, y, z, (round(y + x * .3) % 3 === 0) ? 'D' : x < -2 && z > 0 ? 'L' : 'C'); }
    for (const [x, y, z] of [[-9, -10, 5], [8, -10, 4], [4, -6, 6]]) b.orb(x, y, z, 2, 1, 2, 'D');
  },
  logIc(b) {
    for (let x = -11; x <= 11; x++) for (let y = -7; y <= 7; y++) for (let z = -7; z <= 7; z++) { const q = y * y + z * z; if (q > 44) continue; const end = abs(x) === 11, r = sqrt(q); b.put(x, y, z, end ? (r > 5.6 ? 'D' : round(r) % 2 ? 'gs2' : 'gs1') : (round(z * 1.3 + x * .2) % 3 === 0 ? 'D' : y > 3 ? 'L' : 'C')); }
    b.box(-4, 6, -1, -2, 9, 1, 'C'); b.orb(-6, 10, 0, 3, 1, 2, 'l'); b.put(-3, 10, 0, 'e');
  },
};
// むき（左右・上下・かたむき）。書いて いない 形は DEF
export const SPOSE = { swordIc: [-.5, .24, -.6], arrow: [-.4, .2, -.7], feather: [-.3, .2, 0], spiral: [-.36, 1.0, -.2], wind: [-.3, .3, -.1], boot: [-.9, .3, 0], mountain: [-.5, .45, 0], fang: [-.4, .2, .15], wave: [-.25, .15, 0], foot: [-.2, .1, .15], bubble: [-.4, .3, 0], hourglass: [-.5, .3, 0], bell: [-.4, .3, -.2], crownIc: [-.3, .55, 0], tiaraIc: [-.25, .3, 0], plateIc: [-.35, .45, 0], logIc: [-.75, .3, 0], claspIc: [-.5, .45, 0], pileIc: [-.4, .35, 0], hornIc: [-.3, .2, 0], clawIc: [-.35, .2, 0], beatIc: [-.3, .15, 0], magnetIc: [-.4, .25, 0], candleIc: [-.4, .25, 0] };
export const SDEF = [-.45, .25, 0];

// ワンポイントの かざり（同じ 形の 品を 見分ける）：その 品の 素材が とれる 世界の しるし。大きさは 7こま くらい
export const DECOS = {
  grass(b) { b.line([0, -3, 0], [0, 1, 0], 'e'); b.orb(-2, 2, 0, 2, 1, 1, 'l'); b.orb(2, 3, 0, 2, 1, 1, 'm'); b.put(0, 2, 1, 'm'); },
  desert(b) { b.box(-1, -3, -1, 1, 3, 1, 0x5f9a52); b.box(-3, 0, 0, -2, 0, 0, 0x5f9a52); b.box(-3, 0, 0, -3, 2, 0, 0x5f9a52); b.box(2, -1, 0, 3, -1, 0, 0x5f9a52); b.box(3, -1, 0, 3, 1, 0, 0x5f9a52); b.box(-1, 4, -1, 1, 4, 1, 0xff9ab8); b.put(0, 5, 0, 'y'); },
  fire(b) { b.orb(0, -1, 0, 3, 2, 2, 'o'); b.orb(0, 1, 0, 2, 2, 2, 'o'); b.orb(0, 0, 1, 1, 2, 1, 'f'); b.put(0, 4, 0, 'o'); b.put(1, 3, 0, 'o'); b.put(0, 0, 2, 'w'); },
  ice(b) { b.crystal(0, 0, 0, 3, 4, 'c', 'i', 'a'); },
  forest(b) { b.box(-1, -3, -1, 1, 0, 1, 'w'); b.orb(0, 2, 0, 4, 2, 4, 'r'); b.put(-2, 3, 2, 'w'); b.put(2, 3, 0, 'w'); b.put(0, 4, 1, 'w'); },
  crystal(b) { b.crystal(0, 0, 0, 3, 4, 'p', 'w', 'v'); b.crystal(3, -2, 1, 1, 2, 'p', 'w', 'u'); },
  star(b) { b.orb(0, 0, 0, 3, 3, 3, 'y', true); for (const [x, y, z] of [[4, 0, 0], [-4, 0, 0], [0, 4, 0], [0, -4, 0], [0, 0, 4]]) b.put(x, y, z, 'w'); },
  crown(b) { b.hoop(0, -1, 0, 3, 3, 'g', true); b.hoop(0, 0, 0, 3, 3, 'y', true); for (const [x, z] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2]]) b.box(x, 1, z, x, (x && z) ? 1 : 3, z, 'y'); b.put(0, 0, 4, 'r'); },
};
// 素材 → しるし（品の 必要素材で 決める・ボスの 素材が あれば 王冠。はじめから 持って いる 品は しるし なし）
const M = { grass: 'leaf gleaf', desert: 'sand amber', fire: 'ember magma', ice: 'frost core', forest: 'wood spiritLeaf', crystal: 'gemShard prism', star: 'starShard' };
const THEME = {}; for (const k in M) for (const m of M[k].split(' ')) THEME[m] = k;
const RANK = ['star', 'crystal', 'fire', 'ice', 'forest', 'desert', 'grass'];   // 2つ まざる ときは めずらしい 世界の ほう
export const decoOf = cost => { if (!cost) return null; const ks = Object.keys(cost); if (ks.some(k => !THEME[k])) return 'crown'; return RANK.find(t => ks.some(k => THEME[k] === t)); };   // 表に ない 素材＝ボスの 素材 → 王冠
