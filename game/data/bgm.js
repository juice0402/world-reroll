// 曲（BGM）の 表：ファイルと ループ 1回の 秒・どの 場面で どの 曲か（鳴らすのは game/bgm.js）
// 曲を 足す：assets/bgm/ に ループ版の mp3 を 置き、BGM_FILES に 1行（loop＝切った サンプル数 ÷ 44100）→ 下の 表に id を 足す。出どころは docs/sounds.md
// 同じ 名前の ファイルを 差しかえる ときは BGM.store の 数字を 上げる（端末に とって おいた 古い 曲を 使わない ように）
export const BGM_FILES = {
  'home-asa': { f: 'assets/bgm/home-asa.mp3', loop: 31.99891 },
  'home-yu': { f: 'assets/bgm/home-yu.mp3', loop: 73.53723 },
  'pair': { f: 'assets/bgm/pair.mp3', loop: 97.49995 },
  'gear': { f: 'assets/bgm/gear.mp3', loop: 40.35150 },
  'shop-a': { f: 'assets/bgm/shop-a.mp3', loop: 124.91531 },
  'shop-b': { f: 'assets/bgm/shop-b.mp3', loop: 98.08580 },
  'field1-a': { f: 'assets/bgm/field1-a.mp3', loop: 51.19968 },
  'field1-b': { f: 'assets/bgm/field1-b.mp3', loop: 72.00000 },
  'field1-c': { f: 'assets/bgm/field1-c.mp3', loop: 61.69723 },
  'field1-d': { f: 'assets/bgm/field1-d.mp3', loop: 88.00197 },
  'boss-boar': { f: 'assets/bgm/boss-boar.mp3', loop: 92.00070 },
  'boss-golem': { f: 'assets/bgm/boss-golem.mp3', loop: 62.76925 },
};
export const BGM = {
  vol: .5,          // はじめの 大きさ（設定の つまみ・0〜1）
  gain: .25,        // つまみに かける 倍率（12/22 しょーくん「音が 大きすぎて SE が 一切 聞こえない・四分の一くらいで 良さそう」）
  store: 'reroll-bgm-1',   // 端末に とって おく 入れ物の 名前
  every: .3,        // 場面を 見る 間隔（秒）
  retry: 6,         // 読めなかった 曲を もう一度 ためすまで（秒）
  fade: { base: 2, field: 2.5, boss: 1.2, hush: 1.6 },   // 切りかえの 長さ（秒）：拠点・フィールド・界主の 曲・界主の 前の 静けさ
  home: { asa: 'home-asa', yu: 'home-yu' },   // 前の 冒険が 帰還成功・まだ 出て いない＝朝／冒険終了（たおれた・終えた）＝夕方
  pages: { home: 'home', starter: 'home', go: 'home', diff: 'home', set: 'home', res: 'home', pair: 'pair', shop: 'shop' },   // ここに ない ページ（装備・ツリー・図鑑 ほか）は other
  other: 'gear', practice: 'gear',
  shops: { smith: 'shop-a', master: 'shop-a', scholar: 'shop-b', jeweler: 'shop-b' },
  // フィールド：ボスまでの 10ロールごとに 曲が かわる。from＝この ロールから 使う 組（深い 所の 曲を 足したら 行を ふやす）・順番は 冒険の シードで まぜる
  field: [{ from: 0, ids: ['field1-a', 'field1-b', 'field1-c', 'field1-d'] }],
  boss: { bossBoar: 'boss-boar', bossGolem: 'boss-golem' },   // 界主ごとの 曲。まだ ない 界主は bossAny を 順に
  bossAny: ['boss-boar', 'boss-golem'],
};
