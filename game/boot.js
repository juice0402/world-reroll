// よみこみの 見はり（ふつうの script・main.js より 先に うごく）
// ファイルが とれない・はじまる前に エラー・45秒たっても はじまらない → 「ひらきなおす」ボタン
(function () {
  var done = false;
  function fail() {
    var el = document.getElementById('loading');
    if (done || !el || el.hidden) return;
    done = true;
    el.innerHTML = '<div>ひらけなかったよ<br><small>電波の よい所で もう一度</small><br>' +
      '<button type="button" id="reloadBtn">ひらきなおす</button></div>';
    document.getElementById('reloadBtn').addEventListener('click', function () { location.reload(); });
  }
  addEventListener('error', fail, true);
  addEventListener('unhandledrejection', fail);
  setTimeout(fail, 45000);
})();
// App Store の スクショの 場面（#shot=名前）：自動の ためし（navigator.webdriver）の ときだけ 動く。人が さわる アプリ・ブラウザでは 何も しない
// ① #shot=名前 → ?scene=shot_名前 に 開きなおす（場面は game/shots.js・保存しない・サーバーに つながない）
// ② 乱数を 決まった ならびに・作りものの 時計：ゲームが 動きだしてから 12こま 進めて 止める＝毎回 同じ 絵
(function () {
  if (!navigator.webdriver) return;
  function go() { var m = /shot=(\w+)/.exec(location.hash); if (m) location.replace(location.pathname + '?scene=shot_' + m[1]); }
  go(); addEventListener('hashchange', go);
  if (!/[?&]scene=shot_/.test(location.search)) return;
  var r = 20261225;   // 乱数も 毎回 同じ ならびに（飾りの 草や 雲が 同じ 場所に 出る）
  Math.random = function () { r = (r + 0x6D2B79F5) | 0; var t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  var st = document.createElement('style');   // 画面の 部品の 動き（CSS）は すぐ 終わりの 形に（光の くりかえしで 絵が 変わらない ように）
  st.textContent = '*,*::before,*::after{animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important}';
  document.head.appendChild(st);
  var an = Element.prototype.animate;   // el.animate の 動きも 同じ（くりかえす 物は 消す・1回の 物は 終わりの 形）
  if (an) Element.prototype.animate = function (k, o) { var a = an.call(this, k, o); try { a.finish(); } catch (e) { a.cancel(); } return a; };
  var raf = window.requestAnimationFrame, n = 0, seen = -1;
  window.requestAnimationFrame = function (f) {
    return raf.call(window, function (ts) { if (window.__boot && ts !== seen) { seen = ts; n++; } f(1000 + Math.min(n, 12) * 1000 / 60); });
  };
})();
