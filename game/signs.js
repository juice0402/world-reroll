// 3つから えらぶ 札：ロープで つるされた 縦長の 挿絵つきの 札が、上から ビヨーンと 落ちてくる（ばねで はずむ・ゆれる）
// えらぶと 光って ほかの 札は 上へ もどる。くずれ はじめると ぜんぶ 上へ。戦いは 止めない（札の 外は さわれる）
import { DIMS } from './data/dims.js';
import { choose, warnLeft } from './roll.js';
import { paintArt } from './signart.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const $ = id => document.getElementById(id);
const S = [], ROPE = 16, K = 240, C = 10;   // ロープの 長さ（点）・ばねの 強さ・とまりやすさ
let key = '', beam = null, by = -90, bv = 0;

export function mountSigns() {
  const box = $('signs');
  box.innerHTML = '<div class="beam"><b id="sgWhere"></b><span class="tbar"><i id="sgTime"></i></span></div><div class="row">' +
    [0, 1, 2].map(i => `<button type="button" class="sign" data-i="${i}"><i class="rope l"></i><i class="rope r"></i><span class="board"><canvas></canvas><b></b></span></button>`).join('') + '</div>';
  box.addEventListener('click', e => { const b = e.target.closest('.sign'); if (b && !b.classList.contains('out')) choose(+b.dataset.i); });
  beam = box.querySelector('.beam');
  for (const el of box.querySelectorAll('.sign')) S.push({ el, cv: el.querySelector('canvas'), name: el.querySelector('b'), ropes: el.querySelectorAll('.rope'), y: -600, vy: 0, r: 0, vr: 0, wait: 0, out: true, id: '' });
}

function setup(R) {
  $('sgWhere').textContent = R.side === 0 ? '◀ 左が くずれる ・ つぎの 世界を えらんで' : 'つぎの 世界を えらんで ・ 右が くずれる ▶';
  const h = S[0].el.offsetHeight || 220;
  S.forEach((s, i) => {
    s.id = R.cands[i]; paintArt(s.cv, s.id); s.name.textContent = DIMS[s.id] ? DIMS[s.id].name : s.id;
    s.y = -(h + 140 + i * 30); s.vy = 0; s.r = (i - 1) * .06; s.vr = 0; s.wait = .12 + i * .1; s.out = false; s.landed = false;
  });
  by = -90; bv = 0; sfx('boing');
}

export function updSigns(dt) {
  if (!beam) return;
  dt = Math.min(dt, .05);
  const R = ctx.R, show = R && R.phase === 'warn';
  if (show) { const k = R.roll + ':' + R.cands.join(); if (k !== key) { key = k; setup(R); } }
  else if (key) { key = ''; S.forEach((s, i) => { s.out = true; s.wait = i * .05; }); }
  // 横木（札を つるす 棒）
  bv += (K * ((show ? 0 : -90) - by) - C * 1.6 * bv) * dt; by += bv * dt;
  beam.style.transform = `translateY(${by.toFixed(1)}px)`;
  $('signs').classList.toggle('on', show || by > -80);
  if (show) $('sgTime').style.transform = `scaleX(${warnLeft().toFixed(3)})`;
  const h = S[0].el.offsetHeight || 220;
  S.forEach((s, i) => {
    const away = s.out || (show && R.pick && R.pick !== s.id);
    if ((s.wait -= dt) > 0 && !away) return;
    const target = away ? -(h + 160) : 0, kk = away ? K * .6 : K;
    s.vy += (kk * (target - s.y) - C * s.vy) * dt; s.y += s.vy * dt;
    if (!away && !s.landed && s.y > -6 && s.vy > 0) { s.landed = true; s.vr += (Math.random() - .5) * 1.2; }   // 着いた はずみで ゆれる
    s.vr += (-60 * s.r - 2.2 * s.vr) * dt; s.r += s.vr * dt;
    const st = 1 + Math.max(-.05, Math.min(.09, s.vy * .00028)), pick = show && R.pick === s.id;   // 速く 落ちる ほど 縦に のびる（ビヨーン）
    s.el.style.transform = `translateY(${s.y.toFixed(1)}px) rotate(${s.r.toFixed(3)}rad) scale(${pick ? 1.06 : 1},${(st * (pick ? 1.06 : 1)).toFixed(3)})`;
    const rope = Math.max(0, ROPE + s.y);
    for (const r of s.ropes) { r.style.height = rope + 'px'; r.style.top = -rope + 'px'; }
    s.el.classList.toggle('on', pick); s.el.classList.toggle('out', away);
    s.el.style.visibility = s.y < -(h + 150) ? 'hidden' : 'visible';
  });
}
