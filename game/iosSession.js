// Safari・アプリ内表示とも同じ扱い。複数の通知が前後しても自動再開しない。
export function mountSession({ interrupt: stop, layout, canvas, clear, gap }) {
  let away = false, lost = false, request = 0;
  const active = new Set();
  let last;
  function interrupt(transient = false) {
    active.clear();
    last = null;
    stop(transient && !blocked());
  }
  const blocked = () => away || lost || document.hidden;
  function refresh() {
    if (request || blocked()) return;
    request = requestAnimationFrame(() => {
      request = 0;
      if (!blocked()) layout();
    });
  }
  document.addEventListener('visibilitychange', () => document.hidden ? interrupt() : refresh());
  window.addEventListener('pagehide', () => { away = true; interrupt(); });
  window.addEventListener('pageshow', () => { away = false; refresh(); });
  // 表示中のフォーカス移動・向きの通知と、実際に隠れた場合を区別する。
  window.addEventListener('blur', () => interrupt(true));
  window.addEventListener('focus', refresh);
  window.addEventListener('orientationchange', () => { interrupt(true); refresh(); });
  window.visualViewport?.addEventListener('resize', refresh);
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); lost = true; interrupt();
  });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; refresh(); });
  // 複数の指のうち1本が離れたとき、ほかの指の入力は残す。
  const stage = canvas.parentElement;
  stage.addEventListener('pointerdown', e => active.add(e.pointerId));
  for (const type of ['pointerup','pointercancel']) stage.addEventListener(type, e => active.delete(e.pointerId));
  stage.addEventListener('lostpointercapture', e => {
    if (active.delete(e.pointerId) && !active.size) clear();
  });
  // 初めて開いた一覧の生成に時間がかかっても、表示後から間隔を測る。
  const page=()=>document.getElementById('base').dataset.p;
  document.addEventListener('click', e => {
    if (last && last.b === e.target.closest?.('button')) last.time=performance.now();
  });
  // 同じ位置の次のタップが、入れ替わった別のボタンに落ちるのを防ぐ。
  document.addEventListener('click', e => {
    const b = e.target.closest?.('button');
    if (!b || !e.detail || !(e.clientX || e.clientY)) return; // キーボード・読み上げ操作は除外
    const now = performance.now();
    if (last && now-last.time < gap() && Math.hypot(e.clientX-last.x,e.clientY-last.y)<18 &&
        (page()!==last.page || !last.b.isConnected || last.b.closest('[hidden],dialog:not([open])'))) {
      last.time=now;
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    last = {b,page:page(),time:now,x:e.clientX,y:e.clientY};
  },true);
  return blocked;
}
