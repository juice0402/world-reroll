// アイコンの 形（装飾品・自動スキル・カスタム・素材・ツリーの 点で 共有）を こまかい 立体に（指南書 47 の 作り方）
// 色は 品ごと：C＝その 品の 色・L＝明るい 所・D＝影（game/volume.js が 作る）。ふやす とき：ここに 1つ → data/iconmodels.js の ICON_OF で 名前を 使う
import { blade, VOL } from './volumes.js';
const { cos, sin, round, abs, min, max, sqrt, PI, atan2, hypot } = Math, TAU = PI * 2;
// 平たい 形（x,y の 中に あるか f・あつみ d）を 前が 明るく うしろが 影に なる ように 置く
function slab(b, R, f, d = 2) {
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const k = f(x, y); if (k <= 0) continue; const t = min(d, round(k)); for (let z = -t; z <= t; z++) b.put(x, y, z, z === t ? (x < -1 && y > 1 ? 'L' : 'C') : z === -t ? 'D' : x > 2 || y < -3 ? 'D' : 'C'); }
}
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
};
// むき（左右・上下・かたむき）。書いて いない 形は DEF
export const SPOSE = { swordIc: [-.5, .24, -.6], arrow: [-.4, .2, -.7], feather: [-.3, .2, 0], spiral: [-.36, 1.0, -.2], wind: [-.3, .3, -.1], boot: [-.9, .3, 0], mountain: [-.5, .45, 0], fang: [-.4, .2, .15], wave: [-.25, .15, 0], foot: [-.2, .1, .15], bubble: [-.4, .3, 0], hourglass: [-.5, .3, 0], bell: [-.4, .3, -.2] };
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
