// 敵の 行動と 形（設定画 10。大きな 頭と 短い 手足・小さな 光る 目）と 仕草（指南書 38）
// act：chase おいかける／shoot はなれて 撃つ／charge ためて 突進。size：見本の 大きさ合わせ（高さの めやす）
// 形は 足もとが y=0・前が +z。色の 名前は pal（世界ごとに かえるなら data/dims.js の foe）
// こま：model と model2 は 歩きの A／B。poses の wind（予備動作）・hit（攻撃）・quirk（待機の しぐさ）・wind2／hit2（2つめの 攻撃）は 形を 1つずつ
// look：game/foelook.js の 動き（fps こまの 速さ・bob はずむ・fly 浮く・hop はねる・sway かたむく）
// atk：近づいて 攻める 形（game/foeact.js）。kind：bite かむ・pinch はさむ・sting 刺す・dive 突っこむ・pounce とびかかる・leap はねて ぶつかる・slam たたきつける
//   wind 予備動作の 秒（TUNE.foeWind 倍）・reach とどく・arc 角度・hitT 攻撃の 秒・lunge 前へ 出る 速さ・hop 高さ・rec もどりの 秒・cd 次まで・area まわりの 半径・alt 1回おきの 2つめ
// quirk：待機の しぐさ（sniff くんくん・click カチカチ・ear 耳ぴく）・die：たおれ方（roll ころん・pop ぽん・flip ひっくりかえる・crumble くずれる）
import { LEGEND, PRACTICE } from './tune.js';
import { FOES3 } from './foes3.js';
import { FOES2 } from './foes2.js';   // 火山・森林・結晶洞窟と 特別な 世界の 敵
import { owl } from './foes2.js';
import { addRares } from './rare.js';
import { mushroom, bee, dressBoss } from './foeArt.js';
const legs4 = (w, h, x, zf, zb, s, c = 'b') => [[w, h, w, -x, h / 2, zf + s, c], [w, h, w, x, h / 2, zf - s, c], [w, h, w, -x, h / 2, zb - s, c], [w, h, w, x, h / 2, zb + s, c]];
const pair = (b) => [b, [b[0], b[1], b[2], -b[3], b[4], b[5], b[6]]];
const mv = (ps, dx, dy, dz) => ps.map(b => [b[0], b[1], b[2], b[3] + dx, b[4] + dy, b[5] + dz, b[6]]);

// イノシシ（草原・突進）：横長の 胴・大きな 頭・ピンクの 鼻・白い 牙・背に 橙の たてがみ・巻いた 尾
const BOAR_BODY = [
  [.6, .4, .74, 0, .44, -.04, 'a'], [.5, .1, .6, 0, .25, -.02, 'b'],
  [.12, .14, .5, 0, .7, .06, 'c'], [.1, .1, .14, 0, .8, .26, 'c'], [.08, .08, .12, 0, .78, -.12, 'c'],
  [.06, .06, .12, 0, .52, -.46, 'b'], [.06, .1, .06, 0, .6, -.5, 'b'],
];
const BOAR_HEAD = [
  [.46, .4, .32, 0, .47, .48, 'a'], [.24, .17, .12, 0, .38, .68, 'p'], [.05, .05, .02, -.05, .38, .745, 'b'], [.05, .05, .02, .05, .38, .745, 'b'],
  ...pair([.06, .15, .06, -.16, .4, .66, 'w']), ...pair([.05, .07, .05, -.18, .5, .68, 'w']),
  ...pair([.1, .14, .08, -.16, .72, .42, 'b']), ...pair([.07, .07, .03, -.12, .55, .645, 'e']),
];
const bLegs = s => legs4(.13, .24, .19, .3, -.3, s);
const bStomp = [[.13, .17, .13, -.19, .2, .38, 'b'], ...bLegs(0).slice(1)];   // 左の 前足を 上げる（踏み鳴らす）
// 砂サソリ（砂漠・かたい）：平たい 胴を 3ふし・高く 曲がる 尾に 黄の 針・大きな 黄の はさみ
const SC_BODY = [
  [.44, .2, .26, 0, .2, .22, 'a'], [.5, .22, .22, 0, .21, 0, 'a'], [.44, .2, .2, 0, .2, -.2, 'a'], [.52, .05, .05, 0, .33, .02, 'c'], [.46, .05, .05, 0, .31, -.18, 'c'],
  ...pair([.06, .05, .03, -.08, .28, .35, 'g']),
];
const scTail = (y = 0, z = 0, sting = 'c') => [[.16, .16, .16, 0, .32, -.36, 'a'], [.15, .16, .15, 0, .48 + y * .4, -.44 + z * .5, 'a'], [.14, .16, .14, 0, .65 + y * .8, -.42 + z, 'a'],
  [.13, .14, .16, 0, .78 + y, -.3 + z, 'a'], [.1, .12, .12, 0, .76 + y, -.16 + z, sting], [.05, .08, .05, 0, .69 + y, -.1 + z, sting]];
