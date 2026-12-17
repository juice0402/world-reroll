// 品ごとの アイコンの 部品（指南書 47）：共有の 形（data/volshapes.js）に 足す・けずる 部品を 品の id で 1つずつ
// b＝道具（put box orb line hoop crystal cut）・o＝作り分け。色は 品の 色 C・明るい L・影 D と VPAL の 文字（data/volumes.js）か 0x の 色
// 世界の しるし（DECOS）は 右下の 手前に つくので、部品は 左・上に 足す。−13〜13 こまの 中に おさめる。部品は 3こま 以上の 太さ
// ふやす とき：ここに 品の id で 1つ（icons.js が SHAPES の 品に iv として わたす）。共有の 形の 品は voliconvars2.js
import { IVAR2, P, max1 } from './voliconvars2.js';
const { cos, sin, round, PI } = Math, TAU = PI * 2;

const DEG = PI / 180;

export const IVAR = {
  ...IVAR2,
  // 盾（守る 品）
  ironCrest(b) { P.blade(b, [6, -8, 10], [-12, 12, 10]); b.line([2, -10, 10], [9, -3, 10], 'g', 1); b.line([7, -9, 10], [10, -12, 10], 'h', 1); },   // うしろから つきでる 剣
  autoWall(b) { P.arc(b, 0, -2, 11, 13, 20 * DEG, 160 * DEG, 'c'); P.arc(b, 0, -2, 12, 13, 20 * DEG, 160 * DEG, 'i'); P.arc(b, 0, -2, 13, 13, 50 * DEG, 130 * DEG, 'w', 0); },   // 上を おおう バリアの 弧
  wall(b) { for (let x = -12; x <= 12; x++) { const gap = (x + 12) % 8 > 4; for (let y = 10; y <= 14; y++) for (let z = -6; z <= 9; z++) b.cut(x, y, z); if (!gap) b.box(x, 9, -4, x, 14, 7, x % 8 === 0 ? 'd' : 's'); } },   // 上の はしが 城壁の でこぼこ
  bulwark(b) { for (const [X, Y] of [[0, 2], [-6, 8], [6, 8]]) for (let k = 0; k <= 4; k++) { const r = max1(round((X ? 3 : 4) - k * .8)); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (i * i + j * j <= r * r) b.put(X + i, Y + j, 10 + k, k > 3 ? 'w' : 's'); } },   // 正面の とげ 3本
  steadfast(b) { b.box(-11, -14, -6, 11, -11, 10, 'd'); b.box(-11, -11, -6, 11, -11, 10, 's'); for (const x of [-8, 0, 8]) b.box(x - 1, -14, 10, x + 1, -12, 11, 'k'); },   // 地面に すえた 石の 台
  interceptWave(b) { P.arc(b, -3, 2, 10, 4, 110 * DEG, 250 * DEG, 'y'); P.arc(b, -3, 2, 10, 8, 125 * DEG, 235 * DEG, 'w'); },   // 左へ はね返す 波
  shellGuard(b) { const T = [[-7, -6], [-11, 0], [-11, 7], [-8, 11], [-3, 12]]; T.forEach(([x, y], i) => b.orb(x, y, 10, 3 - (i > 3), 3 - (i > 3), 2, i % 2 ? 'D' : 'L')); b.line([-3, 12, 10], [0, 8, 11], 'r', 1); },   // 盾の うしろの 蠍の 尾
  // 宝石
  wallPrism(b) { b.hoop(0, -1, 0, 12, 12, 'i', true, 1); b.hoop(0, 0, 0, 12, 12, 'w', true); },   // まわりを 回る 守りの 輪
  luckyCharm(b) { for (const [dx, dy] of [[-3, 0], [3, 0], [0, 3], [0, -3]]) b.orb(-9 + dx, 9 + dy, 2, 2, 2, 1, dx < 0 || dy > 0 ? 'l' : 'e'); b.orb(-9, 9, 3, 1, 1, 1, 'm'); b.line([-9, 6, 2], [-6, 2, 2], 'e'); },   // よつばの クローバー
  prism(b) { b.soft = 1; ['r', 'o', 'f', 'l', 'j', 'u'].forEach((c, k) => b.line([-3, -1 + k * .5, 1], [-13, -9 + k * 1.2, 1], c)); ['r', 'o', 'f', 'l', 'j', 'u'].forEach((c, k) => b.line([-3, -1 + k * .5, 0], [-13, -9 + k * 1.2, 0], c)); b.line([-13, 12, 0], [-4, 3, 0], 'w', 1); },   // 光が 虹に わかれる（soft＝宝石の こまは ぬりかえない）
  queenShard(b) { b.hoop(0, 11, 0, 4, 4, 'y', true, 1); for (let j = 0; j < 5; j++) { const a = j * TAU / 5; b.box(4 * cos(a), 12, 4 * sin(a), 4 * cos(a), 14, 4 * sin(a), 'y'); } },   // 小さな 王冠
  amber(b) { for (let j = 0; j < 8; j++) { if (j === 4) continue; const a = (90 + j * 45) * DEG; b.line([10 * cos(a), 10 * sin(a), 0], [13 * cos(a), 13 * sin(a), 0], 'f', 1); } },   // 太陽の 光（ま下は 台が あるので 出さない）
  // ハート
  lifeChorus(b) { P.heart(b, -11, 9, 1, 4, 0xff9ab8); P.heart(b, -2, 12, 1, 4, 0xff9ab8); P.heart(b, 8, 11, 1, 3, 0xff9ab8); },   // 3つの 小さな ハート
  heartLocket(b) { b.hoop(0, 12, 0, 3, 2, 'y', false, 1); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.orb(s * (4 + k * 2.5), 13 - k * .5, -1, 1, 1, 1, k % 2 ? 'g' : 'y'); },   // 留め金と くさり
  lastStand(b) { for (const [A, B] of [[[-13, 9, 5], [3, -5, 5]], [[-5, 12, 5], [-12, 2, 5]]]) { b.line(A, B, 'w', 1); b.line([A[0], A[1], A[2] + 1], [B[0], B[1], B[2] + 1], 0xe8dcc0); } },   // ばんそうこう
  lifebond(b) { P.heart(b, -10, 10, 1, 4, 0xff9ab8); b.line([-10, 5, 2], [-4, 2, 5], 'r', 1); b.line([-4, 2, 5], [0, 5, 5], 'r', 1); },   // ひもで むすんだ 小さな ハート
  partner(b) { P.heart(b, -6, 4, -5, 7, 'L', 2); },   // うしろに もう 1つの ハート
  vital(b) { P.plus(b, -10, 9, 3, 4, 'r'); },   // 十字（体力）
  spiritPact(b) { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.line([s * 7, 4 - k * 3, -1], [s * 14, 11 - k * 2.5, -1], k % 2 ? 'i' : 'w', 1); },   // 精霊の 羽
  giantHeart(b) { b.crystal(-6, 11, 0, 2, 4, 'c', 'i', 'a'); b.crystal(5, 11, 0, 2, 3, 'c', 'i', 'a'); b.crystal(-11, 5, 0, 2, 3, 'c', 'i', 'a'); },   // 氷の とげ
  // 十字（回復）
  mendEdge(b) { for (let k = 0; k <= 3; k++) { const w = 3 - k; b.box(-w, 10 + k, -1, w, 10 + k, 1, 'w'); b.box(-w, -10 - k, -1, w, -10 - k, 1, 'w'); b.box(-10 - k, -w, -1, -10 - k, w, 1, 'w'); b.box(10 + k, -w, -1, 10 + k, w, 1, 'w'); } },   // 4つの 先が 刃
  healFlash(b) { for (const [x, y] of [[-1, 1], [1, 1], [-1, -1]]) b.line([5 * x, 5 * y, 0], [12 * x, 12 * y, 0], 'f', 1); },   // ななめの 光
  mend(b) { b.hoop(0, 0, -1, 12, 12, 'y', false, 1); },   // 光の 輪
  smite(b) { for (const x of [-8, -4]) for (let k = 0; k <= 8; k++) { const w = round(2 - k * .25); b.box(x - w, -4 - k, -1, x + w, -4 - k, 2, k > 6 ? 'w' : 0xf1efe8); } },   // 腕の 下の 牙
  killBreath(b) { P.arc(b, -8, 8, 1, 3, 0, TAU * .85, 'm'); b.line([-11, 8, 1], [-13, 2, 1], 'm', 1); P.skull(b, 9, 10, 0); },   // 息の うずと どくろ
  mender(b) { b.line([0, 10, 0], [0, 13, 0], 'e', 1); b.orb(-4, 13, 0, 3, 1, 2, 'l'); b.orb(4, 12, 0, 3, 1, 2, 'm'); },   // 若葉
  spiritBreath(b) { P.wisp(b, -8, 9, 1); },   // 精霊
  lifeStrike(b) { P.blade(b, [-13, 13, 4], [-3, 3, 4]); b.line([-9, 5, 4], [-5, 9, 4], 'g', 1); },   // つきささる 剣
  // しずく
  ironSpring(b) { b.hoop(0, -3, 0, 10, 10, 's', true, 1); for (let j = 0; j < 8; j++) { const a = j * TAU / 8; b.put(11 * cos(a), -3, 11 * sin(a), 'w'); } },   // 鉄の 帯
  overflow(b) { P.drip(b, -6, 10, 2, 'L'); P.drip(b, -10, 4, 2, 'L'); P.drip(b, 5, 11, 2, 'L'); },   // あふれる しずく
  lifeDrop(b) { P.heart(b, -7, -3, 7, 5, 'r'); },   // ハート
  queenNectar(b) { b.hoop(0, 7, 0, 5, 5, 'y', true, 1); for (let j = 0; j < 5; j++) { const a = j * TAU / 5 + .3; b.box(5 * cos(a), 8, 5 * sin(a), 5 * cos(a), 12, 5 * sin(a), 'y'); b.put(5 * cos(a), 13, 5 * sin(a), 'r'); } },   // 王冠
};
