// お店の 見た目の 段階（指南書 45・46 を 1店ずつ 広げる 表）。広げる ときは docs/SHOPS.md の 手順で、この 表を 1行 かえる
// stage：45 の 朝の 舞台を 作る 関数の 名前（shop3d.js の MORNING に ある 物・'' は 前の 舞台）。'' で ない お店は、カメラの わくと ズームも 鍛冶屋と 同じ（工房は 画面の 上から 板の 12 下まで）
// ui46：46 の 画面（上 36% に 工房・横 1段の 一覧・台座で 回る 展示・八角の 金の 解放）。false は 前の 画面（2段の 一覧）
// beat：解放を 合わせる 打点の 周期（秒）。店主の 動きの 周期と 同じ 数に する（鍛冶屋は 金づち 1.2秒）。0 は 押して 0.42秒 あとに 解放
// 解放を 待つ あいだの 字は data/words.js の wait
export const SHOP_LOOK = {
  smith: { stage: 'forge', ui46: true, beat: 1.2 },   // 朝の 工房（12/16 #18・#21）
  scholar: { stage: 'study', ui46: false, beat: 0 },   // 朝の 書斎（12/16 #22）・画面は 前の まま
  jeweler: { stage: '', ui46: false, beat: 0 },
  master: { stage: '', ui46: false, beat: 0 },
};
