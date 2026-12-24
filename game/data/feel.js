// 当たった 手ごたえの 数（game/hitFeel.js・dmgNum.js・bits.js）。見た目だけ：戦闘の 時計・乱数・計算・通信には さわらない
import { TUNE, TUNE_UI } from './tune.js';
// 調整パネル（?dev=1）の つまみ 4つ：下の 数に かける 倍率（1 が ふつう・0 で なし）。しょーくんが 貼った 数は ここの 1 を 書きかえる
// （tune.js は 400行 いっぱいなので、ここから 足して いる）
Object.assign(TUNE, { feelStop: 1, feelSpark: 1, feelChip: 1, feelNum: 1 });
TUNE_UI.push(
  ['feelStop', '当たった 敵の 止まりと つぶれ（0 なし・1 ふつう）', 0, 2.5, .1],
  ['feelSpark', '当たった 所の 火花（0 なし・1 ふつう）', 0, 2.5, .1],
  ['feelChip', 'はじけた ボクセルが のこる 長さ（0 のこらない・1 ふつう）', 0, 3, .1],
  ['feelNum', 'ダメージの 数字の 大きさ（0 なし・1 ふつう）', 0, 2, .1],
);
// [ふつう, 軽い とき] の 2つ ならびは、エフェクト軽減（設定）か 画面が 混んで いる とき（festivalBudget の busy）に 右を 使う
export const FEEL = {
  // 当たった 敵：その場で 一瞬 止まって 見える（hold 秒）→ ease 秒で 本当の 位置へ 追いつく。計算の 上では もう はじかれて いる
  hold: .05, holdHeavy: .085, ease: .06, jitter: .04,
  // つぶれて もどる（横に ふくらむ 割合・もどる 速さ）
  squash: .2, squashHeavy: .34, squashLight: .1, spring: 34, damp: 13,
  // 自分の 武器：当てたら ふりぬきを 少し 止める（秒）
  swing: .05, swingHeavy: .08,
  // 火花（かけらの むれで 描く＝描く 回数は ふえない）：すじ [長さ, 太さ, 秒]・とびちる 粒の 数と 速さ・1こまに 出す 組の 上限
  streak: [1.2, .06, .08], streakHeavy: [2, .09, .11], sparks: 4, sparksHeavy: 8, sparkSpeed: 7.5, sparkLife: .22, sparkSize: .1, perFrame: [6, 3],
  // はじけて のこる ボクセル：たおした とき chipsKill こ・強い 当たりで chipsHit こ。地面に rest 秒 のこる・のこる 数の 上限
  chipsKill: 5, chipsHit: 1, chipSize: .15, rest: 4.5, restHit: 2.2, fade: .35, restCap: [140, 50], restSize: .7,   // restSize：止まったら この 倍に ちぢむ（落とし物と まちがえない ように 小さく）
  // 画面の ゆれ（会心と 重い 当たりだけ・cool 秒は あけて）
  shake: .05, shakeCool: .3,
  // ダメージの 数字（1回の 描画・同じ 敵への 数字は merge 秒 まとめる）。動き：横 side・上 jump の 速さで とび出して grav で 落ちる・spin で かたむく
  num: { cap: [36, 14], life: .72, fade: .16, size: .52, crit: 1.5, small: .78, merge: .2, pop: .11, side: [.9, 1.7], jump: [3.4, 4.4], grav: 13, spin: .55 },
};
