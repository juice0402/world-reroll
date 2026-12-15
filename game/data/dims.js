// ディメンション（世界）の表。足すときは 1つ ふやす（色・かざり・敵の 色・落とす 素材）
// top：地面の 上の色（まぜて使う） soil：土の色 deep：いちばん下
// mount：岩山（3〜5マスの かたまり・数は TUNE.mounts）の 岩の 色・てっぺんの 色（なし null）・上に のせる かざりと わりあい
// deco：通れる かざり（動かない）と そのマスの わりあい
// flora：動く 草むら（game/grass.js）p 草の ある マスの わりあい・n 1つの 草むらの 本数・c [葉, 先] の 色・fl 花の わりあい・fc 花の 色
// puff：歩く ほこりの 色・prints：足あとが のこる
// water：池の 色（c まぜる・fall 滝）・bank 池の ほとり
// hill：北の 小高い 山（side 横の 色・top てっぺんの 色〔なければ 地面の 色〕・slope 高くなる 速さ・flat 台地の 高さ〔なければ とがる〕・deco 上の かざりと わりあい）
// foe：敵の 色（形は data/foes.js の 行動ごと。色の 名前 a・b・e・w は 形の 中で 使う） mix：わく 敵の 重み
// drop：ふつうの 素材 rare：めずらしい 素材（1行の お知らせが 出る）
export const DIMS = {
  grass: {
    name: '草原', card: [0x86a95a, 0x7b5e40],
    top: [0x86a95a, 0x7c9f52, 0x90b262, 0x7a9a4e], soil: [0x8a6b4a, 0x7b5e40], deep: 0x5f4632,
    mount: { rock: [0x8f9088, 0x9a9b92, 0x85867e], cap: 0x7a9a4e, top: ['tree', .5] },
    water: { c: [0x4f8fbf, 0x5a9ccb, 0x4785b4], fall: 0x6fb0dc }, bank: 0xb9b07a,
    hill: { side: [0x8a6b4a, 0x7b5e40, 0x6f5338], slope: .8, deco: ['tree', .35] }, deco: [], flora: { p: .42, n: [2, 4], c: [[0x6d9a45, 0x8fbf5a], [0x5f8f3e, 0x7aa84e], [0x7aa84e, 0x9cc86a]], fl: .08, fc: [0xf2d36a, 0xe2a0a6, 0xf4f0e8] }, puff: 0x8a6b4a,
    foe: {
      slime: { a: 0x7cc25d, b: 0x5a9a44, e: 0x22302a, w: 0xe9f5df },
      shooter: { a: 0xd8c39a, b: 0xa8513f, e: 0x2a2420, w: 0xf3ead6 },
      charger: { a: 0x8a6142, b: 0x5e4230, e: 0x1f1a16, w: 0xeee4cf },
    },
    mix: { slime: 6, shooter: 2, charger: 2 },
    drop: { id: 'leaf', name: '草の せんい', c: 0x9ccc6a }, rare: { id: 'gleaf', name: 'こがねの 葉', c: 0xffd25a },
  },
  desert: {
    name: '砂漠', card: [0xd9c08c, 0xa57d52],
    top: [0xd9c08c, 0xd2b683, 0xe0c897, 0xcdb07c], soil: [0xb48a5c, 0xa57d52], deep: 0x7f5d3e,
    mount: { rock: [0xb07f52, 0xa5764a, 0xbd8d5e], cap: 0xd9be8a, top: ['cactus', .35] },
    water: { c: [0x3f9fb0, 0x4aacbc, 0x3a92a3], fall: 0x6cc0cc }, bank: 0xb89a68,
    hill: { side: [0xb07f52, 0xa5764a, 0xbd8d5e], slope: 1, flat: 1.9, deco: ['cactus', .12] }, deco: [['pebble', .05]], flora: { p: .14, n: [2, 3], c: [[0xb59a5a, 0xd2bb7c], [0xa88c50, 0xc9ae70]], fl: 0, fc: [] }, puff: 0xe0c897, prints: 1,
    foe: {
      slime: { a: 0xdcb66c, b: 0xb8924e, e: 0x3a2a1a, w: 0xf6ead0 },
      shooter: { a: 0xb89a72, b: 0x6f9a5a, e: 0x2a2018, w: 0xf2e8d4 },
      charger: { a: 0xa45a36, b: 0x7a3f26, e: 0x22140e, w: 0xf2e6cc },
    },
    mix: { slime: 5, shooter: 2, charger: 3 },
    drop: { id: 'sand', name: '砂岩の かけら', c: 0xe0b878 }, rare: { id: 'amber', name: '太陽の こはく', c: 0xff9f3a },
  },
  snow: {
    name: '氷原', card: [0xeef3f6, 0x7f8c98],
    top: [0xeef3f6, 0xe6edf2, 0xf4f7f9, 0xdde6ee], soil: [0x8d9aa6, 0x7f8c98], deep: 0x66717c,
    mount: { rock: [0x8d9aa6, 0x99a5af, 0x7f8c98], cap: 0xf4f7f9, top: ['pine', .45] },
    water: { c: [0x8cc4e0, 0x9fd0e8, 0x7fb8d6], fall: 0xb8e2f4 }, bank: 0xc9d6e0,
    hill: { side: [0x8d9aa6, 0x99a5af, 0x7f8c98], slope: 1.05, deco: ['pine', .3] }, deco: [['bump', .06], ['icebit', .03]], flora: { p: .1, n: [2, 3], c: [[0x9fc4b8, 0xe8f4f8], [0x8fb6ac, 0xdcecf2]], fl: .015, fc: [0xbfe6f4] }, puff: 0xf4f7f9, prints: 1,
    foe: {
      slime: { a: 0xe8f1f7, b: 0xb8cfe0, e: 0x2a3440, w: 0xffffff },
      shooter: { a: 0xa9d6ee, b: 0x5fa6cf, e: 0x1e2c3a, w: 0xf2fbff },
      charger: { a: 0xd8dde2, b: 0x8b939b, e: 0x22282e, w: 0xf7f4ea },
    },
    mix: { slime: 5, shooter: 3, charger: 2 },
    drop: { id: 'frost', name: '氷の かけら', c: 0xa8e0f5 }, rare: { id: 'core', name: '雪結晶の しん', c: 0xd6f3ff },
  },
};
export const DIM_IDS = Object.keys(DIMS);
