// 画面の 表示：上に ゲージと 3つの 世界・くずれる 側の 赤み・にげる 向き・方向の ガイド・小さな 体力・めずらしい 素材の 1行・たおれた
// 戦いの 画面を おおわない（数字や ボタンを ふやさない）
import { T } from '../engine/core.js';
import { TUNE } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { F, sideOf, sideState, splitX } from './field.js';
import { choose, warnLeft } from './roll.js';
import { ctx } from './state.js';

const $ = id => document.getElementById(id);
const v3 = new T.Vector3(), hex = c => '#' + c.toString(16).padStart(6, '0');
let cardsKey = '', noteT = 0, tipT = 0, cache = {};
const set = (el, k, v) => { if (cache[k] !== v) { cache[k] = v; el.textContent = v; } };

export function mountHud(onAgain) {
  $('cRow').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) choose(+b.dataset.i); });
  $('again').addEventListener('click', onAgain);
  const g = $('guide'); for (let i = 0; i < 8; i++) { const s = document.createElement('i'); g.appendChild(s); }
}
export function note(text) { const n = $('note'); n.textContent = text; n.classList.add('on'); noteT = 2.6; }
export function tip(text, sec = 6) { const t = $('tip'); t.textContent = text; t.hidden = false; tipT = sec; }

const scr = (x, y, z) => ctx.cam.project(v3.set(x, y, z));

export function updHud(dt) {
  const R = ctx.R, P = ctx.P, w = ctx.stageEl.clientWidth, h = ctx.stageEl.clientHeight;
  // ゲージ
  set($('rollN'), 'roll', 'ロール ' + R.roll);
  $('gFill').style.transform = `scaleX(${R.gauge.toFixed(3)})`;
  $('gauge').classList.toggle('full', R.phase !== 'hunt');
  let bag = 0; for (const k in ctx.bag) bag += ctx.bag[k];
  set($('bagN'), 'bag', '素材 ' + bag);
  // 3つの 世界
  const show = R.phase === 'warn';
  $('cards').hidden = !show;
  if (show) {
    const key = R.cands.join() + R.side;
    if (key !== cardsKey) {
      cardsKey = key;
      $('cRow').innerHTML = R.cands.map((id, i) => { const D = DIMS[id]; return `<button type="button" class="card" data-i="${i}"><span class="sw" style="--t:${hex(D.card[0])};--s:${hex(D.card[1])}"></span><b>${D.name}</b></button>`; }).join('');
      set($('cWhere'), 'where', R.side === 0 ? '◀ 左が くずれる' : '右が くずれる ▶');
      $('cards').classList.toggle('r', R.side === 1);
    }
    for (const b of $('cRow').children) b.classList.toggle('on', R.cands[+b.dataset.i] === R.pick);
    $('cTime').style.transform = `scaleX(${warnLeft().toFixed(3)})`;
  } else cardsKey = '';
  // くずれる 側の 赤み（画面の 外でも 向きが わかるように はしに 帯）
  const dz = $('danger'), doomed = R.phase === 'warn' ? R.side : -1;
  if (doomed >= 0) {
    const [bx] = scr(splitX(P.pos.z), 0, P.pos.z), cx = Math.max(0, Math.min(w, bx)), k = 1 - warnLeft();
    dz.hidden = false; dz.className = doomed === 0 ? 'l' : 'r';
    dz.style.setProperty('--x', cx + 'px'); dz.style.opacity = (.35 + .35 * k * (.5 + .5 * Math.sin(ctx.t * (6 + k * 14)))).toFixed(2);
  } else dz.hidden = true;
  // にげて（くずれる 側に いるとき）
  const fl = $('flee'), onDoom = doomed >= 0 && !P.down && sideOf(P.pos.x, P.pos.z) === doomed;
  fl.hidden = !onDoom;
  const [px, py] = scr(P.pos.x, 1.2, P.pos.z);
  if (onDoom) { fl.className = doomed === 0 ? 'r' : 'l'; fl.style.transform = `translate(${px.toFixed(0)}px,${(py - 34).toFixed(0)}px)`; }
  // 小さな 体力（へっているときだけ）
  const hb = $('hpb'), [hx, hy] = scr(P.pos.x, 0, P.pos.z);
  hb.hidden = P.down || P.hp >= P.max - .01;
  if (!hb.hidden) { hb.style.transform = `translate(${hx.toFixed(0)}px,${(hy + 14).toFixed(0)}px)`; hb.firstChild.style.transform = `scaleX(${(P.hp / P.max).toFixed(3)})`; hb.classList.toggle('low', P.hp < P.max * .3); }
  guide(w, h, P); $('stick').classList.toggle('off', P.down);
  // めずらしい 素材の 1行・はじめの ヒント
  if (noteT > 0 && (noteT -= dt) <= 0) $('note').classList.remove('on');
  if (tipT > 0) { if (P.moving && tipT > 2) tipT = 2; if ((tipT -= dt) <= 0) $('tip').hidden = true; }
  // たおれた
  $('over').hidden = !(P.down && P.downT > 1.1);
  if (!$('over').hidden) set($('overMsg'), 'over', `ロール ${R.roll} まで・素材 ${bag} こ`);
}

// 方向の ガイド：キャラから 線を のばして、画面の はしと まじわる 所に 小さな 矢印
// 8方向（TUNE.dirs 8）のときは 8つ（おしている 向きが こい）・360度の ときは おしている 向きに 1つだけ
function guide(w, h, P) {
  const g = $('guide'), eight = TUNE.dirs === 8, on = TUNE.guide && !TUNE.stick && !P.down && (eight || P.moving);
  g.hidden = !on; if (!on) return;
  const [cx, cy] = scr(P.pos.x, .5, P.pos.z), top = $('hud').getBoundingClientRect().bottom + 10, m = 18, bot = h - m;
  for (let i = 0; i < 8; i++) {
    const el0 = g.children[i]; el0.hidden = !eight && i > 0; if (el0.hidden) continue;
    const a = eight ? i * Math.PI / 4 : P.dirA, dx = Math.cos(a), dy = Math.sin(a);
    let t = 1e9;
    if (dx > 0) t = Math.min(t, (w - m - cx) / dx); if (dx < 0) t = Math.min(t, (m - cx) / dx);
    if (dy > 0) t = Math.min(t, (bot - cy) / dy); if (dy < 0) t = Math.min(t, (top - cy) / dy);
    const el = g.children[i], x = cx + dx * t, y = cy + dy * t;
    el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) rotate(${(a * 180 / Math.PI).toFixed(1)}deg)`;
    el.classList.toggle('on', eight ? P.dirI === i : true);
  }
}

// 確かめ用（?dev=1）：こまの 速さと 数
export function devInfo(fps, n) { const d = $('devInfo'); d.hidden = false; d.textContent = `${fps}fps シード${ctx.R.base} 敵${n.foes} 落${n.drops} 粒${n.bits} 左${sideState(0)} 右${sideState(1)} ${F.W}x${F.H}`; }
