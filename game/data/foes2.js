// 火山・森林・結晶洞窟の 敵と、特別な 世界の 敵（指南書 39・38）。書き方は data/foes.js と 同じ（こま A／B・poses・atk・look・quirk・die）
// 火山：溶岩甲虫（殻の すきまが 光る・かむ）・火の精霊（浮いて 撃つ）／森林：若葉の精（ころころ・かむ）・フクロウ術師（首を かしげる・撃つ）
// 結晶洞窟：結晶カニ（横あし・はさむ）・結晶の精（浮いて 撃つ）／スライム大発生：スライム（よわい・たくさん）／黄金郷：宝箱（動かない・たくさん 落とす）
const pair = (b) => [b, [b[0], b[1], b[2], -b[3], b[4], b[5], b[6]]];
const mv = (ps, dx, dy, dz) => ps.map(b => [b[0], b[1], b[2], b[3] + dx, b[4] + dy, b[5] + dz, b[6]]);
const legs6 = (s, w = .32) => [-1, 1].flatMap(sg => [.14, -.02, -.18].flatMap((z, i) => { const q = z + (i % 2 ? -s : s) * sg; return [[.2, .05, .05, sg * w, .1, q, 'b'], [.05, .1, .05, sg * (w + .1), .05, q, 'b']]; }));

// 溶岩甲虫：黒い 殻に 橙の すじ・前に 角
const BTL_SHELL = [[.62, .28, .7, 0, .32, -.04, 'a'], [.5, .12, .56, 0, .5, -.04, 'a'], [.04, .05, .62, 0, .565, -.04, 'g'], [.52, .04, .04, 0, .44, .24, 'g'], [.4, .04, .04, 0, .44, -.3, 'g']];
const BTL_HEAD = [[.34, .2, .22, 0, .26, .4, 'b'], [.08, .16, .08, 0, .42, .5, 'c'], [.06, .06, .1, 0, .5, .58, 'c'], ...pair([.06, .05, .03, -.09, .3, .515, 'e'])];
// 火の精霊：橙 → 黄 → うすい 黄 の 炎・小さな 目
const FLAME = (k) => [[.36, .36, .3, 0, .3, 0, 'a'], [.28, .3 + k * .06, .24, 0, .6, 0, 'b'], [.16, .22, .16, .04 - k * .08, .86 + k * .04, 0, 'c'],
  [.12, .16, .12, -.2, .46 + k * .06, 0, 'a'], [.1, .14, .1, .2, .52 - k * .06, -.02, 'b'], ...pair([.06, .08, .03, -.08, .36, .165, 'e'])];
// 若葉の精：まるい 緑の 体・頭に 葉
const SPROUT = [[.4, .36, .38, 0, .24, 0, 'a'], [.3, .2, .04, 0, .26, .2, 'w'], ...pair([.05, .07, .02, -.08, .28, .225, 'e']), [.05, .14, .05, 0, .49, 0, 'b']];
const sLeaf = (t = 0) => [[.24, .04, .14, .09 - t * .06, .58 - t * .04, 0, 'c'], [.1, .04, .1, -.08 - t * .04, .55, .02, 'c']];
const sFeet = s => pair([.1, .07, .12, -.1, .035, .04 + s, 'b']).map((b, i) => i ? [b[0], b[1], b[2], b[3], b[4], b[5] - 2 * s, b[6]] : b);
// フクロウ術師：茶の 体・白い 顔・大きな 黄の 目・耳の 房・つばさ
const OWL = [[.42, .5, .36, 0, .32, 0, 'a'], [.3, .34, .04, 0, .3, .19, 'w'], [.36, .24, .04, 0, .62, .17, 'w'], [.36, .28, .32, 0, .64, -.01, 'a'],
  ...pair([.1, .1, .03, -.09, .63, .195, 'g']), ...pair([.05, .05, .02, -.09, .63, .215, 'e']), [.06, .06, .06, 0, .55, .21, 'c'], ...pair([.06, .1, .06, -.14, .84, .05, 'a']),
  ...pair([.08, .04, .1, -.1, .04, .06, 'c'])];
