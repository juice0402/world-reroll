// 武器の 2本目・3本目の 形の ちがい（指南書 40）：きほんの 形（data/volumes.js）に 足す 部品。色は WLOOK の pal で ぬりかえた あとの 文字を 使う
// ふやす とき：ここに 武器の id で 1つ（b＝道具・o＝作り分け。双刃と フリッパーは 片手ぶん／2つ ならびの 両方で 呼ばれる）
const { abs, round, cos, sin } = Math;
const dag = (o, f) => { if (o.one) f(0, 0, 1); else { f(-5, 3, 1); f(5, -3, -1); } };          // 双刃の 1本ずつ（X・Z・上下）
const flip = (o, f) => { for (const q of o.one ? [0] : [-1, 1]) f(q * 6, -q * 3, q * 3); };   // フリッパーの 片方ずつ
export const VARIANT = {
  moltenSword(b) { for (let y = -2; y <= 14; y += 4) { b.box(4, y, 0, 4, y + 1, 0, 'o'); b.put(5, y + 1, 0, 'f'); b.box(-4, y + 2, 0, -4, y + 3, 0, 'o'); b.put(-5, y + 3, 0, 'f'); } b.orb(0, 20, 0, 1, 2, 1, 'f'); },   // 刃から 炎が 立つ
  echoSword(b) { b.crystal(-6, 6, 0, 1, 3); b.crystal(6, 11, 0, 1, 3); b.crystal(-5, 15, 0, 1, 2); b.hoop(0, 6, 0, 8, 3, 'i', true); },   // まわりに 結晶の かけらと 反響の 輪
  frostTwin(b, o) { dag(o, (X, Z, f) => { b.crystal(X, 15 * f, Z, 1, 2, 's', 'w', 'd'); for (const q of [-1, 1]) b.crystal(X + 5 * q, -6 * f, Z, 1, 2, 'l', 'm', 'e'); }); },   // つららの 切っ先と つば
  shadeTwin(b, o) { dag(o, (X, Z, f) => { b.box(X + 2, 10 * f, Z, X + 3, 11 * f, Z, 's'); b.put(X + 3, 12 * f, Z, 'w'); b.put(X - 3, 6 * f, Z, 'd'); b.orb(X - 4, -5 * f, Z, 2, 1, 1, 0x8fd06a); }); },   // かぎ形の 刃と 葉の つば
  sandLongbow(b, o) { for (const q of [-1, 1]) { b.line([-7, 16 * q, 0], [-10, 20 * q, 0], 'h', 1); b.orb(-10, 20 * q, 0, 1, 1, 1, 'y'); b.box(5, 5 * q, -1, 7, 6 * q, 1, 'g'); } },   // 長い 弓の はしと 金の 巻き
  crystalBow(b) { for (const q of [-1, 1]) { b.crystal(-7, 19 * q, 0, 2, 3, 'l', 'm', 'e'); b.crystal(2, 9 * q, 2, 1, 2, 'l', 'm', 'e'); } },   // 弓の はしと 腕に 結晶
  sandFort(b) { b.box(-4, -5, 5, 4, 3, 5, 'w'); for (const x of [-4, 0, 4]) b.box(x - 1, 4, 5, x + 1, 5, 5, 'w'); b.box(-1, -5, 6, 1, -1, 6, 'k'); b.box(-5, -6, 5, 5, -6, 5, 'd'); },   // 砂の 城の 紋章
  mistStaff(b) { b.hoop(0, 12, 0, 9, 9, 'y'); b.hoop(0, 12, 1, 9, 9, 'w'); b.orb(-10, 5, 0, 2, 1, 2, 'w'); b.orb(10, 18, 0, 2, 1, 2, 'w'); b.orb(-7, 20, 1, 1, 1, 1, 'i'); },   // 霧の 輪
  prismStaff(b) { b.crystal(-7, 15, 0, 2, 4); b.crystal(7, 15, 0, 2, 4); b.crystal(0, 21, 0, 1, 3); },   // 3つの プリズム
  crimsonBlade(b) { for (let y = -3; y <= 9; y += 4) { b.orb(6, y, 0, 1, 1, 1, 'gs2'); b.orb(-6, y + 2, 0, 1, 1, 1, 'gs1'); } b.crystal(0, -7, 3, 2, 2, 'o', 'f', 'r'); },   // 波うつ 刃
  hornBlade(b) { for (const q of [-1, 1]) { b.line([8 * q, -6, 0], [11 * q, -1, 0], 'gs1', 1); b.line([11 * q, -1, 0], [10 * q, 4, 0], 'gs1'); b.put(10 * q, 5, 0, 'w'); } for (let y = -2; y <= 10; y += 4) b.box(-4, y, 1, 4, y, 1, 'gs3'); },   // つばの 角と 刃の 節
  scorpSpear(b) { for (const q of [-1, 1]) b.line([q, 13, 0], [5 * q, 10, 0], 's'); b.line([0, 22, 0], [3, 25, 0], 'd'); b.put(4, 25, 0, 'w'); b.orb(0, 11, 2, 1, 1, 1, 'r'); },   // かえしと 曲がった 毒針
  icicleSpear(b) { b.crystal(-3, 12, 0, 1, 3, 's', 'w', 'd'); b.crystal(3, 13, 0, 1, 3, 's', 'w', 'd'); b.crystal(0, 24, 0, 1, 3, 's', 'w', 'd'); },   // つららの 穂先
  emberAxe(b) { for (let x = -3; x >= -9; x--) { const h = round(2 + (-x - 3) * .8), dp = x <= -8 ? 0 : 1; for (let y = 6 - h; y <= 6 + h; y++) for (let z = -dp; z <= dp; z++) b.put(x, y, z, x <= -8 ? 'w' : 's'); } b.crystal(0, 6, 3, 2, 2, 'o', 'f', 'r'); },   // 両刃と 炎の 石
  elderAxe(b) { b.line([0, 11, 0], [0, 14, 0], 'e'); b.orb(-2, 15, 0, 2, 1, 1, 0x46d967); b.orb(2, 16, 0, 2, 1, 1, 0xc4ff85); for (let y = -12; y <= 0; y += 3) b.put(2 * cos(y), y, 2 * sin(y), 0x46d967); },   // 芽と 柄の つる
  quakeHammer(b) { for (const q of [-1, 1]) for (let k = 0; k < 3; k++) b.box((11 + k) * q, 9 + k, -3 + k, (11 + k) * q, 14 - k, 3 - k, 's'); b.line([-6, 15, 6], [-2, 10, 6], 'k'); b.line([-2, 10, 6], [-5, 7, 6], 'k'); b.line([3, 16, 6], [6, 11, 6], 'k'); },   // 打つ 面の とげと ひび
  iceBreaker(b) { for (let k = 0; k < 5; k++) b.box(-10 - k, 9 + k * .6, -2 + k * .5, -10 - k, 14 - k * .6, 2 - k * .5, k > 3 ? 'w' : 's'); b.crystal(-3, 20, 0, 2, 3, 'o', 'f', 'r'); b.crystal(4, 19, 0, 1, 2, 'o', 'f', 'r'); },   // うしろの つるはしと 氷
  sandCrossbow(b) { for (const q of [-1, 1]) { b.line([q * 13, 1, 3], [q * 16, 1, -1], 'b', 1); b.line([2 * q, 3, -4], [2 * q, 3, 12], 'y'); b.box(2 * q, 2, 12, 2 * q, 4, 13, 's'); } },   // 広い 弓と 3本の 矢
  eyeCrossbow(b) { b.box(0, 3, -1, 0, 5, -1, 'g'); b.box(0, 3, 4, 0, 5, 4, 'g'); b.orb(0, 7, 1, 2, 2, 3, 'b'); b.crystal(0, 7, 4, 1, 1, 0x2ddde9, 0xffffff, 0x2476c4); },   // 目の ような 照準
  frostClaw(b, o) { flip(o, (x, y, z) => { for (let k = -1; k <= 1; k++) b.crystal(x + 4 * k, y + 10 - abs(k), z + 1, 1, 3, 0x9fe4ff, 0xffffff, 0x4a9ad8); }); },   // 氷の 爪
  ironGauntlet(b, o) { flip(o, (x, y, z) => { for (let k = -1; k <= 1; k++) b.orb(x + 4 * k, y + 2, z + 5, 1, 1, 1, 0xffdf74); b.box(x - 5, y - 3, z + 4, x + 5, y - 2, z + 4, 0xd8dde8); b.box(x - 7, y - 8, z - 5, x + 7, y - 7, z + 5, 0x4a5058); }); },   // 鋲と 板の 手甲
  frostSled(b) { for (const q of [-1, 1]) { b.line([q * 9, 2, -4], [q * 14, 5, 5], 't', 1); b.crystal(q * 14, 6, 6, 1, 2, 0x9fe4ff, 0xffffff, 0x4a9ad8); } b.crystal(0, 5, -15, 2, 3, 0x9fe4ff, 0xffffff, 0x4a9ad8); },   // 左右の 翼と 氷の かざり
  moltenSled(b) { b.box(-9, -3, -15, 9, 3, -14, 'd'); b.box(-9, 4, -15, 9, 4, -14, 's'); b.box(-7, -1, -16, 7, 1, -16, 'k'); for (const q of [-1, 1]) { b.orb(6 * q, 4, 13, 1, 2, 1, 'r'); b.put(6 * q, 6, 13, 0xffdb32); } },   // 前の 鉄の すきと うしろの 火
};
