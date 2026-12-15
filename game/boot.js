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