const SC_STRIKE = [[.16, .16, .16, 0, .34, -.32, 'a'], [.15, .16, .15, 0, .56, -.32, 'a'], [.14, .16, .14, 0, .74, -.18, 'a'], [.13, .14, .16, 0, .8, .02, 'a'], [.1, .12, .12, 0, .72, .18, 'g'], [.05, .08, .05, 0, .62, .27, 'g']];
// はさみ：o ひらく（本体を 外へ・先を 内へ）・y 上げる・z 前へ
const scClaw = (o = 0, y = 0, z = 0) => [...pair([.1, .1, .22, -.22, .2 + y * .6, .42 + z * .6, 'a']), ...pair([.18, .12, .16, -.27 - o, .2 + y, .6 + z, 'c']), ...pair([.07, .1, .1, -.2 + o, .2 + y + o * .5, .7 + z + o * .4, 'c'])];
const sLegs = s => [-1, 1].flatMap(sg => [.12, -.02, -.16].flatMap((z, i) => { const q = z + (i % 2 ? -s : s) * sg; return [[.22, .05, .05, sg * .32, .13, q, 'b'], [.05, .12, .05, sg * .42, .06, q, 'b']]; }));
// フェネック（砂漠・速い）：大きな 三角の 耳（内 ピンク）・細い 胴・ふさふさの 尾
const FEN_BODY = [[.24, .22, .5, 0, .36, -.02, 'a'], [.2, .18, .114, 0, .37, .23, 'w']];
const FEN_HEAD = [[.3, .26, .28, 0, .54, .32, 'a'], [.14, .12, .14, 0, .49, .5, 'w'], [.05, .05, .03, 0, .52, .58, 'k'], ...pair([.05, .05, .03, -.08, .58, .465, 'k'])];
const fEars = (back = 0, tw = 0) => [[.1, .3 - tw * .07, .05, -.13 - tw * .04, .8 - back * .05 - tw * .03, .27 - back * .08, 'a'], [.1, .3, .05, .13, .8 - back * .05, .27 - back * .08, 'a'],
  [.06, .22 - tw * .06, .02, -.13 - tw * .04, .78 - back * .05 - tw * .03, .3 - back * .08, 'p'], [.06, .22, .02, .13, .78 - back * .05, .3 - back * .08, 'p']];
const fTail = (up = 0) => [[.14, .14, .3, 0, .43 + up * .08, -.38, 'a'], [.15, .15, .12, 0, .47 + up * .2, -.58 + up * .05, 'w']];
const fLegs = s => legs4(.07, .26, .09, .16, -.2, s, 'a');
const fLeap = [[.07, .2, .07, -.09, .16, .3, 'a'], [.07, .2, .07, .09, .16, .3, 'a'], [.07, .2, .07, -.09, .16, -.32, 'a'], [.07, .2, .07, .09, .16, -.32, 'a']];
// 雪うさぎ（氷原・はねる）：白い 体・長い 耳（先が 水色）・水色の 足
const BUN_BODY = [[.34, .3, .42, 0, .3, -.02, 'a'], [.3, .28, .28, 0, .47, .24, 'a'], [.14, .14, .1, 0, .36, -.27, 'a'], ...pair([.05, .06, .03, -.09, .51, .385, 'c']), [.04, .03, .02, 0, .45, .39, 'p']];
const bunEars = (m = 'up') => m === 'up' ? [...pair([.08, .28, .06, -.08, .75, .14, 'a']), ...pair([.08, .08, .065, -.08, .93, .13, 'c'])]
  : m === 'flat' ? [...pair([.08, .07, .3, -.08, .64, .02, 'a']), ...pair([.086, .076, .08, -.08, .64, -.168, 'c'])]
  : [[.08, .28, .06, .08, .75, .14, 'a'], [.08, .08, .065, .08, .93, .13, 'c'], [.08, .19, .06, -.08, .705, .14, 'a'], [.08, .08, .12, -.08, .84, .2, 'c']];   // 片耳 おれる
