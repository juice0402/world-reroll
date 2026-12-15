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
// 帰還の地（仕様書 3.6）：ボスを たおした あとの 3択に かならず 入る。敵は わかない（peace）・まん中に 帰還ポータル（game/adventure.js）
// special：ふつうの 3択には 出ない。形は 草原を もとに 明るく 花を 多く
DIMS.home = Object.assign({}, DIMS.grass, {
  name: '帰還の地', special: 1, peace: 1, card: [0x9cc46a, 0x8a6b4a],
  top: [0x98c066, 0x8fb85e, 0xa2c872, 0x8ab25a],
  flora: { p: .5, n: [2, 4], c: [[0x7aa84e, 0x9cc86a], [0x6d9a45, 0x8fbf5a]], fl: .3, fc: [0xffe07a, 0xf4f0e8, 0xf2b0c0, 0xb4a4ec] },
  arch: Object.assign({}, DIMS.grass.arch, { n: 2 }), mix: {},
});
export const DIM_IDS = Object.keys(DIMS).filter(k => !DIMS[k].special);   // ふつうの 3択の 世界