const owlWing = x => pair([.08, .36, .26, -x, .34, -.02, 'b']);
// 結晶カニ：平たい 体に 水晶の とげ・目の 柱・はさみ
const CRAB = [[.56, .18, .4, 0, .2, 0, 'a'], [.1, .24, .1, -.12, .38, -.05, 'c'], [.08, .3, .08, .1, .4, 0, 'g'], [.08, .18, .08, 0, .34, -.14, 'c'],
  ...pair([.04, .1, .04, -.1, .32, .17, 'a']), ...pair([.06, .06, .06, -.1, .4, .17, 'e'])];
const cClaw = (o = 0, y = 0, z = 0) => [...pair([.18, .08, .08, -.3, .18 + y * .6, .2 + z * .6, 'a']), ...pair([.14, .12, .14, -.38 - o, .2 + y, .32 + z, 'c']), ...pair([.06, .08, .08, -.3 + o, .2 + y + o * .4, .4 + z, 'c'])];
// 結晶の精：浮かぶ 水晶と まわる 小さな かけら
const CSPR = (k) => [[.2, .5, .2, 0, .4, 0, 'a'], [.14, .3, .14, 0, .78, 0, 'b'], [.14, .24, .14, 0, .12, 0, 'b'], ...pair([.04, .05, .02, -.05, .44, .11, 'e']),
  [.06, .06, .06, k ? .26 : -.26, .5, k ? .1 : -.1, 'g'], [.05, .05, .05, k ? -.22 : .22, .32, k ? -.12 : .12, 'g']];
// スライム・宝箱
const SLIME = (k) => [[.36 + k * .06, .24 - k * .05, .36 + k * .06, 0, .12 - k * .025, 0, 'a'], [.26 + k * .04, .1, .26 + k * .04, 0, .28 - k * .06, 0, 'a'],
  [.08, .06, .02, -.06, .22 - k * .04, .18 + k * .03, 'w'], ...pair([.04, .06, .02, -.06, .16 - k * .03, .185 + k * .03, 'e'])];
const CHEST = [[.62, .36, .46, 0, .18, 0, 'a'], [.64, .14, .48, 0, .43, 0, 'b'], [.66, .04, .5, 0, .36, 0, 'g'], [.1, .12, .04, 0, .3, .245, 'g'], ...pair([.04, .38, .48, -.3, .19, 0, 'g'])];