const bunLegA = [...pair([.07, .14, .08, -.1, .07, .16, 'c']), ...pair([.1, .08, .18, -.12, .04, -.12, 'c'])];
const bunLegB = [...pair([.07, .08, .14, -.1, .2, .3, 'c']), ...pair([.1, .08, .2, -.11, .14, -.3, 'c'])];
// 氷ゴーレム（氷原・大きく 遅い・かたい）：灰の 石の 人型・胸に 水色の 四角い 光る 紋・肩に 氷晶と 雪
const GOLEM = [
  [.8, .62, .5, 0, .86, 0, 'a'], [.82, .08, .52, 0, 1.2, 0, 'w'], [.36, .26, .34, 0, 1.3, .04, 'a'], [.38, .06, .36, 0, 1.46, .04, 'w'], ...pair([.07, .05, .03, -.08, 1.31, .215, 'g']),
  [.26, .26, .03, 0, .9, .255, 'g'], [.12, .12, .035, 0, .9, .26, 'a'], [.3, .06, .3, .2, 1.17, -.12, 'm'],
  ...pair([.3, .3, .32, -.55, 1.02, 0, 'b']), ...pair([.1, .3, .1, -.62, 1.3, -.05, 'c']), ...pair([.08, .2, .08, -.5, 1.26, .08, 'c']),
];
const gArms = s => [...pair([.22, .36, .24, -.56, .66, .02, 'b']), [.3, .28, .3, -.58, .38, .06 + s, 'a'], [.3, .28, .3, .58, .38, .06 - s, 'a']];
const gLegs = s => [[.26, .4, .3, -.2, .2, -s, 'b'], [.26, .4, .3, .2, .2, s, 'b']];
const gUp = [...pair([.21, .36, .22, -.56, 1.36, .02, 'b']), ...pair([.3, .28, .3, -.56, 1.66, 0, 'a'])];      // 両腕を ふり上げる
const gDown = [...pair([.22, .24, .36, -.5, .52, .38, 'b']), ...pair([.3, .26, .32, -.44, .16, .62, 'a'])];      // 地面に たたきつける

