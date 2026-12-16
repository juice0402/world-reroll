// ディメンション（世界）の表。足すときは 1つ ふやす（色・かざり・敵の 色・落とす 素材）
// top：地面の 上の色（まぜて使う） soil：土の色 deep：いちばん下
// mount：岩山（3〜5マスの かたまり・数は TUNE.mounts）の 岩の 色・てっぺんの 色（なし null）・上に のせる かざりと わりあい
// deco：通れる かざり（動かない）と そのマスの わりあい
// flora：動く 草むら（game/grass.js）p 草の ある マスの わりあい・n 1つの 草むらの 本数・c [葉, 先] の 色・fl 花の わりあい・fc 花の 色
// puff：歩く ほこりの 色・prints：足あとが のこる
// rim：島の ふちの 石レンガ（brick 色・vine たれる つた〔氷原は 雪〕・p つたの わりあい）・arch：石の アーチ（n こ）・ripple：砂の さざ波（c 色・k こまかさ・a こさ。12/15 しょーくん「砂漠とかコントラストが結構あるから見づらく」→ うすく）
// water：池の 色（c まぜる・fall 滝）・bank 池の ほとり
// hill：北の 小高い 山（side 横の 色・top てっぺんの 色〔なければ 地面の 色〕・slope 高くなる 速さ・flat 台地の 高さ〔なければ とがる〕・deco 上の かざりと わりあい）
// foe：世界で 色を かえる 敵の 色（ほかは data/foes.js の pal） mix：わく 敵の 重み（その 世界の 敵）
// drop：ふつうの 素材 rare：めずらしい 素材（1行の お知らせが 出る）
export const DIMS = {
  grass: {
    name: '草原', card: [0x86a95a, 0x7b5e40],
    top: [0x86a95a, 0x7c9f52, 0x90b262, 0x7a9a4e], soil: [0x8a6b4a, 0x7b5e40], deep: 0x5f4632,
    mount: { rock: [0x8f9088, 0x9a9b92, 0x85867e], cap: 0x7a9a4e, top: ['tree', .5] },
    water: { c: [0x4f8fbf, 0x5a9ccb, 0x4785b4], fall: 0x6fb0dc }, bank: 0xb9b07a,
    hill: { side: [0x8a6b4a, 0x7b5e40, 0x6f5338], slope: .8, deco: ['tree', .35] }, deco: [['lupine', .02], ['stones', .02]],
    rim: { brick: [0x8f9088, 0x9d9e96, 0x83847c, 0xa8a99f], vine: [0x5f8f3e, 0x6d9a45, 0x4f7f34], p: .34 }, arch: { n: 1, stone: [0xa3a49b, 0x8f9088, 0xb0b1a8, 0x98998f], key: 0xb9b9ae, moss: 0x6d9a45 }, flora: { p: .42, n: [2, 4], c: [[0x6d9a45, 0x8fbf5a], [0x5f8f3e, 0x7aa84e], [0x7aa84e, 0x9cc86a]], fl: .08, fc: [0xf2d36a, 0xe2a0a6, 0xf4f0e8] }, puff: 0x8a6b4a,
    foe: {
      shooter: { a: 0xd8c39a, b: 0xa8513f, e: 0x2a2420, w: 0xf3ead6 },
    },
    mix: { bee: 5, boar: 3, shooter: 2 },
    drop: { id: 'leaf', name: '草の せんい', c: 0x9ccc6a }, rare: { id: 'gleaf', name: 'こがねの 葉', c: 0xffd25a },
  },
  desert: {
    name: '砂漠', card: [0xd9c08c, 0xa57d52],
    top: [0xdcc48f, 0xd8bf89, 0xe0c995, 0xd5bb86], soil: [0xb48a5c, 0xa57d52], deep: 0x7f5d3e,
    mount: { rock: [0xb07f52, 0xa5764a, 0xbd8d5e], cap: 0xd9be8a, top: ['cactus', .35] },
    water: { c: [0x3f9fb0, 0x4aacbc, 0x3a92a3], fall: 0x6cc0cc }, bank: 0xb89a68,
    hill: { side: [0xb07f52, 0xa5764a, 0xbd8d5e], slope: 1, flat: 1.9, deco: ['cactus', .12] }, deco: [['pebble', .05]], flora: { p: .14, n: [2, 3], c: [[0xb59a5a, 0xd2bb7c], [0xa88c50, 0xc9ae70]], fl: 0, fc: [] }, puff: 0xe0c897, prints: 1,
    rim: { brick: [0xc9a873, 0xbf9c66, 0xd4b47e, 0xb48f5a] }, ripple: { c: 0xc29a62, k: .8, a: .35 },
    foe: {
      shooter: { a: 0xb89a72, b: 0x6f9a5a, e: 0x2a2018, w: 0xf2e8d4 },
    },
    mix: { fennec: 5, scorpion: 3, shooter: 2 },
    drop: { id: 'sand', name: '砂岩の かけら', c: 0xe0b878 }, rare: { id: 'amber', name: '太陽の こはく', c: 0xff9f3a },
  },
  snow: {
    name: '氷原', card: [0xeef3f6, 0x7f8c98],
    top: [0xeef3f6, 0xe6edf2, 0xf4f7f9, 0xdde6ee], soil: [0x8d9aa6, 0x7f8c98], deep: 0x66717c,
    mount: { rock: [0x8d9aa6, 0x99a5af, 0x7f8c98], cap: 0xf4f7f9, top: ['pine', .45] },
    water: { c: [0x8cc4e0, 0x9fd0e8, 0x7fb8d6], fall: 0xb8e2f4 }, bank: 0xc9d6e0,
    hill: { side: [0x8d9aa6, 0x99a5af, 0x7f8c98], slope: 1.05, deco: ['pine', .3] }, deco: [['bump', .06], ['icebit', .03]], flora: { p: .1, n: [2, 3], c: [[0x9fc4b8, 0xe8f4f8], [0x8fb6ac, 0xdcecf2]], fl: .015, fc: [0xbfe6f4] }, puff: 0xf4f7f9, prints: 1,
    rim: { brick: [0x8d9aa6, 0x99a5af, 0x7f8c98, 0xa5b0b9], vine: [0xf4f7f9, 0xe6edf2], p: .3 },
    foe: {
      shooter: { a: 0xa9d6ee, b: 0x5fa6cf, e: 0x1e2c3a, w: 0xf2fbff },
    },
    mix: { bunny: 5, golem: 2, shooter: 2 },
    drop: { id: 'frost', name: '氷の かけら', c: 0xa8e0f5 }, rare: { id: 'core', name: '雪結晶の しん', c: 0xd6f3ff },
  },
};
// 火山・森林・結晶洞窟（仕様書 3.5・指南書 39）。火山の 池は 溶岩の 色（光は 近くだけ・画面を 橙に そめない＝指南書 43）
Object.assign(DIMS, {
  volcano: {
    name: '火山', card: [0x5a504a, 0x3e3430],
    top: [0x5a504a, 0x544a44, 0x625852, 0x4e4640], soil: [0x3e3430, 0x352c28], deep: 0x2a2220,
    mount: { rock: [0x4a4240, 0x554c48, 0x3f3836], cap: null, top: ['lava', .4] },
    water: { c: [0xff7a30, 0xff9440, 0xf06a20], fall: 0xffa050 }, bank: 0x2c2422,
    hill: { side: [0x4a4240, 0x554c48, 0x3f3836], slope: 1.15, deco: ['lava', .25] }, deco: [['ember', .04], ['pebble', .03]],
    flora: { p: .06, n: [2, 3], c: [[0x6a5a40, 0x8a7450], [0x5a4a34, 0x7a6448]], fl: 0, fc: [] }, puff: 0x6a5f58, prints: 1,
    rim: { brick: [0x4a4240, 0x554c48, 0x3f3836, 0x5c524c] },
    foe: { shooter: { a: 0x8a6a5a, b: 0xd8642a, e: 0x1c1410, w: 0xffd8a0 } },
    mix: { lavaBeetle: 4, fireSpirit: 3, shooter: 1 },
    drop: { id: 'ember', name: '熱鉱石', c: 0xff8a40 }, rare: { id: 'magma', name: '溶岩のしん', c: 0xff4a20 },
  },
  forest: {
    name: '森林', card: [0x5f8a46, 0x6a5238],
    top: [0x5f8a46, 0x56803e, 0x6a9450, 0x527a3a], soil: [0x6a5238, 0x5c4630], deep: 0x46341f,
    mount: { rock: [0x7a7c70, 0x868878, 0x6e7066], cap: 0x4f7f34, top: ['bigtree', .55] },
    water: { c: [0x3f7f8f, 0x4a8a9a, 0x387482], fall: 0x6aaab8 }, bank: 0x6a8a4a,
    hill: { side: [0x6a5238, 0x5c4630, 0x524028], slope: .9, deco: ['bigtree', .45] }, deco: [['mush', .03], ['fern', .05]],
    rim: { brick: [0x7a7c70, 0x868878, 0x6e7066, 0x8e9080], vine: [0x4f7f34, 0x5f8f3e, 0x3f6a2c], p: .5 }, arch: { n: 1, stone: [0x868878, 0x7a7c70, 0x929484, 0x6e7066], key: 0x9a9c8e, moss: 0x4f7f34 },
    flora: { p: .55, n: [2, 4], c: [[0x4f7f34, 0x6d9a45], [0x5f8f3e, 0x7aa84e], [0x3f6a2c, 0x5f8f3e]], fl: .05, fc: [0xf4f0e8, 0xc9b3ff, 0xf2d36a] }, puff: 0x5a4a34,
    foe: { shooter: { a: 0xc8b890, b: 0x6a4a8a, e: 0x1c1410, w: 0xf4eee0 } },
    mix: { leafSprite: 4, owlMage: 2, bee: 2, shooter: 1 },
    drop: { id: 'wood', name: '森の木材', c: 0xa07040 }, rare: { id: 'spiritLeaf', name: '精霊の葉', c: 0x9ff0a0 },
  },
  crystal: {
    name: '結晶洞窟', card: [0x6a6a82, 0x4a4a5e],
    top: [0x6a6a82, 0x60607a, 0x74748c, 0x5c5c74], soil: [0x4a4a5e, 0x42425a], deep: 0x30304a,
    mount: { rock: [0x5a5a72, 0x64647c, 0x50506a], cap: null, top: ['crystal', .5] },
    water: { c: [0x7f9fe0, 0x8aaaf0, 0x7090d0], fall: 0xa0c0ff }, bank: 0x50506a,
    hill: { side: [0x5a5a72, 0x64647c, 0x50506a], slope: 1.05, deco: ['crystal2', .35] }, deco: [['crystal2', .02], ['geode', .025]],
    flora: { p: .05, n: [2, 3], c: [[0x6fa0a0, 0x9fe0e0], [0x7f90c0, 0xbfd0ff]], fl: .1, fc: [0xbfe0ff] }, puff: 0x8080a0,
    rim: { brick: [0x5a5a72, 0x64647c, 0x50506a, 0x6e6e86] },
    foe: { shooter: { a: 0xa8a8c8, b: 0x7f6fd0, e: 0x1a1430, w: 0xeef0ff } },
    mix: { crystalCrab: 4, crystalSprite: 3, shooter: 1 },
    drop: { id: 'gemShard', name: '結晶片', c: 0x9fc8ff }, rare: { id: 'prism', name: '虹のプリズム', c: 0xf0b0ff },
  },
});
// 特別な 世界（仕様書 3.6・指南書 39）：cat adv 有利（スライム大発生・覚醒領域・癒やしの聖域）／treasure お宝（黄金郷・宝石の楽園・星降る世界）
// burst 最初の 波の 倍・buff その 側に いる あいだ（atk 攻撃 +%・aspd 攻撃速度 +%・regen 1秒の 回復・guard 受ける ダメージ −%）・chests 宝箱の 数・rareMul めずらしい 素材の 倍・stars 星の かけらが 降る
const SPEC = (base, o) => Object.assign({}, DIMS[base], { special: 1 }, o);
Object.assign(DIMS, {
  garden: SPEC('crystal', {
    name:'宵灯の庭', cat:'rare', card:[0x655393,0xffbd68], stars:1,
    top:[0x5b5083,0x605588,0x635989,0x574f80], soil:[0x493062,0x402a59], deep:0x261636,
    mount:{rock:[0x47406f,0x50487a,0x595282],cap:0xf4a86e,top:['crystal',.48]},
    water:{c:[0x59aed4,0x6bc6df,0x639adc],fall:0x96e5fc}, bank:0x8176ac,
    rim:{brick:[0x554679,0x48396b,0x685288,0x7f659e]},
    flora:{p:.13,n:[2,3],c:[[0x457782,0x7cded2],[0x705597,0xe799da]],fl:.55,fc:[0xffca59,0xff927d,0xffecad]},
    puff:0xffc671, deco:[['star',.021],['crystal2',.023]], mix:{fireSpirit:2,crystalSprite:3,bee:2},
  }),
  slime: SPEC('grass', { name: 'スライム大発生', cat: 'adv', card: [0x9ccc6a, 0x8a6b4a], top: [0x9ccc6a, 0x94c462, 0xa4d472, 0x8cbc5a], mix: { slime: 10, bee: 1 }, burst: 2.2 }),
  awaken: SPEC('desert', { name: '覚醒領域', cat: 'adv', card: [0xe8c87a, 0xa57d52], top: [0xe8cc8a, 0xe4c684, 0xecd294, 0xe0c27e], buff: { atk: 30, aspd: 30 } }),
  sanctuary: SPEC('grass', { name: '癒やしの聖域', cat: 'adv', card: [0xa8d088, 0x8a6b4a], top: [0xa8d088, 0xa0c880, 0xb0d890, 0x98c078], buff: { regen: 6, guard: 30 },
    flora: Object.assign({}, DIMS.grass.flora, { fl: .25, fc: [0xf4f0e8, 0xffe07a, 0xf2b0c0] }), mix: { bee: 3, boar: 1 } }),
  gold: SPEC('desert', { name: '黄金郷', cat: 'treasure', card: [0xf0d070, 0xa57d52], top: [0xf0d478, 0xe8cc70, 0xf4dc84, 0xe4c468], chests: 6, mix: { fennec: 3, shooter: 1 } }),
  gem: SPEC('crystal', { name: '宝石の楽園', cat: 'treasure', card: [0x8a7ab0, 0x4a4a5e], top: [0x7a70a0, 0x726898, 0x8278a8, 0x6a6090], rareMul: 8 }),
  star: SPEC('snow', { name: '星降る世界', cat: 'treasure', card: [0x40507a, 0x2a3450], top: [0x5a6a94, 0x52628c, 0x62729c, 0x4a5a84], soil: [0x3a4466, 0x323c5c], deep: 0x222a44, stars: 1,
    deco: [['star', .025], ['icebit', .02]], mount: Object.assign({}, DIMS.snow.mount, { cap: 0x8a9ac4, top: ['crystal', .4] }), flora: { p: .08, n: [2, 3], c: [[0x6a7aa4, 0x9aaad4]], fl: .05, fc: [0xfff3a0] } }),
});
// 3択の えらび方（指南書 39）：1まいごとに 種類を 重みで（ふつう・有利・お宝）。すすんだ ロールで 有利と お宝が 少し ふえる。同じ 世界は 2まい 出さない
export const CHOICE_W = [[9, 88, 10, 2], [19, 84, 12, 4], [30, 80, 15, 5], [1e9, 75, 18, 7]];
// 世界の ほかで 手に はいる 素材（星降る世界の 星の かけら）
export const SPECIAL_MATS = { starShard: { id: 'starShard', name: '星のかけら', c: 0xfff3a0 } };

// 帰還の地（仕様書 3.6）：ボスを たおした あとの 3択に かならず 入る。敵は わかない（peace）・まん中に 帰還ポータル（game/adventure.js）
// special：ふつうの 3択には 出ない。形は 草原を もとに 明るく 花を 多く
DIMS.home = Object.assign({}, DIMS.grass, {
  name: '帰還の地', special: 1, peace: 1, card: [0x9cc46a, 0x8a6b4a],
  top: [0x98c066, 0x8fb85e, 0xa2c872, 0x8ab25a],
  flora: { p: .5, n: [2, 4], c: [[0x7aa84e, 0x9cc86a], [0x6d9a45, 0x8fbf5a]], fl: .3, fc: [0xffe07a, 0xf4f0e8, 0xf2b0c0, 0xb4a4ec] },
  arch: Object.assign({}, DIMS.grass.arch, { n: 2 }), mix: {},
});
export const DIM_IDS = Object.keys(DIMS).filter(k => !DIMS[k].special);   // ふつうの 3択の 世界
export const ADV_IDS = Object.keys(DIMS).filter(k => DIMS[k].cat === 'adv'), TREASURE_IDS = Object.keys(DIMS).filter(k => DIMS[k].cat === 'treasure');