export const FOES2 = {
  lavaBeetle: {
    name: '溶岩甲虫', act: 'chase', hp: 30, spd: 1.4, dmg: 7, r: .45, size: .9, look: { fps: 9, sway: .02 }, die: 'flip',
    atk: { kind: 'bite', wind: .5, reach: .7, arc: 90, hitT: .16, lunge: 3, rec: .4, cd: 1.2 },
    pal: { a: 0x3c3432, b: 0x2c2624, c: 0x6a5a50, g: 0xff8a3a, e: 0xffd060 },
    model: [...BTL_SHELL, ...BTL_HEAD, ...legs6(.04)], model2: [...BTL_SHELL, ...BTL_HEAD, ...legs6(-.04)],
    poses: { wind: [...mv(BTL_SHELL, 0, .06, -.03), ...mv(BTL_HEAD, 0, -.05, 0), ...legs6(0)], hit: [...BTL_SHELL, ...mv(BTL_HEAD, 0, -.02, .12), ...legs6(0)] },
  },
  fireSpirit: {
    name: '火の精霊', act: 'shoot', hp: 14, spd: 1.8, dmg: 5, r: .36, range: 6.5, shotCd: 2.2, shotSpd: 6, size: 1, look: { fps: 7, fly: .45, sway: .06 }, die: 'pop',
    pal: { a: 0xff7a30, b: 0xffb040, c: 0xfff0a0, e: 0x3a1a10 },
    model: FLAME(0), model2: FLAME(1),
  },
  leafSprite: {
    name: '若葉の精', act: 'chase', hp: 10, spd: 2.1, dmg: 4, r: .32, size: .8, look: { fps: 11, bob: .09 }, quirk: 'ear', die: 'roll',
    atk: { kind: 'bite', wind: .35, reach: .55, arc: 90, hitT: .14, lunge: 4, rec: .3, cd: 1.1 },
    pal: { a: 0x7cb85a, w: 0xe4f2c8, b: 0x5a8a3c, c: 0x9fd86a, e: 0x203018 },
    model: [...SPROUT, ...sLeaf(), ...sFeet(.05)], model2: [...SPROUT, ...sLeaf(), ...sFeet(-.05)],
    poses: { wind: [...mv(SPROUT, 0, -.04, 0), ...mv(sLeaf(1), 0, -.04, 0), ...sFeet(0)], hit: [...mv(SPROUT, 0, 0, .06), ...sLeaf(), ...sFeet(0)], quirk: [...SPROUT, ...sLeaf(1), ...sFeet(0)] },
  },
  owlMage: {
    name: 'フクロウ術師', act: 'shoot', hp: 18, spd: 1.3, dmg: 6, r: .38, range: 7, shotCd: 2.6, shotSpd: 5.5, size: 1.1, look: { fps: 2, bob: .02 }, quirk: 'tilt', die: 'pop',
    pal: { a: 0x8a6a4a, b: 0x6e5238, w: 0xf2e8d4, g: 0xffd040, e: 0x1c1410, c: 0xd8a040 },
    model: [...OWL, ...owlWing(.24)], model2: [...OWL, ...owlWing(.27)],
  },
  crystalCrab: {
    name: '結晶カニ', act: 'chase', hp: 24, spd: 1.8, dmg: 5, r: .42, size: .8, look: { fps: 12, sway: .04 }, quirk: 'click', die: 'flip',
    atk: { kind: 'pinch', wind: .42, reach: .75, arc: 110, hitT: .16, lunge: 2.5, rec: .35, cd: 1 },
    pal: { a: 0x6a7a96, b: 0x4a5670, c: 0x9fc8ff, g: 0xd8f0ff, e: 0x101420 },
    model: [...CRAB, ...cClaw(), ...legs6(.05, .3)], model2: [...CRAB, ...cClaw(), ...legs6(-.05, .3)],
    poses: { wind: [...CRAB, ...cClaw(.05, .14, -.04), ...legs6(0, .3)], hit: [...CRAB, ...cClaw(-.02, 0, .14), ...legs6(0, .3)], quirk: [...CRAB, ...cClaw(.035, .03), ...legs6(0, .3)] },
  },
  crystalSprite: {
    name: '結晶の精', act: 'shoot', hp: 12, spd: 1.6, dmg: 5, r: .34, range: 6.5, shotCd: 2, shotSpd: 6.5, size: 1, look: { fps: 5, fly: .45, sway: .1 }, die: 'pop',
    pal: { a: 0xb088e0, b: 0xd8c0ff, g: 0xf0f8ff, e: 0x2a1a40 },
    model: CSPR(0), model2: CSPR(1),
  },
  slime: {
    name: 'スライム', act: 'chase', hp: 3, spd: 2, dmg: 2, r: .28, size: .6, look: { hop: .22 }, die: 'pop',
    pal: { a: 0x8fd86a, w: 0xf4fff0, e: 0x1a3010 },
    model: SLIME(0), model2: SLIME(1),
  },
  chest: {
    name: '宝箱', act: 'idle', hp: 30, spd: 0, dmg: 0, r: .4, size: .8, look: { fps: 1 }, die: 'pop', loot: 8,
    pal: { a: 0x8a5a34, b: 0xa86e3a, g: 0xf2c84a },
    model: CHEST,
  },
};
