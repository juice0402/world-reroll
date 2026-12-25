// Game Center（アプリの 包み ios-kobo の 橋）：ランキング 1つ（到達ロール）と 実績 13こ。ブラウザでは APP_ の 関数が ないので 何も しない
// 表は docs/kobo/gamecenter.json（id・名前・点・バッジ）と 同じ ならび。数え方は 図鑑の 記録（guideRecord.js の titles()）＝前から 遊んで いる 人にも 入る
// syncGameCenter：取って ある 実績と 最高記録を ぜんぶ 送り直す（拠点を 開く たび・あとから サインインした とき 'app-gamecenter'）。何回 送っても よい
import { titles, catalogRoll, pairReturns } from './guideRecord.js';

export const BOARD = 'reroll_best';
// [実績の id, 取れたか（v＝称号の 記号 → いまの 数・roll＝到達ロール・pairs＝ふたりで 帰還した 回数）]
export const ACHIEVEMENTS = [
  ['reroll_first', s => s.v.first >= 1],
  ['reroll_ten', s => s.v.ten >= 10],
  ['reroll_boss', s => s.v.lords >= 1],
  ['reroll_home', s => s.v.home >= 1],
  ['reroll_pair', s => s.pairs >= 1],
  ['reroll_home5', s => s.v.home >= 5],
  ['reroll_crowd', s => s.v.crowd >= 1000],
  ['reroll_deep', s => s.v.deep >= 20],
  ['reroll_roll30', s => s.roll >= 30],
  ['reroll_roll50', s => s.roll >= 50],
  ['reroll_echo', s => s.v.echo >= 3],
  ['reroll_lords', s => s.open.lords],
  ['reroll_rare', s => s.v.rareHunter >= 3],
];
export function earned() {
  const v = {}, open = {}; for (const t of titles()) { v[t.id] = t.value; open[t.id] = t.open; }
  const roll = catalogRoll(), s = { v, open, roll: Number.isFinite(roll) ? roll : 0, pairs: pairReturns() };
  return { roll: s.roll, ids: ACHIEVEMENTS.filter(([, ok]) => ok(s)).map(([id]) => id) };
}
export function syncGameCenter() {
  if (typeof window === 'undefined' || (typeof window.APP_ACHIEVE !== 'function' && typeof window.APP_SCORE !== 'function')) return;
  try {
    const e = earned();
    if (e.roll > 0 && typeof window.APP_SCORE === 'function') window.APP_SCORE(e.roll);
    if (typeof window.APP_ACHIEVE === 'function') for (const id of e.ids) window.APP_ACHIEVE(id);
  } catch (_) { }
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('app-gamecenter', syncGameCenter);   // 画面の ない 点検（node）では 何も しない
