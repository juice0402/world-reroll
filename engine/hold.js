// ボクセルエンジン：長押しで あるく（12/15 reroll で足した）
// 画面を おしている間、キャラクター → 指の 向きに あるく。向きは 8方向に そろえる（dirs() が 0 なら そろえない）
// 指が キャラクターの 近く（dead() の 点の数より 内）は あるかない。そこを みじかく おして はなすと onTapChar()
// 指が 2本なら、あとから おした 指の 向き（両手の 親指で 左右を 持ちかえられる）
// charAt()：キャラクターの 画面の 点 [x, y]（stage の 左上から）
// on()：いま これを 使うか（スティックと 切りかえる）
export function createHold({ stage, charAt, onTapChar, dirs = () => 8, dead = () => 44, on = () => true }) {
  const H = { keys: new Set(), used: false };
  const pts = new Map();   // id → { x, y, sx, sy, t, near, moved }
  let order = [];
  const rel = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  stage.addEventListener('pointerdown', e => {
    if (!on()) return;
    try { stage.setPointerCapture(e.pointerId); } catch (_) { }
    const [x, y] = rel(e), [cx, cy] = charAt();
    pts.set(e.pointerId, { x, y, sx: x, sy: y, t: performance.now(), near: Math.hypot(x - cx, y - cy) < dead() * 1.2, moved: false });
    order = order.filter(i => i !== e.pointerId); order.push(e.pointerId); H.used = true;
  });
  stage.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    [p.x, p.y] = rel(e); if (Math.hypot(p.x - p.sx, p.y - p.sy) > 14) p.moved = true;
  });
  const end = e => {
    const p = pts.get(e.pointerId); if (!p) return;
    pts.delete(e.pointerId); order = order.filter(i => i !== e.pointerId);
    if (e.type === 'pointerup' && p.near && !p.moved && performance.now() - p.t < 350) onTapChar && onTapChar();
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'];
  const norm = k => k.length === 1 ? k.toLowerCase() : k;
  window.addEventListener('keydown', e => { if (!on()) return; const k = norm(e.key); if (KEYS.includes(k)) { H.keys.add(k); e.preventDefault(); } if (k === ' ') { onTapChar && onTapChar(); e.preventDefault(); } });
  window.addEventListener('keyup', e => H.keys.delete(norm(e.key)));
  window.addEventListener('blur', () => { H.keys.clear(); pts.clear(); order = []; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { H.keys.clear(); pts.clear(); order = []; } });

  // いまの 向き（x：右 y：下・m は 0 か 1）・角度 a・8方向の 番号 i（右=0 から 時計まわり・そろえない／止まっていれば -1）
  H.vec = () => {
    let x = 0, y = 0;
    const id = order[order.length - 1], p = id != null && pts.get(id);
    if (p) {
      const [cx, cy] = charAt(); x = p.x - cx; y = p.y - cy;
      if (Math.hypot(x, y) < dead()) { x = y = 0; }
    } else {
      const k = H.keys;
      if (k.has('ArrowLeft') || k.has('a')) x--; if (k.has('ArrowRight') || k.has('d')) x++;
      if (k.has('ArrowUp') || k.has('w')) y--; if (k.has('ArrowDown') || k.has('s')) y++;
    }
    const L = Math.hypot(x, y); if (!L) return { x: 0, y: 0, m: 0, i: -1, a: 0 };
    let a = Math.atan2(y, x), i = -1;
    if (dirs() === 8) { i = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; a = i * Math.PI / 4; }
    return { x: Math.cos(a), y: Math.sin(a), m: 1, i, a };
  };
  H.down = () => pts.size > 0;
  H.clear = () => { pts.clear(); order = []; H.keys.clear(); };
  return H;
}
