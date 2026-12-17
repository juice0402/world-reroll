// 品ごとの アイコンの 部品 その2（voliconvars.js の つづき・小さな 部品 P も ここ）
// 波・雪の 結晶・羽・鈴・指輪・牙・泡・星・爆発・風・葉・矢・剣・くつ・かたまり・かけらと、品ごとの 形（data/volshapes.js の 後半）に 足す 部品
const { cos, sin, round, PI } = Math, TAU = PI * 2, DEG = PI / 180;
export const max1 = v => v < 1 ? 1 : v;

// 小さな 部品
export const P = {
  drip(b, x, y, z, c = 'l') { b.orb(x, y, z, 2, 2, 2, c); b.box(x, y + 2, z, x, y + 3, z, c); b.put(x - 1, y + 1, z + 2, 'w'); },   // しずく
  fire(b, x, y, z, s = 1) { b.orb(x, y, z, round(3 * s), round(3 * s), 2, 'o'); for (let k = 1; k <= round(4 * s); k++) b.orb(x - k * .3, y + 2 + k, z, max1(round(3 * s * (1 - k / (4 * s + 1)))), 1, 1, 'o'); b.orb(x, y, z + 1, max1(round(2 * s)), max1(round(2 * s)), 1, 'f'); b.put(x, y, z + 2, 'w'); },   // 小さな 炎
  plus(b, x, y, z, r, c, c2 = 'w') { b.box(x - r, y - 1, z - 1, x + r, y + 1, z + 1, c); b.box(x - 1, y - r, z - 1, x + 1, y + r, z + 1, c); b.box(x - r + 1, y, z + 2, x + r - 1, y, z + 2, c2); b.box(x, y - r + 1, z + 2, x, y + r - 1, z + 2, c2); },   // 十字
  heart(b, x, y, z, s, c, d = 1) { for (let i = -s - 1; i <= s + 1; i++) for (let j = -s - 1; j <= s + 1; j++) { const u = i / s, v = (j + s * .25) / s, f = (u * u + v * v - 1) ** 3 - u * u * v * v * v; if (f <= 0) b.box(x + i, y + j, z - d, x + i, y + j, z + d, i < 0 && j > 0 ? 'w' : c); } },   // 小さな ハート
  spark(b, x, y, z, r, c = 'w', c2 = 'y') { b.box(x - r, y, z - 1, x + r, y, z + 1, c); b.box(x, y - r, z - 1, x, y + r, z + 1, c); b.orb(x, y, z, 2, 2, 1, c2, true); },   // 4つの 光
  wisp(b, x, y, z) { b.orb(x, y, z, 3, 3, 3, 'i'); b.orb(x - 1, y - 3, z, 2, 2, 2, 'i'); b.orb(x - 2, y - 5, z, 1, 1, 1, 'i'); b.put(x - 1, y + 1, z + 3, 'k'); b.put(x + 1, y + 1, z + 3, 'k'); b.put(x - 1, y + 2, z + 2, 'w'); },   // 精霊
  skull(b, x, y, z) { b.orb(x, y, z, 3, 3, 3, 0xeee5cf); b.box(x - 2, y - 4, z - 1, x + 2, y - 3, z + 2, 0xc4b691); b.box(x - 2, y, z + 3, x - 1, y, z + 3, 'k'); b.box(x + 1, y, z + 3, x + 2, y, z + 3, 'k'); },   // どくろ
  blade(b, A, B, c = 's') { b.line(A, B, c, 1); b.line([A[0] - 1, A[1], A[2] + 2], [B[0] - 1, B[1], B[2] + 2], 'w'); },   // 刃
  bolt(b, pts, c = 'f') { for (let i = 1; i < pts.length; i++) { b.line(pts[i - 1], pts[i], c, 1); b.line([pts[i - 1][0], pts[i - 1][1] + 1, pts[i - 1][2] + 1], [pts[i][0], pts[i][1] + 1, pts[i][2] + 1], 'w'); } },   // いなずま
  arc(b, x, y, z, r, a0, a1, c, t = 1) { for (let i = 0; i <= 60; i++) { const a = a0 + (a1 - a0) * i / 60; b.orb(x + r * cos(a), y + r * sin(a), z, t, t, t, c); } },   // 弧
  cutTop(b, y0) { for (let x = -6; x <= 6; x++) for (let y = y0; y <= 15; y++) for (let z = -6; z <= 6; z++) b.cut(x, y, z); },   // 上を けずる（指輪の 石を とりかえる）
};

