// ボクセルエンジン：こまの 早さ（12/14 軽くする）
// ・描くのは 1秒に 60こま まで（90Hz・120Hz の 画面でも 60。電池と 熱を へらす）
// ・adapt のとき：重い 端末で 1こまが ずっと おそい（42こま／秒 より 下）なら、画の こまかさ（pixel ratio）を 1段 下げる。
//   ずっと 速ければ 1段 もどす。もどして また おそくなった 段へは もう もどさない（行ったり来たりしない）
const STEP = 1000 / 60;
const FAST = 1000 / 57;   // 平均の 1こま（ms）。おそいの 線は o.slowFps（なければ 42）
const SLOW_SEC = 3, FAST_SEC = 20, WARM_SEC = 4;   // おそい／速いが これだけ 続いたら・はじめと もどった あとの この秒は 見ない

export function createPace(renderer, o = {}) {
  const base = Math.min(window.devicePixelRatio || 1, o.max || 2);
  const SLOW = 1000 / (o.slowFps || 42);
  const levels = (o.steps || [1, .8, .65]).map(k => base * k).map(v => Math.max(1, Math.round(v * 100) / 100)).filter((v, i, a) => i === 0 || v < a[i - 1]);
  let lv = 0, cap = 0, raised = false, acc = 0, prev = 0, last = 0, avg = STEP, slowT = 0, fastT = 0, warm = WARM_SEC;
  renderer.setPixelRatio(levels[0]);

  function set(n) { lv = n; renderer.setPixelRatio(levels[lv]); slowT = fastT = 0; warm = WARM_SEC; avg = STEP; }
  // うしろに 回して もどったら しばらく 見ない。とても 重い 端末（1こま 100ms より おそい）も 下げられるように、1秒より 長い 間だけ よける（12/15 Codex #5 の 19）
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) { warm = WARM_SEC; last = 0; } });
  function adapt(ms) {
    if (ms > 1000) { warm = WARM_SEC; return; }
    ms = Math.min(ms, 250); const s = ms / 1000;
    if (warm > 0) { warm -= s; return; }
    avg += (ms - avg) * .05;
    slowT = avg > SLOW ? slowT + s : 0;
    fastT = avg < FAST ? fastT + s : 0;
    if (slowT > SLOW_SEC && lv < levels.length - 1) { if (raised) cap = lv + 1; raised = false; set(lv + 1); }   // もどした 段で また おそい → もう もどさない
    else if (fastT > FAST_SEC && lv > cap) { raised = true; set(lv - 1); }
  }
  // rAF ごとに 呼ぶ。描く こまなら dt（秒）を、とばす こまなら -1 を かえす
  function step(now) {
    if (prev) acc += Math.min(now - prev, 100);
    prev = now;
    if (acc < STEP - 2) return -1;
    acc = Math.max(0, Math.min(acc - STEP, STEP));
    const ms = last ? now - last : STEP; last = now;
    if (o.adapt) adapt(ms);
    return Math.min(.05, Math.max(0, ms / 1000));
  }
  return { step, ratio: () => levels[lv], level: () => lv };
}