export const FOES = {
  boar: {
    name: 'イノシシ', act: 'charge', hp: 26, spd: 1.5, dmg: 8, r: .5, near: 5.5, windup: .8, dash: 10, dashT: .55, cd: 3.2, size: .9, look: { fps: 7, bob: .05 },
    quirk: 'sniff', die: 'roll',
    pal: { a: 0x8b5a3c, b: 0x5e3c28, c: 0xd9902e, p: 0xe8a3a0, w: 0xf2ead8, e: 0x1c1410 },
    model: [...BOAR_BODY, ...BOAR_HEAD, ...bLegs(.06)], model2: [...BOAR_BODY, ...BOAR_HEAD, ...bLegs(-.06)],
    poses: { wind: [...BOAR_BODY, ...mv(BOAR_HEAD, 0, -.07, .02), ...bStomp], hit: [...BOAR_BODY, ...mv(BOAR_HEAD, 0, -.07, .02), ...bLegs(0)], quirk: [...BOAR_BODY, ...mv(BOAR_HEAD, 0, -.1, .04), ...bLegs(0)] },
  },
  bee: {
    name: 'ハチ', act: 'chase', hp: 7, spd: 2.4, dmg: 3, r: .3, size: .75, look: { fps: 16, fly: .45 }, die: 'pop',
    atk: { kind: 'dive', wind: .35, reach: 2.4, hitT: .3, lunge: 9, rec: .35, cd: 1.4 },
    pal: { a: 0xe6a82e, k: 0x2a2018, g: 0x6fe6ff, v: 0xeef6fb },
    model: bee(true), model2: bee(false),
  },
  scorpion: {
    name: '砂サソリ', act: 'chase', hp: 34, spd: 1.35, dmg: 6, r: .45, size: .9, look: { fps: 8, sway: .03 }, quirk: 'click', die: 'flip',
    atk: { kind: 'pinch', wind: .45, reach: .8, arc: 110, hitT: .16, lunge: 2.5, rec: .35, cd: 1, alt: { kind: 'sting', wind: .6, reach: 1.3, arc: 50, hitT: .2, lunge: 0, rec: .45, mult: 1.3 } },
    pal: { a: 0x6b4a3a, b: 0x4a3228, c: 0xe8b23a, g: 0xffd85a },
    model: [...SC_BODY, ...scTail(), ...scClaw(), ...sLegs(.04)], model2: [...SC_BODY, ...scTail(), ...scClaw(), ...sLegs(-.04)],
    poses: {
      wind: [...SC_BODY, ...scTail(), ...scClaw(.05, .15, -.04), ...sLegs(0)], hit: [...SC_BODY, ...scTail(), ...scClaw(-.02, 0, .16), ...sLegs(0)],
      quirk: [...SC_BODY, ...scTail(), ...scClaw(.035, .03), ...sLegs(0)],
      wind2: [...SC_BODY, ...scTail(.14, -.1, 'g'), ...scClaw(0, -.02, -.04), ...sLegs(0)], hit2: [...SC_BODY, ...SC_STRIKE, ...scClaw(0, -.02, -.04), ...sLegs(0)],
    },
  },
  fennec: {
    name: 'フェネック', act: 'chase', hp: 9, spd: 3.3, dmg: 4, r: .32, size: 1, look: { fps: 10, bob: .06 }, quirk: 'ear', die: 'roll',
    atk: { kind: 'pounce', wind: .3, reach: 2, hitT: .26, lunge: 8.5, hop: .35, rec: .3, cd: 1.1 },
    pal: { a: 0xe8c99a, w: 0xf7efe2, p: 0xe8a8a0, k: 0x2a2018 },
    model: [...FEN_BODY, ...FEN_HEAD, ...fEars(), ...fTail(), ...fLegs(.06)], model2: [...FEN_BODY, ...FEN_HEAD, ...fEars(), ...fTail(), ...fLegs(-.06)],
    poses: {
      wind: [...FEN_BODY, ...mv(FEN_HEAD, 0, -.04, 0), ...mv(fEars(1), 0, -.04, 0), ...fTail(1), ...fLegs(0)], hit: [...FEN_BODY, ...FEN_HEAD, ...fEars(1), ...fTail(.5), ...fLeap],
      quirk: [...FEN_BODY, ...FEN_HEAD, ...fEars(0, 1), ...fTail(), ...fLegs(0)],
    },
  },
  bunny: {
    name: '雪うさぎ', act: 'chase', hp: 9, spd: 2.3, dmg: 4, r: .32, size: 1, look: { hop: .38 }, quirk: 'ear', die: 'roll',
    atk: { kind: 'leap', wind: .4, reach: 2.2, hitT: .34, lunge: 7, hop: .7, rec: .35, cd: 1.3 },
    pal: { a: 0xf4f7fa, c: 0x7cc4ec, p: 0xeeb4b4 },
    model: [...BUN_BODY, ...bunEars(), ...bunLegA], model2: [...BUN_BODY, ...bunEars(), ...bunLegB],
    poses: { wind: [...BUN_BODY, ...bunEars('flat'), ...bunLegA], hit: [...BUN_BODY, ...bunEars('flat'), ...bunLegB], quirk: [...BUN_BODY, ...bunEars('bend'), ...bunLegA] },
  },
  golem: {
    name: '氷ゴーレム', act: 'chase', hp: 70, spd: .9, dmg: 11, r: .6, size: 1.5, look: { fps: 2.4, sway: .05 }, die: 'crumble',
    atk: { kind: 'slam', wind: .75, reach: 1.5, area: 1.7, hitT: .22, lunge: 0, rec: .7, cd: 2 },
    pal: { a: 0x9aa0a4, b: 0x80878c, c: 0x8fd8f6, w: 0xf4f8fb, g: 0x5ee6ff, m: 0x7f9a5a },
    model: [...GOLEM, ...gArms(.08), ...gLegs(.08)], model2: [...GOLEM, ...gArms(-.08), ...gLegs(-.08)],
    poses: { wind: [...GOLEM, ...gUp, ...gLegs(0)], hit: [...GOLEM, ...gDown, ...gLegs(0)] },
  },
  // 遠くから 撃つ（火山・森・結晶の 敵が 来るまで 3つの 世界で 少しだけ。色は data/dims.js）。撃つ 前に ぷくっと ふくらむ
  shooter: {
    name: 'きのこ', act: 'shoot', hp: 16, spd: 1.6, dmg: 5, r: .4, range: 6.5, shotCd: 2.4, shotSpd: 5.5, size: 1, look: { fps: 3, bob: .03 }, die: 'roll',
    pal: { a: 0xd8c39a, b: 0xc74b42, e: 0x2a2420, w: 0xffefcf },
    model: mushroom(.045), model2: mushroom(-.045), quirk: 'blink',
    poses: { wind: mushroom(0,false,true), quirk: mushroom(0,true) },
  },
};
Object.assign(FOES, FOES2, FOES3);
// ボスと 共鳴の 中ボス（data/bosses.js）：もとの 敵を 大きく・こまも 同じ・boss 1（ねらいの「ボス優先」・上に 名前と 体力）・cap むれの 数
// slamEnd：突進の おわりに まわりへ 衝撃（半径）・atk.area：とびかかり／はねるの 着地に まわりへ 衝撃
const big = (ps, s) => ps && ps.map(b => [b[0] * s, b[1] * s, b[2] * s, b[3] * s, b[4] * s, b[5] * s, b[6]]);
function boss(k, s, o) {
  const d = k === 'owlMage' ? { ...FOES[k], ...owl(true) } : FOES[k], P = {}; for (const n in d.poses || {}) P[n] = big(d.poses[n], s);
  return Object.assign({}, d, { artScale: s, model: big(d.model, s), model2: big(d.model2, s), poses: P, size: (d.size || 1) * s, r: d.r * s * .8, boss: 1, cap: 3 }, o);
}
Object.assign(FOES, {
  bossBoar: boss('boar', 2.3, { name: '大角イノシシ', hp: 1100, dmg: 14, spd: 1.7, near: 9, windup: 1.1, dash: 12, dashT: .75, cd: 2.4, slamEnd: 2.4, rearT: .6, sniffT: .7,
    pal: { a: 0x6e4630, b: 0x4a2e20, c: 0xe8b04a, p: 0xe8a3a0, w: 0xfff6e0, e: 0x1c1410 } }),
  bossFennec: boss('fennec', 2.4, { name: '砂嵐の大フェネック', hp: 950, dmg: 12, spd: 3, atk: { kind: 'pounce', wind: .6, reach: 4, hitT: .42, lunge: 11, hop: .9, rec: .6, cd: 1.3, area: 1.9 },
    pal: { a: 0xd9a86a, w: 0xfaf0e0, p: 0xe8a8a0, k: 0x2a2018 } }),
  bossGolem: boss('golem', 1.8, { name: '雪山の巨人', hp: 1500, dmg: 18, spd: 1.1, atk: { kind: 'slam', wind: 1, reach: 2.4, area: 3, hitT: .25, rec: .9, cd: 2.2 },
    pal: { a: 0x8a9298, b: 0x707880, c: 0x7fd0f6, w: 0xf8fbfd, g: 0x4fe0ff, m: 0x6f8a4a } }),
  queenBee: boss('bee', 2.2, { name: 'ハチの女王', hp: 520, dmg: 10, spd: 2.6, look: { fps: 16, fly: .9 }, atk: { kind: 'dive', wind: .5, reach: 4, hitT: .4, lunge: 12, rec: .5, cd: 1.6 },
    pal: { a: 0xf0b83a, k: 0x2a2018, g: 0xff7ad8, v: 0xfff6fb } }),
  giantScorp: boss('scorpion', 2, { name: '巨大砂蠍', hp: 700, dmg: 12, spd: 1.4,
    atk: { kind: 'pinch', wind: .55, reach: 1.6, arc: 120, hitT: .18, lunge: 3, rec: .45, cd: 1.1, alt: { kind: 'sting', wind: .7, reach: 2.6, arc: 50, hitT: .22, lunge: 0, rec: .55, mult: 1.4 } },
    pal: { a: 0x5a3a2c, b: 0x3a2620, c: 0xf0c040, g: 0xffe070 } }),
  snowHare: boss('bunny', 2.4, { name: '雪の大うさぎ', hp: 560, dmg: 11, spd: 2.4, atk: { kind: 'leap', wind: .55, reach: 4.2, hitT: .5, lunge: 8, hop: 1.4, rec: .5, cd: 1.4, area: 1.7 },
    pal: { a: 0xfcfdff, c: 0x5fb0e8, p: 0xf0a8b8 } }),
  // 火山・森林・結晶洞窟の ボス（12/16・指南書 39）：攻め方を 1体ずつ かえる
  //   炎の大精霊：扇に 3発（fan）＋ 3回に 1回 まわりへ ゆっくりの 火の 輪（nova・すきまを ぬける）
  //   森の主：はねて 着地の 衝撃 ＋ 若葉の精を 呼ぶ（call・いっしょに 6体まで）
  //   水晶の女王：はなれて 速い 1発 ＋ 2回に 1回 こまかい 結晶の 輪
  bossFlame: boss('fireSpirit', 2.6, { name: '炎の大精霊', hp: 1000, dmg: 11, spd: 1.5, range: 7.5, shotCd: 1.7, shotSpd: 6.5, fan: 3, fanA: .32, nova: { every: 3, n: 12, spd: 3.6, col: 0xff9a50 } }),
  bossSprout: boss('leafSprite', 3.2, { name: '森の主', hp: 1250, dmg: 13, spd: 1.9, look: { fps: 6, bob: .05 },
    atk: { kind: 'leap', wind: .7, reach: 4.4, hitT: .5, lunge: 8, hop: 1.5, rec: .7, cd: 1.8, area: 2.3 }, call: { id: 'leafSprite', n: 3, cd: 7, max: 6 },
    pal: { a: 0x5f9a48, w: 0xe4f2c8, b: 0x3f6a2c, c: 0xa8e070, e: 0x203018, r: 0x6a4a30, p: 0xf2a8c8, m: 0x4a7a38 } }),
  bossPrism: boss('crystalSprite', 2.6, { name: '水晶の女王', hp: 900, dmg: 12, spd: 2.1, range: 8.5, shotCd: 1.2, shotSpd: 9, nova: { every: 2, n: 16, spd: 3, col: 0xd8c8ff } }),
  // 火山・森林・結晶洞窟の 共鳴（12/16）
  magmaBeetle: boss('lavaBeetle', 2.4, { name: '溶岩の大甲虫', hp: 640, dmg: 12, spd: 1.6, atk: { kind: 'bite', wind: .6, reach: 1.4, arc: 100, hitT: .2, lunge: 6, rec: .5, cd: 1.3 },
    pal: { a: 0x3a2c28, b: 0x2a201c, c: 0x7a5a48, g: 0xff6a20, e: 0xffd060 } }),
  greatOwl: boss('owlMage', 2.2, { name: '森の大ふくろう', hp: 520, dmg: 9, spd: 1.4, range: 8, shotCd: 1.5, shotSpd: 6 }),
  prismCrab: boss('crystalCrab', 2.3, { name: '水晶の大がに', hp: 660, dmg: 12, spd: 1.9, atk: { kind: 'pinch', wind: .5, reach: 1.5, arc: 120, hitT: .18, lunge: 3, rec: .4, cd: 1.1 },
    pal: { a: 0x5a6a8a, b: 0x3a4660, c: 0xb8d8ff, g: 0xe8f6ff, e: 0x101420 } }),
});
// 大角イノシシ：左右に 張り出す 白い 大角（遠くからも ボスと わかる・12/16）。頭と いっしょに 動く
{ const HORNS = [...pair([.1, .1, .22, -.3, .46, .56, 'w']), ...pair([.09, .09, .16, -.42, .54, .64, 'w']), ...pair([.08, .16, .08, -.5, .68, .7, 'w']), ...pair([.06, .1, .06, -.49, .82, .66, 'w'])];
  const H = (dy, dz) => big(mv(HORNS, 0, dy, dz), 2.3), B = FOES.bossBoar, P = B.poses;
  B.model = [...B.model, ...H(0, 0)]; B.model2 = [...B.model2, ...H(0, 0)];
  B.poses = Object.assign({}, P, { wind: [...P.wind, ...H(-.07, .02)], hit: [...P.hit, ...H(-.07, .02)], quirk: [...P.quirk, ...H(-.1, .04)] }); }
