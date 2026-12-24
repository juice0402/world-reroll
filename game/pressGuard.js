// 押して いる 間は「知らせで 起きる 描き直し」を 待つ（計算だけ・点検 tools/pressGuard.mjs）
// なぜ：マウスは「押す → はなす」の 間に 押した ボタンが 入れかわると click が 出ない（#168 で 見つけた・8回に 1回）。
//      タッチは 出るが、押して いる 物が 指の 下で 入れかわるのは 同じ。
// 使い方：mountPress(拠点の 要素) を 1回 → later(fn)＝押して いなければ すぐ・押して いれば はなした あと（click の あと）に 1回だけ。
//        fn は 走る ときに もう一度 条件を 見る こと（待つ 間に ページが かわって いる ことが ある）
export const PRESS = { hold: 3000, after: 350 };   // 押しっぱなしを 待つ 上限・はなしてから click を 待つ 上限（ms）
let down = false, wait = null, timer = 0;

function free() {
  clearTimeout(timer); down = false;
  const f = wait; wait = null;
  if (f) f();
}
const arm = ms => { clearTimeout(timer); timer = setTimeout(free, ms); };

export function mountPress(el, win = window) {
  el.addEventListener('pointerdown', () => { down = true; arm(PRESS.hold); }, true);
  win.addEventListener('pointerup', () => { if (down) arm(PRESS.after); }, true);   // click は この すぐ あと（タッチは 少し おくれる ことが ある）
  win.addEventListener('pointercancel', free, true);                                // 指で 送った（スクロール）・電話など
  win.addEventListener('click', () => { if (down) free(); });                        // 拠点の タップの 処理が 終わった あと（外側で 受ける）
  win.addEventListener('blur', free);
}

export function later(fn) { if (down) wait = fn; else fn(); }
export const pressing = () => down;
