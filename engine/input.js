// ボクセルエンジン：操作（タップ・左下に出るスティック・ドラッグ・2本指の拡大縮小・スワイプ・キーボード）
// mode：'tap'（タップで動く・ドラッグで見わたす）か 'stick'（下のほうをさわるとスティック）
// onGrab(x,y)：さわった所で 何かを つかむなら true（そのあと onGrabMove(x,y)・はなすと onGrabEnd()。島は 動かさない）
export function createInput({ stage, stickEl, knob, ghost, onTap, onSwipe, onDrag, onPinch, onGrab, onGrabMove, onGrabEnd }) {
  const I = { mode: 'tap', stick: { on: false, id: null, cx: 0, cy: 0, x: 0, y: 0, m: 0 }, keys: new Set(), used: false };
  const pts = new Map(); let ptr = null, pinchD = 0, pinched = false;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };

  stage.addEventListener('pointerdown', e => {
    try { stage.setPointerCapture(e.pointerId); } catch (_) { }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { pinchD = dist(); pinched = true; if (ptr?.grab) { ptr.grab = false; onGrabEnd && onGrabEnd(); } return; }
    if (pts.size > 2) return;
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; pinched = false;
    if (I.mode !== 'stick' && onGrab && onGrab(e.clientX, e.clientY)) ptr.grab = true;
    const st = I.stick;
    // スティックは画面の下のほう（上から40%より下）をさわった所に出る
    if (I.mode === 'stick' && !st.on && e.clientY > stage.clientHeight * .4) {
      st.on = true; st.id = e.pointerId; st.cx = e.clientX; st.cy = e.clientY; st.x = st.y = st.m = 0;
      stickEl.hidden = false; stickEl.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      knob.style.transform = ''; ghost.hidden = true; I.used = true;
    }
  });

  stage.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const lx = p.x, ly = p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) { const d = dist(); if (pinchD && d && onPinch) onPinch(d / pinchD); pinchD = d; return; }
    if (ptr && e.pointerId === ptr.id && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 10) ptr.moved = true;
    if (ptr?.grab && e.pointerId === ptr.id) { if (ptr.moved && onGrabMove) onGrabMove(e.clientX, e.clientY); return; }
    const st = I.stick;
    if (st.on && e.pointerId === st.id) {
      let dx = e.clientX - st.cx, dy = e.clientY - st.cy; const L = Math.hypot(dx, dy), R = 48;
      st.m = Math.min(1, L / R); st.x = L ? dx / L : 0; st.y = L ? dy / L : 0;
      if (L > R) { dx *= R / L; dy *= R / L; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (I.mode !== 'stick' && ptr && e.pointerId === ptr.id && ptr.moved && !pinched && onDrag) onDrag(e.clientX - lx, e.clientY - ly);
  });

  const end = e => {
    pts.delete(e.pointerId); if (pts.size < 2) pinchD = 0;
    const st = I.stick;
    if (st.on && e.pointerId === st.id) { st.on = false; st.m = 0; stickEl.hidden = true; }
    if (ptr && e.pointerId === ptr.id) {
      if (ptr.grab) { ptr.grab = false; onGrabEnd && onGrabEnd(); }
      const dt = performance.now() - ptr.t, dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
      if (e.type === 'pointerup' && !pinched) {
        if (!ptr.moved && dt < 450) onTap && onTap(e.clientX, e.clientY);
        else if (!onDrag && I.mode !== 'stick' && dt < 260 && Math.hypot(dx, dy) > 40) onSwipe && onSwipe(dx, dy);
      }
      ptr = null;
    }
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'];
  const norm = k => k.length === 1 ? k.toLowerCase() : k;
  window.addEventListener('keydown', e => { const k = norm(e.key); if (KEYS.includes(k)) { I.keys.add(k); e.preventDefault(); } });
  window.addEventListener('keyup', e => I.keys.delete(norm(e.key)));
  window.addEventListener('blur', () => I.keys.clear());

  // いまのスティックの向き（x：右 y：下・長さ m は 0〜1）。タップのときは止まっている
  I.vec = () => {
    if (I.mode !== 'stick') return { x: 0, y: 0, m: 0 };
    if (I.stick.on) return I.stick;
    const k = I.keys; let x = 0, y = 0;
    if (k.has('ArrowLeft') || k.has('a')) x--; if (k.has('ArrowRight') || k.has('d')) x++;
    if (k.has('ArrowUp') || k.has('w')) y--; if (k.has('ArrowDown') || k.has('s')) y++;
    const L = Math.hypot(x, y); return L ? { x: x / L, y: y / L, m: 1 } : { x: 0, y: 0, m: 0 };
  };
  I.setMode = m => { I.mode = m; I.stick.on = false; stickEl.hidden = true; ghost.hidden = m !== 'stick' || I.used; };
  I.placeGhost = (x, y) => { ghost.style.transform = `translate(${x}px,${y}px)`; };
  return I;
}