export const IVAR2 = {
  // 波（まわりに 広がる 品）：左の まん中が 波の もと
  echoHit(b) { P.blade(b, [-4, 0, 1], [-12, 0, 1]); b.box(-12, -3, 0, -11, 3, 2, 'g'); b.box(-13, -1, 0, -13, 1, 2, 'h'); },   // もとに 剣
  shock(b) { P.arc(b, -7, 0, 0, 4, 125 * DEG, 235 * DEG, 'C'); P.arc(b, -7, 0, 0, 7, 135 * DEG, 225 * DEG, 'D'); },   // 左にも 広がる
  echo(b) { P.spark(b, -9, 0, 2, 4, 'y', 'w'); },   // もとに 会心の 光
  ripplePin(b) { b.line([-12, -9, 3], [8, 7, 3], 's', 1); b.orb(-12, -9, 3, 2, 2, 2, 'r'); },   // ブローチの 針
  spiritEcho(b) { P.wisp(b, -10, 1, 1); },   // もとに 精霊
  elemEcho(b) { b.orb(-10, 6, 1, 2, 2, 2, 'o'); b.orb(-13, 0, 1, 2, 2, 2, 'c'); b.orb(-10, -6, 1, 2, 2, 2, 'l'); },   // 3つの 属性の 玉
  critWave(b) { for (const a of [-40, 0, 40]) for (let r = 13; r <= 16; r++) { const k = max1(round(17 - r) - 1); b.orb(-7 + r * cos(a * DEG), r * sin(a * DEG), 0, 1, k, 1, r > 15 ? 'w' : 'y'); } },   // 外の 波に とげ
  healWave(b) { P.plus(b, -9, 0, 2, 4, 'l'); },   // もとに 十字
  // 雪の 結晶（氷の 品）
  frostMark(b) { b.hoop(0, 0, 1, 11, 11, 'r', false, 1); },   // ねらいの 輪
  frostBreath(b) { b.orb(-10, 9, 2, 3, 3, 2, 'w'); b.orb(-6, 11, 2, 3, 2, 2, 'w'); b.orb(-12, 5, 2, 2, 2, 2, 'i'); },   // 白い 息
  chill(b) { b.box(-13, 4, 2, -11, 12, 3, 'r'); b.box(-13, 0, 2, -11, 2, 3, 'r'); },   // びっくりの 印
  frostBloom(b) { for (let j = 0; j < 6; j++) { const a = j * TAU / 6; b.orb(5 * cos(a), 5 * sin(a), 3, 3, 3, 1, 'p'); } b.orb(0, 0, 4, 2, 2, 1, 'y'); b.line([-6, -6, 1], [-13, -13, 1], 's', 1); },   // 花と 留め針
  core(b) { b.orb(0, 0, 0, 6, 6, 6, 'i'); b.orb(-2, 2, 3, 3, 3, 3, 'w'); },   // まん中の しん
  // 羽
  featherPin(b) { b.line([-9, 6, 2], [9, -6, 2], 's', 1); b.orb(-10, 7, 2, 2, 2, 2, 'r'); },   // 留め針
  stormTail(b) { for (const E of [[-12, 6], [10, -3]]) for (let i = 0; i <= 20; i++) { const t = i / 20; b.orb(-7 + (E[0] + 7) * t, -11 + (E[1] + 11) * t + 2 * sin(PI * t), 0, max1(round(2.2 * (1 - t))), max1(round(2.2 * (1 - t))), 1, t > .7 ? 'L' : 'C'); } },   // 3本の 房
  snowFur(b) { for (const [x, y, r] of [[-8, -9, 4], [-4, -11, 3], [-10, -5, 3], [-11, -11, 3]]) b.orb(x, y, 1, r, r, r, 'w'); },   // ふわふわの 毛
  owlPlume(b) { for (let k = 0; k < 5; k++) { const t = .3 + k * .14, x = -8 + 16 * t + 2 * sin(t * PI), y = -12 + 24 * t; b.line([x - 6, y + 4, 2], [x + 6, y - 4, 2], 'D', 1); } },   // しまもよう
  owlQuill(b) { for (let k = 0; k < 4; k++) { const t = .36 + k * .16, x = -8 + 16 * t + 2 * sin(t * PI), y = -12 + 24 * t; b.line([x - 5, y + 3, 2], [x + 5, y - 3, 2], 'D'); } b.box(-12, -13, -1, -5, -10, 2, 'g'); b.orb(-9, -12, 3, 1, 1, 1, 'r'); },   // しまと 髪どめ
  // 鈴
  bellCharm(b) { for (let y = 8; y <= 14; y++) b.orb(0, y, 0, 2, 1, 2, y > 12 ? 'b' : 'h'); },   // 手で もつ 柄
  thankBell(b) { for (const s of [-1, 1]) b.hoop(s * 4, 12, 0, 3, 2, 'r', false, 1); b.orb(0, 12, 1, 2, 2, 2, 'r'); b.line([-1, 11, 1], [-5, 6, 3], 'r', 1); },   // リボン
  sproutBell(b) { b.line([0, 12, 0], [0, 14, 0], 'e', 1); b.orb(-5, 13, 0, 4, 1, 2, 'l'); b.orb(5, 13, 0, 4, 1, 2, 'm'); },   // 若葉
  // 指輪（石を とりかえる）
  frostRing(b) { for (const [x, y] of [[-5, -11], [0, -12], [5, -11]]) b.crystal(x, y, 0, 2, 2, 'c', 'i', 'a'); },   // つらら
  thunderRing(b) { P.cutTop(b, 6); P.bolt(b, [[3, 14, 0], [-3, 10, 0], [2, 10, 0], [-3, 5, 0]]); },   // いなずまの 石
  emberRing(b) { P.cutTop(b, 7); P.fire(b, 0, 8, 0, 1); },   // 炎の 石
  venomRing(b) { P.cutTop(b, 6); P.drip(b, 0, 8, 0, 'v'); b.orb(-5, 13, 1, 1, 1, 1, 'l'); b.orb(5, 11, 1, 1, 1, 1, 'l'); },   // 毒の しずくの 石と 泡
  stormCharm(b) { b.orb(-5, 11, 0, 4, 3, 3, 'w'); b.orb(1, 13, 0, 4, 3, 3, 'w'); b.orb(6, 11, 0, 3, 2, 3, 0xc9d4e2); b.box(-8, 8, -2, 8, 9, 2, 0xb4c0d2); },   // 上に 雷雲
  plainRing(b) { P.cutTop(b, 6); },   // 石の ない 輪だけ
  lifeRing(b) { P.cutTop(b, 7); P.heart(b, 0, 10, 0, 4, 'C', 2); },   // ハートの 石
  ironHeart(b) { P.cutTop(b, 6); for (let y = 6; y <= 13; y++) { const w = y < 9 ? y - 5 : 4; b.box(-w, y, -2, w, y, 2, y === 13 ? 'w' : 's'); } b.box(-1, 8, 3, 1, 11, 3, 'C'); },   // 鉄の 盾の 石
  elderRing(b) { P.cutTop(b, 6); b.line([0, 6, 0], [0, 10, 0], 'e', 1); b.orb(-4, 11, 0, 4, 2, 2, 'l'); b.orb(4, 13, 0, 4, 2, 2, 'm'); },   // 芽
  // 牙
  venomFang(b) { P.drip(b, -8, 2, 1); P.drip(b, -4, -6, 1); b.orb(-4, 11, 0, 6, 2, 6, 'l'); },   // 毒の しずく
  leech(b) { for (let j = 0; j <= 20; j++) { const t = j / 20, r = max1(round(4 * (1 - t) ** .8)); b.orb(-6 - 6 * t * t, 9 - 19 * t, -2, r, 1, r, 'C'); } },   // 2本目の 牙
  amberFang(b) { for (let x = -14; x <= 2; x++) for (let y = -2; y <= 14; y++) { const r = Math.hypot(x + 6, y - 6); if (r <= 8) b.box(x, y, -7, x, y, -6, r > 6.4 ? 'y' : r < 2 ? 'C' : 0x6a3a20); } },   // うしろの メダル
  // 泡（守りの 膜）
  shell(b) { b.hoop(0, 0, 0, 12, 12, 'v', true, 1); for (let j = 0; j < 8; j++) { const a = j * TAU / 8; b.put(12 * cos(a), 1, 12 * sin(a), 'p'); } },   // 呪文の 帯
  wide(b) { for (const a of [90, 180, 135]) { const c = cos(a * DEG), s = sin(a * DEG); for (let k = 0; k < 4; k++) { const r = 10 + k, w = 4 - k; b.line([r * c - w * s, r * s + w * c, 0], [r * c + w * s, r * s - w * c, 0], k > 2 ? 'r' : 'o', 1); } } },   // 外むきの 矢じり
  arcane(b) { P.blade(b, [-13, 13, 2], [2, -2, 2]); b.line([-10, 7, 2], [-7, 10, 2], 'g', 1); },   // 刺さった 剣
  rampart(b) { for (let j = 0; j < 16; j++) { const a = j * TAU / 16; b.box(12 * cos(a) - 1, j % 2 ? -7 : -7, 12 * sin(a) - 1, 12 * cos(a) + 1, j % 2 ? -4 : -1, 12 * sin(a) + 1, j % 2 ? 's' : 'd'); } },   // 城壁の 輪
  spillGuard(b) { P.drip(b, -6, 12, 2, 'm'); P.drip(b, -11, 8, 2, 'm'); },   // あふれる しずく
  snowCharm(b) { b.hoop(0, 12, 0, 3, 2, 'h', false, 1); for (let y = -13; y <= -10; y++) b.box(-1, y, -1, 1, y, 1, y < -11 ? 'r' : 'g'); },   // ひもと ふさ
  farCrystal(b) { for (let y = -13; y <= -9; y++) { const r = y < -11 ? 6 : 4; for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) if (i * i + k * k <= r * r) b.put(i, y, k, y === -13 ? 'g' : 'y'); } },   // 金の 台
  // 星
  counter(b) { P.arc(b, 0, 0, 2, 13, 100 * DEG, 200 * DEG, 'w'); b.line([-13, -5, 2], [-9, -3, 2], 'w', 1); b.line([-13, -5, 2], [-14, -1, 2], 'w', 1); },   // 返る 矢
  keen(b) { b.hoop(0, 1, 1, 13, 13, 'r'); for (const [x, y] of [[0, 13], [-13, 1], [0, -11]]) b.box(x - 1, y - 1, 0, x + 1, y + 1, 2, 'r'); },   // ねらいの 印
  backlash(b) { for (let j = 0; j < 4; j++) { const a = (54 + 72 * j) * DEG; b.crystal(11 * cos(a), 1 + 11 * sin(a), 0, 2, 2, 'c', 'i', 'a'); } },   // われた 膜の かけら
  starShard(b) { P.spark(b, -11, 10, 0, 3); P.spark(b, 10, 12, 0, 2); },   // 小さな 光
  starGuard(b) { for (let x = -13; x <= 13; x++) for (let y = -13; y <= 12; y++) { const w = 12 - Math.max(0, -y - 2) * .95; if (Math.abs(x) <= w) b.box(x, y, -5, x, y, -4, Math.abs(x) > w - 2 || y > 10 ? 'y' : 'g'); } },   // うしろの 盾
  // 爆発
  heavy(b) { for (let y = 5; y <= 12; y++) { const w = y > 10 ? 3 : 4; b.box(-9 - w, y, -3, -9 + w, y, 3, y === 12 ? 'n' : 'd'); } b.hoop(-9, 13, 0, 2, 1, 'd', false, 1); b.box(-10, 7, 4, -8, 9, 4, 'w'); },   // おもり
  killShock(b) { P.skull(b, -9, 9, 2); },   // どくろ
  venomBurst(b) { for (const [x, y] of [[-10, 8], [-5, 12], [-12, 2]]) b.hoop(x, y, 2, 2, 2, 'l', false, 1); P.drip(b, 4, 12, 2); },   // 毒の あわ
  wallBreak(b) { for (const [x, y, z] of [[-12, 8, 0], [-7, 12, 1], [-13, -1, 2], [3, 13, 0]]) { b.box(x - 1, y - 1, z - 1, x + 1, y, z + 1, 's'); b.box(x - 1, y + 1, z - 1, x + 1, y + 1, z + 1, 'd'); } },   // とぶ れんが
  // 風
  quick(b) { P.blade(b, [9, 1, 0], [12, 12, 0]); b.box(7, 0, -1, 11, 1, 1, 'g'); },   // 小さな 剣
  windStep(b) { b.orb(-8, -11, 2, 4, 2, 2, 'D'); for (const x of [-12, -8, -4]) b.orb(x, -7, 2, 2, 1, 1, 'D'); },   // 足あと
  fleetWind(b) { for (const [x, y, r] of [[-10, -9, 3], [-5, -11, 2], [-13, -5, 2]]) b.orb(x, y, 1, r, r, r, 'n'); },   // 土けむり
  stormBand(b) { b.hoop(-3, 3, 0, 11, 6, 'g', true, 1); for (const a of [60, 120, 90]) b.orb(-3 + 11 * cos(a * DEG), 3, 6 * sin(a * DEG) + 1, 1, 1, 1, 'r'); },   // 腕輪
  // 葉
  spiritLeaf(b) { for (const [x, y] of [[-9, 6], [-5, 11], [-12, 1]]) { b.orb(x, y, 2, 2, 2, 2, 'i'); b.put(x - 1, y + 1, 4, 'w'); } },   // 光の 粒
  herbPin(b) { b.line([-12, 4, 3], [9, -6, 3], 's', 1); b.orb(-12, 4, 3, 2, 2, 2, 'g'); P.drip(b, -9, 9, 1, 'v'); },   // 留め針と 毒
  leaf(b) { for (const E of [[-12, 7], [11, 0]]) for (let i = 0; i <= 20; i++) { const t = i / 20; b.orb(-7 + (E[0] + 7) * t, -10 + (E[1] + 10) * t + 3 * sin(PI * t), 0, max1(round(2 * sin(PI * t) + .4)), 1, 1, t > .5 ? 'L' : 'C'); } b.hoop(-8, -11, 0, 2, 2, 'h', true, 1); },   // 3まいの たば
  gleaf(b) { P.spark(b, -10, 8, 2, 3); P.spark(b, 2, 13, 0, 2); },   // 光
  // 矢
  pierce(b) { b.box(-8, -2, -3, 8, 1, 3, 'h'); b.box(-8, 2, -3, 8, 2, 3, 't'); },   // つらぬいた 板
  reach(b) { for (const [x, y0, y1] of [[-5, -10, 2], [-9, -6, 6], [5, -12, -2]]) b.box(x - 1, y0, 0, x, y1, 1, 'w'); },   // 速さの 線
  streamShot(b) { for (const y of [-6, 1]) for (let k = 0; k <= 4; k++) b.box(-5 + k, y + k, -1, 5 - k, y + k, 1, k ? 'C' : 'L'); },   // 矢じりの 列
  venomNeedle(b) { P.drip(b, -6, 5, 1); P.drip(b, 5, 3, 1); },   // 毒の しずく
  twinShot(b) { b.line([-8, -13, 0], [-8, 5, 0], 'h', 1); for (let y = 5; y <= 11; y++) { const a = round((11 - y) * .6); b.box(-8 - a, y, -1, -8 + a, y, 1, 'L'); } },   // ならぶ 2本目
  // 剣
  sharp(b) { P.spark(b, -8, 11, 1, 4); P.spark(b, -7, 1, 1, 3); },   // 光る 刃
  frostEdge(b) { for (const y of [12, 4, -3]) b.crystal(-5, y, 0, 2, 3, 'c', 'i', 'a'); },   // 氷の かけら
  venomEdge(b) { P.drip(b, -6, -12, 1); P.drip(b, -5, 5, 1); b.line([0, 6, 3], [0, 14, 3], 'l', 1); },   // 毒
  boltEdge(b) { P.bolt(b, [[-5, 15, 0], [-10, 9, 0], [-5, 8, 0], [-10, 0, 0]]); },   // いなずま
  flameEdge(b) { P.fire(b, -6, 2, 0); P.fire(b, -6, 10, 0, .8); },   // 炎
  // くつ・かたまり・かけら
  swift(b) { for (let k = 0; k < 3; k++) b.line([5, 6 - k * 3, -5], [8, 12 - k * 2, -12], k ? 'i' : 'w', 1); },   // かかとの 羽
  ember(b) { P.fire(b, -4, 8, 2, .8); P.fire(b, 4, 9, 0, .6); },   // 立つ 火
  magma(b) { for (const [x, z] of [[-5, 5], [2, 7], [6, 3]]) { b.line([x, -4, z], [x, -11, z], 'o', 1); b.orb(x, -12, z, 1, 1, 1, 'f'); } b.line([-5, 5, 5], [4, 0, 7], 'f', 1); },   // とけて たれる（光る すじは 岩の おもてに そわせる）
  pierceShard(b) { b.hoop(0, 1, 0, 9, 9, 's', true, 1); b.hoop(0, 2, 0, 9, 9, 'w', true); },   // つらぬいた 板の 輪
  iceBreak(b) { for (const [x, y, z] of [[-11, 9, 0], [-7, 13, 1], [-13, 3, 2]]) b.crystal(x, y, z, 1, 2, 'c', 'i', 'a'); b.line([-2, 12, 6], [1, 4, 6], 'k'); b.line([1, 4, 6], [-2, -2, 6], 'k'); },   // とぶ かけらと ひび
  giantCore(b) { b.orb(0, 1, 2, 4, 4, 4, 'i'); b.orb(-1, 2, 5, 2, 2, 2, 'w'); b.hoop(0, 1, 0, 10, 10, 'a', true, 1); },   // 光る しんと 輪
  frost(b) { P.spark(b, -10, 9, 0, 3, 'i', 'w'); },   // 冷たい 光
  // 品ごとの 形に 足す 部品
  chainBolt(b) { P.bolt(b, [[-3, 1, 0], [-9, 4, 0], [-8, -2, 0], [-13, -1, 0]], 'C'); },   // わかれる いなずま
  wildfire(b) { P.fire(b, -10, -8, 0, 1.2); },   // うつった 小さな 火
  kindle(b) { b.box(-8, -13, -3, 8, -11, 3, 'b'); b.box(-8, -10, -3, 8, -10, 3, 'h'); b.orb(-5, -12, 4, 2, 1, 1, 'f'); },   // 炭の 台
  emberAura(b) { b.hoop(0, -10, 0, 12, 8, 'o', true, 1); b.hoop(0, -9, 0, 12, 8, 'f', true); },   // まわりの 炎の 輪
  cinderCharm(b) { b.hoop(-4, 11, 0, 3, 2, 'y', false, 1); for (const [x, y] of [[-9, 8], [-11, 3], [-11, -2]]) b.orb(x, y, 0, 1, 1, 1, 'g'); },   // つるす 輪と ひもの 玉   // つるす 輪
  emberHeart(b) { P.heart(b, 0, -5, 4, 4, 'r', 2); b.orb(-11, 7, 0, 2, 2, 2, 'f'); b.orb(10, 9, 0, 1, 2, 1, 'f'); },   // まん中の 火の しん
  aimMark(b) { b.hoop(0, 1, 0, 13, 11, 'r', false, 1); for (const [x, y] of [[0, 12], [0, -10]]) b.box(x - 1, y - 1, -1, x + 1, y + 1, 1, 'r'); },   // ねらいの 輪
  crystalEye(b) { b.hoop(-9, 10, 0, 2, 2, 'y', false, 1); b.line([0, -8, 0], [0, -10, 0], 'y', 1); b.crystal(0, -12, 1, 2, 2, 'p', 'w', 'v'); },   // 耳の 金具と 下げる 石
  focus(b) { b.line([-13, 13, 10], [0, 1, 4], 'h', 1); for (const q of [-1, 1]) b.line([-13, 13, 10], [-13 + (q > 0 ? 4 : 0), 13 - (q > 0 ? 0 : 4), 10], 'w', 1); },   // まん中に 矢
  emberCrown(b) { for (const j of [0, 1, 4]) { const a = PI / 2 + j * TAU / 5; P.fire(b, 9 * cos(a), 8, 9 * sin(a), .6); } },   // 冠の 先に 炎
  hornCrest(b) { for (let x = -12; x <= 0; x++) for (let y = -14; y <= -2; y++) { const r = Math.hypot(x + 6, y + 8); if (r <= 6) b.box(x, y, 6, x, y, 7, r > 4.6 ? 'y' : 'g'); } b.orb(-6, -8, 8, 2, 2, 1, 'r'); },   // 根もとの 紋章
  scorpShell(b) { [[0, 9], [-4, 12], [-9, 12], [-12, 8]].forEach(([x, y], i) => b.orb(x, y, 6, 3, 3, 3, i % 2 ? 'D' : 'L')); b.line([-12, 5, 6], [-9, 2, 8], 'r', 1); },   // 毒の 尾
  magmaPlate(b) { b.line([-7, 7, 6], [-2, 1, 7], 'o', 1); b.line([-2, 1, 7], [-5, -6, 6], 'o', 1); b.line([4, 8, 6], [7, 0, 5], 'f', 1); for (const x of [-4, 2]) { b.line([x, -12, 1], [x, -14, 1], 'o', 1); } },   // 溶岩の ひびと したたり
  magmaShell(b) { for (const s of [-1, 1]) { b.box(s * 7 - 1, 9, -1, s * 7 + 1, 14, 2, 'h'); b.box(s * 7 - 2, 9, 3, s * 7 + 2, 10, 4, 'g'); } b.line([-5, 3, 7], [3, -3, 7], 'o', 1); },   // 肩の ベルトと 溶岩の ひび
  clawWard(b) { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const r = Math.hypot(i, j); if (r <= 4.4) b.box(-10 + i, 9 + j, 1, -10 + i, 9 + j, 2, r > 3.2 ? 'y' : 's'); } },   // 小さな 盾
  killClock(b) { for (const s of [-1, 1]) { P.blade(b, [s * 5, -5, -4], [s * 12, 12, -4]); b.line([s * 7, -2, -4], [s * 3, -4, -4], 'g', 1); } },   // うしろで 交わる 剣
  recast(b) { P.arc(b, 0, 0, 0, 12.5, 30 * DEG, 300 * DEG, 'l'); for (let k = 0; k < 4; k++) b.box(8 + k, 6 + k, -1, 14 - k, 6 + k, 1, 'l'); },   // 回る 矢じるし
  huntBeat(b) { for (let j = 0; j <= 12; j++) { const r = max1(round(3 * (1 - j / 12))); b.orb(-9 + j * .3, 12 - j, 0, r, 1, r, j > 9 ? 'w' : 0xf1efe8); } },   // 牙
  miasma(b) { for (const [x, y, r] of [[-5, 12, 2], [-9, 10, 2], [-12, 6, 2]]) b.orb(x, y, 1, r, r, r, 'm'); },   // 毒の けむり
};
