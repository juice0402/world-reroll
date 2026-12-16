import { rookMap } from './rook.js';
// アイコンの 模型（ボクセル）。1行：[はば, 高さ, おく, x, y, z, 色, z回り（なくて よい）]。色 'c' は アイコンの 色（tint）
// 武器は data/models.js の WEAPON_MODEL を 使う（ここには ない）・防具は ペンギンに 着せて 撮る
const W = 0xf4f7f9, G = 0xe2bf6a, D = 0x2b2f36;
const ring = (r, n, s, c, y = 0, flat = true) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return flat ? [s, s * .7, s, Math.cos(a) * r, y, Math.sin(a) * r, c] : [s, s, s * .7, Math.cos(a) * r, Math.sin(a) * r + y, 0, c]; });
const spiral = (c) => Array.from({ length: 16 }, (_, i) => { const a = i * .62, r = .55 - i * .03; return [.16 - i * .004, .16 - i * .004, .16, Math.cos(a) * r, Math.sin(a) * r, 0, c]; });

export const ICON_MODEL = {
  gem: [[.3, .14, .3, 0, .3, 0, 'c'], [.52, .16, .52, 0, .16, 0, 'c'], [.62, .16, .62, 0, 0, 0, 'c'], [.46, .16, .46, 0, -.16, 0, 'c'], [.28, .16, .28, 0, -.31, 0, 'c'], [.12, .12, .12, 0, -.42, 0, 'c'], [.12, .1, .14, -.14, .2, .2, W]],
  heart: [[.38, .38, .3, -.18, .14, 0, 'c'], [.38, .38, .3, .18, .14, 0, 'c'], [.6, .28, .3, 0, -.06, 0, 'c'], [.36, .2, .3, 0, -.28, 0, 'c'], [.14, .14, .3, 0, -.42, 0, 'c'], [.12, .12, .32, -.22, .22, 0, W]],
  bell: [[.08, .12, .08, 0, .46, 0, G], [.3, .12, .3, 0, .36, 0, 'c'], [.42, .2, .42, 0, .2, 0, 'c'], [.52, .2, .52, 0, 0, 0, 'c'], [.64, .1, .64, 0, -.15, 0, 'c'], [.14, .14, .14, 0, -.26, 0, D]],
  ring: [...ring(.36, 10, .14, G, 0, false), [.22, .22, .22, 0, .5, 0, 'c'], [.1, .1, .24, -.04, .565, 0, W]],
  feather: [[.06, .9, .06, 0, 0, 0, 0xd8cfb8, .5], ...Array.from({ length: 6 }, (_, i) => [.34 - Math.abs(i - 2.5) * .05, .1, .06, -.06 + i * .04 * 0, .36 - i * .14, 0, 'c', .5]).map((b, i) => { const t = .36 - i * .14; return [b[0], b[1], b[2], -Math.sin(.5) * t, Math.cos(.5) * t, 0, 'c', .5]; })],
  fang: [[.56, .16, .3, 0, .3, 0, 0xf1efe8], [.4, .18, .28, 0, .13, 0, 0xf1efe8], [.26, .18, .26, 0, -.05, 0, 0xf1efe8], [.14, .18, .2, 0, -.22, 0, 'c'], [.06, .12, .12, 0, -.36, 0, 'c']],
  cross: [[.3, .96, .3, 0, 0, 0, 'c'], [.96, .3, .3, 0, 0, 0, 'c'], [.14, .5, .32, -.06, .12, 0, W]],
  star: [[.96, .26, .26, 0, 0, 0, 'c'], [.26, .96, .26, 0, 0, 0, 'c'], [.26, .26, .96, 0, 0, 0, 'c'], [.62, .2, .2, 0, 0, 0, 'c', .785], [.62, .2, .2, 0, 0, 0, 'c', -.785], [.32, .32, .32, 0, 0, 0, W]],
  flake: [[1, .12, .12, 0, 0, 0, 'c'], [1, .12, .12, 0, 0, 0, 'c', 1.047], [1, .12, .12, 0, 0, 0, 'c', -1.047], [.24, .24, .2, 0, 0, 0, W], ...[0, 1.047, 2.094, 3.14, 4.19, 5.24].map(a => [.14, .14, .14, Math.cos(a) * .44, Math.sin(a) * .44, 0, W])],
  wave: [...ring(.5, 14, .14, 'c', 0), ...ring(.28, 9, .12, W, .08), [.16, .16, .16, 0, .14, 0, 'c']],
  foot: [[.26, .1, .34, -.2, 0, .12, 'c'], [.12, .1, .12, -.3, 0, -.12, 'c'], [.12, .1, .12, -.12, 0, -.14, 'c'], [.26, .1, .34, .2, .02, -.18, 'c'], [.12, .1, .12, .1, .02, -.42, 'c'], [.12, .1, .12, .28, .02, -.44, 'c']],
  drop: [[.1, .14, .1, 0, .46, 0, 'c'], [.22, .16, .22, 0, .32, 0, 'c'], [.36, .18, .36, 0, .15, 0, 'c'], [.48, .22, .48, 0, -.05, 0, 'c'], [.44, .16, .44, 0, -.24, 0, 'c'], [.26, .1, .26, 0, -.36, 0, 'c'], [.1, .16, .1, -.12, .02, .2, W], [.14, .14, .14, .38, .34, 0, 'c'], [.1, .1, .1, -.36, .42, 0, 'c']],
  bubble: [...ring(.46, 14, .12, 'c', 0, false), ...ring(.46, 14, .12, 'c', 0, true), [.14, .14, .14, -.18, .22, .2, W]],
  boom: [[.36, .36, .36, 0, 0, 0, 0xffe28a], ...[0, .785, 1.57, 2.36, 3.14, 3.93, 4.71, 5.5].map((a, i) => [i % 2 ? .3 : .46, .14, .14, Math.cos(a) * (i % 2 ? .38 : .44), Math.sin(a) * (i % 2 ? .38 : .44), 0, 'c', a]), [.2, .2, .4, 0, 0, 0, 0xfff6dc]],
  wind: [...Array.from({ length: 7 }, (_, i) => [.18, .08, .1, -.42 + i * .14, .3 + Math.sin(i * .9) * .06, 0, 'c']), ...Array.from({ length: 6 }, (_, i) => [.18, .08, .1, -.3 + i * .14, 0 + Math.sin(i * .9 + 1) * .06, 0, W]), ...Array.from({ length: 5 }, (_, i) => [.18, .08, .1, -.36 + i * .14, -.3 + Math.sin(i * .9 + 2) * .06, 0, 'c'])],
  spiral: spiral('c'),
  swordIc: [[.15, .62, .08, 0, .14, 0, 'c'], [.09, .1, .08, 0, .5, 0, 'c'], [.06, .56, .09, 0, .14, 0, W], [.44, .08, .12, 0, -.2, 0, G], [.08, .22, .08, 0, -.35, 0, D], [.12, .1, .12, 0, -.48, 0, G]],
  arrow: [[.06, .8, .06, 0, -.02, 0, 0x8a6240], [.2, .1, .08, 0, .38, 0, 'c'], [.12, .1, .08, 0, .46, 0, 'c'], [.05, .08, .08, 0, .53, 0, 'c'], [.16, .14, .04, 0, -.38, 0, W]],
  split: [-.6, 0, .6].flatMap(a => [[.05, .6, .05, Math.sin(-a) * .1, .0 + Math.cos(a) * .1 - .1, 0, 0xd8cfb8, a], [.16, .1, .07, Math.sin(-a) * .38, Math.cos(a) * .38 - .1, 0, 'c', a]]).concat([[.12, .12, .1, 0, -.42, 0, G]]),
  hourglass: [[.52, .08, .52, 0, .42, 0, G], [.52, .08, .52, 0, -.42, 0, G], [.36, .18, .36, 0, .26, 0, 'c'], [.22, .1, .22, 0, .12, 0, 'c'], [.08, .08, .08, 0, 0, 0, 'c'], [.22, .1, .22, 0, -.12, 0, 'c'], [.36, .18, .36, 0, -.26, 0, 'c'], [.05, .8, .05, .22, 0, .22, G], [.05, .8, .05, -.22, 0, -.22, G]],
  boot: [[.42, .1, .66, 0, -.4, .08, D], [.36, .2, .5, 0, -.26, .1, 'c'], [.32, .5, .32, 0, .06, -.06, 'c'], [.38, .1, .38, 0, .34, -.06, W]],
  shieldIc: [[.62, .46, .12, 0, .16, 0, 'c'], [.46, .2, .12, 0, -.15, 0, 'c'], [.26, .14, .12, 0, -.31, 0, 'c'], [.68, .06, .14, 0, .4, 0, G], [.16, .16, .14, 0, .1, .02, W]],
  leafIc: [[.05, .5, .05, 0, -.2, 0, 0x7a5638, .3], [.34, .16, .06, -.04, .02, 0, 'c', .5], [.42, .16, .06, .02, .18, 0, 'c', .5], [.34, .14, .06, .08, .33, 0, 'c', .5], [.2, .1, .06, .12, .44, 0, 'c', .5], [.3, .03, .07, .02, .2, 0, W, .5]],
  chunk: [[.46, .34, .4, 0, -.06, 0, 'c'], [.3, .24, .3, .14, .2, .04, 'c'], [.22, .2, .24, -.2, .14, -.06, 'c'], [.12, .1, .1, -.08, .32, .1, W]],
  shard: [[.2, .7, .2, 0, 0, 0, 'c', .2], [.14, .44, .14, .2, -.12, .06, 'c', -.35], [.12, .36, .12, -.2, -.16, -.04, 'c', .5], [.06, .4, .06, -.03, .06, .1, W, .2]],
  mountain: [[.8, .2, .5, 0, -.3, 0, 0x8d9aa6], [.6, .2, .44, -.05, -.1, 0, 0x99a5af], [.4, .2, .36, -.08, .1, 0, 0x99a5af], [.22, .18, .24, -.1, .28, 0, W], [.36, .3, .3, .3, -.2, 0, 0x7f8c98], [.16, .14, .16, .3, -.02, 0, W]],
};
// id → [模型, 色]（武器は 'weapon'・防具は 'armor'・こぺんは 'mini'）
export const ICON_OF = {
  ...rookMap(()=>['weapon']),
  ironSword: ['weapon'], amberBlade: ['weapon'], oakStaff: ['weapon'], shortBow: ['weapon'], roundShield: ['weapon'], leatherFlipper: ['weapon'], woodSled: ['weapon'], twinBlades: ['weapon'], bellRelic: ['weapon'], ironSpear: ['weapon'], woodAxe: ['weapon'], ironHammer: ['weapon'], woodCrossbow: ['weapon'],
  moltenSword: ['weapon'], echoSword: ['weapon'], frostTwin: ['weapon'], shadeTwin: ['weapon'], sandLongbow: ['weapon'], crystalBow: ['weapon'], sandFort: ['weapon'], moltenAegis: ['weapon'], mistStaff: ['weapon'], prismStaff: ['weapon'], leafSeal: ['weapon'], starTome: ['weapon'], crimsonBlade: ['weapon'], hornBlade: ['weapon'], scorpSpear: ['weapon'], icicleSpear: ['weapon'], emberAxe: ['weapon'], elderAxe: ['weapon'], quakeHammer: ['weapon'], iceBreaker: ['weapon'], sandCrossbow: ['weapon'], eyeCrossbow: ['weapon'], frostClaw: ['weapon'], ironGauntlet: ['weapon'], frostSled: ['weapon'], moltenSled: ['weapon'],
  ironCrest: ['shieldIc', 0xe8836a], wallPrism: ['gem', 0x9fd8ff], lifeChorus: ['heart', 0xc9b3ff], mendEdge: ['cross', 0xe8836a], ironSpring: ['drop', 0x7fa6d8],
  echoHit: ['wave', 0xf4f0e6], frostMark: ['flake', 0x7fc8ff], autoWall: ['shieldIc', 0x9fd8ff], healFlash: ['cross', 0xffe28a], sprite: ['mini'],
  cloth: ['armor'], ironMail: ['armor'], mageRobe: ['armor'], furCoat: ['armor'],
  luckyCharm: ['gem', 0x7fd0ff], featherPin: ['feather', 0xf1efe8], heartLocket: ['heart', 0xd8644a], bellCharm: ['bell', 0xe8c25a], frostRing: ['ring', 0x9fe4ff], venomFang: ['fang', 0x8fd06a],
  shock: ['wave', 0xffd98a], trail: ['foot', 0xd9b47a], frostBreath: ['flake', 0x9fd8f4], miasma: ['flaskIc', 0x8fd06a], shell: ['bubble', 0x8fc8f4], counter: ['star', 0xe8836a],
  mend: ['cross', 0x7fc76a], callPen: ['mini'], lastStand: ['heart', 0xf09a7a],
  blast: ['boom', 0xe8836a], heal: ['cross', 0x7fc76a], barrier: ['bubble', 0x9fd8ff], gale: ['wind', 0xd8f0ff], vortex: ['spiral', 0xb9a0f4], quake: ['mountain', 0xd8c08a], silverBreath: ['flake', 0xbfe8ff], starfall: ['star', 0xffe28a], bloom: ['leafIc', 0xb48ad8], march: ['mini'], lance: ['arrow', 0xffffff], torrent: ['wave', 0xf4f0e6], aurora: ['bell', 0x9fe8a8],
  atk: ['weaponOf:sword'], def: ['weaponOf:shield'], spd: ['feather', 0xa8e0b0], odd: ['star', 0xc9b3ff],
  // カスタム（設定画 15・25：中身が わかる 形）
  sharp: ['swordIc', 0xe8836a], quick: ['wind', 0xffd27a], keen: ['star', 0xffe28a], heavy: ['boom', 0xf2b05a], plain: ['swordIc', 0xf4f0e6], echo: ['wave', 0x7fc8ff],
  wide: ['bubble', 0xf4c88a], swift: ['boot', 0x9fd8a8], wall: ['shieldIc', 0x7fa6d8], bulwark: ['shieldIc', 0xe8836a], arcane: ['bubble', 0x9fd8ff], overflow: ['drop', 0x9fd8ff],
  backlash: ['star', 0xe8836a], smite: ['cross', 0xe8836a], lifebond: ['heart', 0xc9b3ff], pack: ['mini'], partner: ['heart', 0xffd27a], chill: ['flake', 0x9fe4ff],
  frostEdge: ['swordIc', 0x9fe4ff], plague: ['skullIc', 0x8fd06a], pierce: ['arrow', 0xd8dde2], split: ['split', 0xd8dde2], leech: ['fang', 0xd8644a], focus: ['targetIc', 0x9fe4ff], linger: ['hourglass', 0xc9b3ff],
  // 素材
  ember: ['chunk', 0xff8a40], magma: ['chunk', 0xff4a20], wood: ['logIc', 0xa07040], spiritLeaf: ['leafIc', 0x9ff0a0], gemShard: ['shard', 0x9fc8ff], prism: ['gem', 0xf0b0ff], starShard: ['star', 0xfff3a0],
  lifeDrop: ['drop', 0xe8836a], crystalEye: ['eyeIc', 0xc9a0f0], amberFang: ['fang', 0xff9f3a], ripplePin: ['wave', 0x9fc8ff], thankBell: ['bell', 0x9ff0a0], magnetStone: ['magnetIc', 0xd8dde2], starGuard: ['star', 0xfff3a0],
  killShock: ['boom', 0xff8a40], killBreath: ['cross', 0x9ff0a0],
  // 指南書 40・41 の のこり（12/16）
  steelBall: ['weapon'], blazeBall: ['weapon'], starChain: ['weapon'], fisherNet: ['weapon'], thornNet: ['weapon'], crystalNet: ['weapon'], snowCannon: ['weapon'], frostCannon: ['weapon'], coreCannon: ['weapon'], woodFish: ['weapon'], boltFish: ['weapon'], starFish: ['weapon'],
  fireGuard: ['armor'], dawnMail: ['armor'], spiritWeave: ['armor'], gliderCoat: ['armor'], gatherApron: ['armor'], plainIron: ['armor'], starVest: ['armor'],
  farCrystal: ['bubble', 0xbfe8ff], twinClasp: ['claspIc', 0xc9a0f0], pierceShard: ['shard', 0xd8dde2],
  vital: ['heart', 0xd8644a], mender: ['cross', 0x7fc76a], reach: ['arrow', 0xbfe8ff], venomEdge: ['swordIc', 0x8fd06a], spiritUp: ['mini'], rampart: ['bubble', 0x7fa6d8], recast: ['clockIc', 0xffe28a], pulse: ['beatIc', 0xff8a40], gather: ['bagIc', 0xffd27a],
  venomBurst: ['boom', 0x8fd06a], spillGuard: ['bubble', 0x9ff0a0], windStep: ['wind', 0xffd27a], steadfast: ['shieldIc', 0xd8c08a], aimMark: ['eyeIc', 0xc9a0f0], twinShot: ['arrow', 0x9fe4ff], streamShot: ['arrow', 0x9fe4ff],
  wallBreak: ['boom', 0x9fd8ff], guardSprite: ['mini', 0xbfe8ff], spiritBreath: ['cross', 0xc9b3ff], spiritEcho: ['wave', 0xc9b3ff], elemEcho: ['wave', 0xb48ad8],
  // 指南書 41（12/16）
  windCape: ['armor'], guardPlate: ['armor'], sproutCloak: ['armor'], crystalGarb: ['armor'], thornShell: ['armor'], galeGarb: ['armor'],
  thunderRing: ['ring', 0xffe14a], venomRing: ['ring', 0x8fd06a], stormCharm: ['boltIc', 0xffe14a], boltEdge: ['swordIc', 0xffe14a], chainBolt: ['boltIc', 0xffe14a], thunderCall: ['split', 0xffe14a], counterEcho: ['shieldIc', 0xffe2a0], starBless: ['star', 0xfff6b0], guardianSpirit: ['mini', 0xbfe8ff],
  inferno: ['boom', 0xff8a40], emberRing: ['ring', 0xff8a40], cinderCharm: ['flameIc', 0xff8a40], flameEdge: ['swordIc', 0xff8a40], wildfire: ['flameIc', 0xff6a30], emberAura: ['flameIc', 0xff8a40], kindle: ['flameIc', 0xff8a40],
  plainRing: ['ring', 0xf4f0e6], ironHeart: ['ring', 0x7fa6d8], sproutBell: ['bell', 0x9fe07a], compass: ['compassIc', 0xa8e0b0], frostBloom: ['flake', 0xbfe8ff], herbPin: ['leafIc', 0x8fd06a],
  packFlute: ['mini'], spiritPact: ['heart', 0xc9b3ff], filmNeck: ['neckIc', 0xb8d8ff], lifeRing: ['ring', 0xd8644a], killClock: ['clockIc', 0xfff3a0],
  critWave: ['wave', 0xffe28a], iceBreak: ['shard', 0x9fe4ff], venomNeedle: ['arrow', 0x8fd06a], interceptWave: ['shieldIc', 0xffd98a], healWave: ['wave', 0x7fc76a], lifeStrike: ['cross', 0xd8644a],
  fleetWind: ['wind', 0xa8e0b0], killSummon: ['mini'], huntBeat: ['beatIc', 0xff8a40], lifeFlame: ['candleIc', 0xffb070],
  horn: ['hornIc', 0xf2ead8], stormTail: ['feather', 0xf0c27a], giantCore: ['shard', 0x6fd8ff], royalJelly: ['jarIc', 0xffd25a], scorpShell: ['plateIc', 0x8a5a3c], snowFur: ['feather', 0xf4f8fb], magmaPlate: ['plateIc', 0xff6a30], owlPlume: ['feather', 0xd8b080], prismClaw: ['clawIc', 0xb8d8ff], emberHeart: ['flameIc', 0xff7a3a], elderSeed: ['seedIc', 0xa8d86a], queenShard: ['gem', 0xd8c8ff],
  hornCrest: ['hornIc', 0xe8b04a], stormBand: ['wind', 0xf0c27a], giantHeart: ['heart', 0x6fd8ff], queenNectar: ['drop', 0xff9ad8], shellGuard: ['shieldIc', 0xf0c040], snowCharm: ['bubble', 0xf4f8fb], magmaShell: ['plateIc', 0xff8a40], owlQuill: ['feather', 0xe8c890], clawWard: ['clawIc', 0xb8d8ff], emberCrown: ['crownIc', 0xff8a40], elderRing: ['ring', 0xc8f08a], queenTiara: ['tiaraIc', 0xd8c8ff],
    leaf: ['leafIc', 0x9ccc6a], sand: ['pileIc', 0xe0b878], frost: ['shard', 0xa8e0f5], gleaf: ['leafIc', 0xffd25a], amber: ['gem', 0xff9f3a], core: ['flake', 0xd6f3ff],
};
// こぺん（MINI）に 足す 小物：品ごとに 1〜3箱 [はば, 高さ, おく, x, y, z, 色]（y は MINI と 同じ 0＝足もと）
export const MINI_VAR = {
  sprite: [[.2, .2, .2, -.3, .6, .04, 0xb4ffff], [.08, .08, .08, -.33, .63, .17, 0xffffff]],   // 頭の よこの 光の 玉
  callPen: [[.14, .14, .1, 0, .43, .25, 0xf1a533], [.27, .27, .06, 0, .43, .33, 0xffdf74]],   // 口に メガホン
  pack: [[.045, .74, .045, -.3, .33, 0, 0x95502e], [.3, .2, .03, -.13, .58, 0, 0xe8836a]],   // 旗
  spiritUp: [[.42, .06, .07, 0, .68, .175, 0xffdf74], [.42, .06, .07, 0, .68, -.175, 0xffdf74], [.07, .06, .28, .175, .68, 0, 0xffdf74], [.07, .06, .28, -.175, .68, 0, 0xffdf74]],   // 頭の 上の 光の 輪
  guardSprite: [[.05, .38, .3, -.24, .27, .08, 0x9fd8ff], [.04, .12, .12, -.285, .27, .08, 0xffffff]],   // 左手の 盾
  packFlute: [[.52, .065, .065, .08, .42, .22, 0xc8a060], [.075, .075, .075, -.2, .42, .22, 0x95502e]],   // 口に 横笛
  killSummon: [[.065, .44, .04, .29, .53, 0, 0xe8eef4], [.19, .045, .09, .29, .3, 0, 0xf1a533], [.045, .1, .045, .29, .23, 0, 0x5a2d2c]],   // ふり上げた 剣
};
// ツリーの 点（道の 色で）
export const PATH_C = { atk: 0xe8935a, def: 0x6f9fe0, heal: 0x7cc56a, spd: 0x4fc3b0, odd: 0xa98be0 };
const NODE_M = { a1: 'swordIc', a2: 'star', a3: 'boom', a4: 'swordIc', d1: 'heart', d2: 'shieldIc', d3: 'shieldIc', d4: 'swordIc', h1: 'cross', h2: 'fang', h3: 'bubble', h4: 'drop', s1: 'boot', s2: 'wind', s3: 'spiral', s4: 'hourglass', o1: 'hourglass', o2: 'wave', o3: 'heart', o4: 'split' };
const NODE_P = { a: 'atk', d: 'def', h: 'heal', s: 'spd', o: 'odd' };
for (const id in NODE_M) ICON_OF[id] = [NODE_M[id], PATH_C[NODE_P[id[0]]]];
