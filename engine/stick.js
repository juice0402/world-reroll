// ボクセルエンジン：画面の 下に 固定した スティックで あるく（12/15 reroll で足した・hold.js と 同じ 口）
// el：スティックの 場所（CSS で 置く・pointer-events:none・見えなくて よい）。中の 1つめの 子が 指の 所に 出る 光（--k：たおした 強さ 0〜1）
// 場所の まわり（R × grab）で おしはじめた 指が スティックを 動かす。向きは 場所の まん中 → 指
// ほかの 所で キャラクターの 近くを みじかく おして はなすと onTapChar()
// charAt()：キャラクターの 画面の 点 [x, y]（stage の 左上から）・on()：いま これを 使うか
export function createStick({ stage, el, charAt, onTapChar, dirs = () => 0, dead = () => 44, grab = () => 1.7, on = () => true }) {
  const H = { keys: new Set(), used: false };
  const knob = el.firstElementChild;
  let pid = null, kx = 0, ky = 0, sim = null;   // 指の ずれ（点・まん中から）
  const taps = new Map();   // キャラを たたく 指：id → { sx, sy, t, moved }
  const rel = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const orb = () => { const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - s.left + r.width / 2, r.top - s.top + r.height / 2, r.width / 2]; };
  const show = () => {
    const R = orb()[2] || 1;
    knob.style.transform = `translate(${kx.toFixed(1)}px,${ky.toFixed(1)}px)`;
    el.style.setProperty('--k', Math.min(1, Math.hypot(kx, ky) / R).toFixed(2));
    el.classList.toggle('on', pid != null || !!sim);
  };
  const aim = (x, y) => { const [cx, cy] = orb(); kx = x - cx; ky = y - cy; show(); };

  stage.addEventListener('pointerdown', e => {
    if (!on()) return;
    try { stage.setPointerCapture(e.pointerId); } catch (_) { }
    const [x, y] = rel(e), [cx, cy, R] = orb(), [px, py] = charAt(); H.used = true;
    const nearChar = Math.hypot(x - px, y - py) < dead() * 1.2, tap = () => taps.set(e.pointerId, { sx: x, sy: y, t: performance.now(), moved: false });
    // スティックと キャラの 近くが かさなる 所（横の 画面・小さい 画面）：みじかく はなせば キャラを たたく・動かせば スティック
    if (pid == null && Math.hypot(x - cx, y - cy) < R * grab()) { pid = e.pointerId; if (nearChar) tap(); else aim(x, y); return; }
    if (nearChar) tap();
  });
  stage.addEventListener('pointermove', e => {
    const p = taps.get(e.pointerId), [x, y] = rel(e);
    if (p && Math.hypot(x - p.sx, y - p.sy) > 14) p.moved = true;
    if (e.pointerId === pid && (!p || p.moved)) aim(x, y);
  });
  const end = e => {
    if (e.pointerId === pid) { pid = null; kx = ky = 0; show(); }
    const p = taps.get(e.pointerId); if (!p) return; taps.delete(e.pointerId);
    if (e.type === 'pointerup' && !p.moved && performance.now() - p.t < 350 && on()) onTapChar && onTapChar();
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'];
  const norm = k => k.length === 1 ? k.toLowerCase() : k;
  window.addEventListener('keydown', e => { if (!on()) return; const k = norm(e.key); if (KEYS.includes(k)) { H.keys.add(k); e.preventDefault(); } if (k === ' ') { onTapChar && onTapChar(); e.preventDefault(); } });
  window.addEventListener('keyup', e => H.keys.delete(norm(e.key)));
  const drop = () => { H.keys.clear(); taps.clear(); pid = null; kx = ky = 0; show(); };
  window.addEventListener('blur', drop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });

  // いまの 向き（x：右 y：下・m は 0 か 1）・角度 a・8方向の 番号 i（そろえない／止まっていれば -1）
  // まん中から 半径の 14% より 内は あるかない。外なら 同じ 速さ
  H.vec = () => {
    let x = 0, y = 0;
    if (sim) [x, y] = sim;
    else if (pid != null) { const R = orb()[2] || 1; x = kx / R; y = ky / R; if (Math.hypot(x, y) < .14) x = y = 0; }
    else {
      const k = H.keys;
      if (k.has('ArrowLeft') || k.has('a')) x--; if (k.has('ArrowRight') || k.has('d')) x++;
      if (k.has('ArrowUp') || k.has('w')) y--; if (k.has('ArrowDown') || k.has('s')) y++;
    }
    const L = Math.hypot(x, y); if (!L) return { x: 0, y: 0, m: 0, i: -1, a: 0 };
    let a = Math.atan2(y, x), i = -1;
    if (dirs() === 8) { i = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; a = i * Math.PI / 4; }
    return { x: Math.cos(a), y: Math.sin(a), m: 1, i, a };
  };
  // 見た目用：いまの ようす（x・y は まん中 → 指 の 向きで 長さ 1 まで・k たおした 強さ）
  H.state = () => {
    const R = orb()[2] || 1; let x = sim ? sim[0] : kx / R, y = sim ? sim[1] : ky / R; const L = Math.hypot(x, y);
    if (L > 1) { x /= L; y /= L; }
    return { on: pid != null || !!sim, x, y, k: Math.min(1, L) };
  };
  H.down = () => pid != null;
  H.clear = () => drop();
  // 確かめ用：つまみを たおした ことに する（x・y は -1〜1・null で もどす）
  H.sim = (x, y) => { if (x == null) { sim = null; kx = ky = 0; } else { sim = [x, y]; const R = orb()[2] || 1; kx = x * R * .8; ky = y * R * .8; } show(); };
  return H;
}