// 森の主：苔の 肩・枝の 角・花の かんむり（若葉の精と 見分ける・体と いっしょに 動く）
{ const CROWN = [...pair([.06, .2, .06, -.14, .5, -.02, 'r']), ...pair([.14, .05, .05, -.22, .6, -.02, 'r']), ...pair([.05, .12, .05, -.27, .66, -.02, 'r']), ...pair([.12, .05, .12, -.27, .74, -.02, 'c']),
    ...pair([.16, .1, .3, -.2, .38, -.02, 'm']), [.3, .08, .12, 0, .44, -.16, 'm'], [.07, .05, .07, .1, .45, .14, 'p'], [.06, .05, .06, -.06, .46, .16, 'p'], [.06, .05, .06, .16, .44, -.1, 'p']];
  const H = (dy, dz) => big(mv(CROWN, 0, dy, dz), 3.2), B = FOES.bossSprout, P = B.poses;
  B.model = [...B.model, ...H(0, 0)]; B.model2 = [...B.model2, ...H(0, 0)];
  B.poses = Object.assign({}, P, { wind: [...P.wind, ...H(-.04, 0)], hit: [...P.hit, ...H(0, .06)], quirk: [...P.quirk, ...H(0, 0)] }); }
for (const [key,d] of Object.entries(FOES)) if (d.boss) dressBoss(key,d,d.artScale);
addRares(FOES);
FOES.starKing = { ...FOES.bossGolem, ...LEGEND.king, name:'星喰いの王' };
export const FOE_IDS = Object.keys(FOES);
// 練習専用。図鑑、撃破、出現抽選には含めない。
FOES.straw = {
  name:'藁人形', act:'idle', hp:PRACTICE.hp, spd:0, dmg:0, r:PRACTICE.radius, size:1.6,
  look:{fps:1,bob:0}, pal:{a:0xd8aa55,b:0x81502d,c:0xad4339,w:0xffda78,e:0x452930},
  model:[
    [.2,1.3,.2,0,.65,0,'b'],[.7,.12,.5,0,.06,0,'b'],[1.34,.18,.18,0,.96,0,'b'],
    [.64,.75,.43,0,.73,0,'a'],[.68,.1,.46,0,.48,0,'b'],[.69,.12,.5,0,1.06,0,'c'],
    [.52,.46,.48,0,1.33,0,'w'],[.6,.08,.53,0,1.53,0,'b'],[.33,.14,.3,0,1.62,0,'a'],
    [.1,.1,.05,-.12,1.35,.24,'e'],[.1,.1,.05,.12,1.35,.24,'e'],
    [.36,.36,.05,0,.77,.23,'c'],[.23,.23,.06,0,.77,.25,'w'],[.12,.12,.06,0,.77,.28,'c'],
    ...pair([.27,.28,.28,.58,.96,0,'a']),...pair([.09,.29,.29,.5,.96,0,'c']),
  ],
};

// こまの 並び：0 歩き A・1 歩き B・2 予備動作・3 攻撃・4 しぐさ・5 予備動作 2・6 攻撃 2（ない こまは 近い こまで うめる）
export const FRAME = { walkA: 0, walkB: 1, wind: 2, hit: 3, quirk: 4, wind2: 5, hit2: 6 };
export function foeFrames(d) {
  const P = d.poses || {}, a = d.model, b = d.model2 || a;
  return [a, b, P.wind || a, P.hit || P.wind || a, P.quirk || a, P.wind2 || P.wind || a, P.hit2 || P.hit || P.wind || a];
}
