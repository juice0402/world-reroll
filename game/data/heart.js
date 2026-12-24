// ハート（ペアの 出撃だけに かかる・決まりは claude/code-rules.md の J）。数は しょーくん 12/25「1こ 20分 × 3こ」
// 計算は game/heartCalc.js・しくみは game/hearts.js・見た目は game/pairPage.js（ペアの ページの 上）
export const HEART = {
  max: 3,          // ハートの 数
  chargeMin: 20,   // 1こ 回復する 分（冒険中も 進む・ぜんぶで max × chargeMin 分）
  web: true,       // アプリで ない ページ（動画の ボタンが 出ない＝待つだけ）にも ハートを かける。false なら アプリだけ
  adWaitSec: 180,  // 動画の 返事が 来ない とき、ボタンを 押せる ように もどすまでの 秒
  key: 'world-reroll.heart.v1',   // 記録（まんたんに なる 時刻だけ・セーブの 持ち運びには 入れない）
};
