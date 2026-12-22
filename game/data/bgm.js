// 曲（BGM）の 表：ファイルと ループ 1回の 秒・どの 場面で どの 曲か（鳴らすのは game/bgm.js）
// 曲を 足す：assets/bgm/ に ループ版の mp3 を 置き、BGM_FILES に 1行（loop＝切った サンプル数 ÷ 44100／1回だけ 鳴らす 物は once＝長さの 秒）→ 下の 表に id を 足す。出どころは docs/sounds.md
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
  'boss-fennec': { f: 'assets/bgm/boss-fennec.mp3', loop: 65.99998 },
  'boss-flame': { f: 'assets/bgm/boss-flame.mp3', loop: 102.40000 },
  'boss-sprout': { f: 'assets/bgm/boss-sprout.mp3', loop: 76.79998 },
  'boss-prism': { f: 'assets/bgm/boss-prism.mp3', loop: 115.20000 },
  'king-a': { f: 'assets/bgm/king-a.mp3', loop: 109.58238 },
  'king-b': { f: 'assets/bgm/king-b.mp3', loop: 112.94107 },
  'field2-a': { f: 'assets/bgm/field2-a.mp3', loop: 140.80005 },
  'field2-b': { f: 'assets/bgm/field2-b.mp3', loop: 133.38762 },
  'field2-c': { f: 'assets/bgm/field2-c.mp3', loop: 128.00005 },
  'field2-d': { f: 'assets/bgm/field2-d.mp3', loop: 97.71433 },
  'reso-a': { f: 'assets/bgm/reso-a.mp3', loop: 115.19998 },
  'reso-b': { f: 'assets/bgm/reso-b.mp3', loop: 102.40000 },
  'field3-a': { f: 'assets/bgm/field3-a.mp3', loop: 111.62667 },
  'field3-b': { f: 'assets/bgm/field3-b.mp3', loop: 79.91116 },
  'field3-c': { f: 'assets/bgm/field3-c.mp3', loop: 120.00041 },
  'field3-d': { f: 'assets/bgm/field3-d.mp3', loop: 96.00011 },
  'event': { f: 'assets/bgm/event.mp3', loop: 61.36417 },
  'sp-gold': { f: 'assets/bgm/sp-gold.mp3', loop: 109.41134 },
  'sp-gem': { f: 'assets/bgm/sp-gem.mp3', loop: 92.69152 },
  'sp-slime': { f: 'assets/bgm/sp-slime.mp3', loop: 102.40002 },
  'sp-awaken': { f: 'assets/bgm/sp-awaken.mp3', loop: 135.00002 },
  'sp-sanct': { f: 'assets/bgm/sp-sanct.mp3', loop: 92.30746 },
  'sp-star': { f: 'assets/bgm/sp-star.mp3', loop: 41.13837 },
  'jingle-win': { f: 'assets/bgm/jingle-win.mp3', once: 25.6 },
  'jingle-lose': { f: 'assets/bgm/jingle-lose.mp3', once: 17.3 },
};
export const BGM = {
  vol: .5,          // はじめの 大きさ（設定の つまみ・0〜1）
  gain: .25,        // つまみに かける 倍率（12/22 しょーくん「音が 大きすぎて SE が 一切 聞こえない・四分の一くらいで 良さそう」）
  store: 'reroll-bgm-1',   // 端末に とって おく 入れ物の 名前
  every: .3,        // 場面を 見る 間隔（秒）
  retry: 6,         // 読めなかった 曲を もう一度 ためすまで（秒）
  fade: { base: 2, field: 2.5, boss: 1.2, hush: 1.6, event: 1, jingle: .5 },   // 切りかえの 長さ（秒）：拠点・フィールド・界主の 曲・界主の 前の 静けさ・突発イベント・ジングルの 前
  home: { asa: 'home-asa', yu: 'home-yu' },   // 前の 冒険が 帰還成功・まだ 出て いない＝朝／冒険終了（たおれた・終えた）＝夕方
  pages: { home: 'home', starter: 'home', go: 'home', diff: 'home', set: 'home', res: 'home', pair: 'pair', shop: 'shop' },   // ここに ない ページ（装備・ツリー・図鑑 ほか）は other
  other: 'gear', practice: 'gear',
  shops: { smith: 'shop-a', master: 'shop-a', scholar: 'shop-b', jeweler: 'shop-b' },
  // フィールド：ボスまでの 10ロールごとに 曲が かわる。from＝この ロールから 使う 組（深い 所の 曲を 足したら 行を ふやす）・順番は 冒険の シードで まぜる
  field: [{ from: 0, ids: ['field1-a', 'field1-b', 'field1-c', 'field1-d'] }, { from: 20, ids: ['field2-a', 'field2-b', 'field2-c', 'field2-d'] }, { from: 40, ids: ['field3-a', 'field3-b', 'field3-c', 'field3-d'] }],
  boss: { bossBoar: 'boss-boar', bossFennec: 'boss-fennec', bossGolem: 'boss-golem', bossFlame: 'boss-flame', bossSprout: 'boss-sprout', bossPrism: 'boss-prism' },   // 界主ごとの 曲。表に ない 界主は bossAny を 順に
  bossAny: ['boss-boar', 'boss-golem'],
  king: { a: 'king-a', b: 'king-b', at: .5 },   // 裏ボス：体力が at（割合）まで へったら 追いこみの 曲
  reso: ['reso-a', 'reso-b'],                   // 共鳴の 中ボス（中ボスの 種類で 交代）
  event: 'event',                               // 突発イベントが つづく 間
  special: { gold: 'sp-gold', gem: 'sp-gem', slime: 'sp-slime', awaken: 'sp-awaken', sanctuary: 'sp-sanct', star: 'sp-star' },   // 特別な 世界が 左右の どちらかに ある 間
  jingle: { win: 'jingle-win', lose: 'jingle-lose' },   // 冒険の あとの 画面で 1回だけ（帰還成功／冒険終了）。鳴って いる 間は 曲を 止める
};
