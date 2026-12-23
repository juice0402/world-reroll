// DOMを描き直しても、ページ移動・同じ画面の選択・戦闘への出発を区別する。
// アニメーション完了を待たずに入力とシミュレーションを続ける。
import { UI_MOTION as M } from './data/tune.js';

const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') || {matches:false};
const ease = 'cubic-bezier(.18,.8,.2,1)';
const snap = 'cubic-bezier(.18,.88,.29,1.18)';
const $ = id => document.getElementById(id);
let quiet = false, lite = false, homeAt = null, gate = null;
const running = new Set();
function play(el, frames, duration, delay = 0, easing = ease, loop = false) {
  if (!el || quiet || !el.animate) return;
  const a = el.animate(frames, { duration, delay, easing, fill:'backwards', iterations:loop ? Infinity : 1 });
  running.add(a);
  a.onfinish = a.oncancel = () => running.delete(a);
  return a;
}

export function motionLevel(value) {
  lite = value;
  quiet = lite || reduce.matches;
  $('app').classList.toggle('uiQuiet',quiet);
  if (quiet) {
    homeAt = null;
    for (const a of running) a.cancel();
    running.clear();
    document.querySelectorAll('.uiFx').forEach(el => el.remove());
  }
}
reduce.addEventListener?.('change', () => motionLevel(lite));

function appear(el, x, y, duration, wait = 0) {
  play(el,[{opacity:0,translate:x+'px '+y+'px'},{opacity:1,translate:'0 0'}],duration,wait);
}
function sweep(btn) {
  if (!btn || quiet) return;
  const line = document.createElement('i');
  line.className = 'sweep'; line.ariaHidden = 'true'; btn.appendChild(line);
  play(line,[{transform:'translateX(-100%)'}, {transform:'translateX(100%)',offset:.19},
    {transform:'translateX(100%)'}],M.shine,M.logo,'linear',true);
  play(btn.querySelector('.gy'),[{translate:'0px'}, {translate:'5px',offset:.12},
    {translate:'0px',offset:.2},{translate:'0px'}],M.shine,M.logo,'ease-in-out',true);
}

// 島とキャラのカメラ用。最初の3Dフレームから進める
export function islandEntrance() {
  if (quiet || homeAt === null) return 0;
  const now = performance.now();
  if (!homeAt) homeAt = now;
  const t = Math.min(1, (now-homeAt)/M.island);
  if (t === 1) homeAt = null;
  return (1-t) ** 3;
}
function home(page) {
  homeAt = 0;
  const cube = page.querySelector('.logo svg');
  play(cube,[{opacity:0,transform:'translateY(-14px) rotate(-24deg) scale(.64)'},
    {opacity:1,transform:'none'}],M.logo,0,snap);
  play(page.querySelector('.logo span'),[{opacity:0,clipPath:'inset(0 48%)',scale:'.94'},
    {opacity:1,clipPath:'inset(0 0)',scale:'1'}],M.logo,M.step);
  play(page.querySelector('.logo i'),[{scale:'0 1'},{scale:'1 1'}],M.row,3*M.step);
  page.querySelectorAll('.hb').forEach((el,i) => {
    appear(el,i ? 12 : -12,10,M.row,(i+3)*M.step);
    play(el.querySelector('svg'),[{rotate:'-22deg',scale:'.64'},{rotate:'0deg',scale:'1'}],M.row,(i+4)*M.step,snap);
  });
  appear(page.querySelector('.go'),0,18,M.row,M.step*5);
  appear(page.querySelector('.tr'),0,-8,M.page,M.step);
}

export function pageMotion(name, changed, back, action) {
  // innerHTML が置き換わると無限の光が残るので、その要素の演出だけを破棄
  for (const a of running) if (!a.effect?.target?.isConnected) a.cancel();
  if (quiet) return;
  const page = $('bpage');
  sweep(page.querySelector('.go'));
  if (!changed) {
    if (!action) return;
    const target = [...page.querySelectorAll('[data-a]')].find(el =>
      Object.keys(action).every(k => (k === 'v' && action.a === 'opt') || el.dataset[k] === action[k]));
    if (target && !target.classList.contains('off')) {
      play(target,[{scale:'.96',filter:'brightness(1.32)'},{scale:'1',filter:'brightness(1)'}],M.select,0,snap);
    }
    return;
  }
  if (name === 'home') { home(page); return; }
  homeAt = null;
  const dir = back ? -1 : 1;
  // リザルトと初回装備選択では見出しの親が非表示。
  if (name !== 'res' && name !== 'starter') appear($('bTitle'),dir*15,0,M.page);
  // #st3d はカメラ位置の基準。動かすのは手前の表示だけ
  for (const el of page.children) {
    if (el.id === 'st3d') continue;
    if (el.classList.contains('pnl')) appear(el,0,back ? -10 : 22,M.panel);
    else appear(el,dir*15,0,M.page);
  }
  const items = page.querySelectorAll('.mode,.drw,.skrow>.sk,.big3>span');
  [...items].slice(0,5).forEach((el,i) => appear(el,dir*14,0,M.page,(i+1)*M.step));
  if (name === 'res') {
    play(page.querySelector('.rtop b'),[{scale:'.8',opacity:0},{scale:'1',opacity:1}],M.row,M.step,snap);
    gateOpen();
  }
}

export function pauseMotion(box) {
  [...box.querySelectorAll(':scope > button')].forEach((el,i) => appear(el,0,8,M.page,i*M.step));
}
function layer() {
  const fx = document.createElement('div');
  fx.className = 'uiFx'; fx.setAttribute('aria-hidden','true'); document.body.appendChild(fx);
  return fx;
}
function clearAfter(a, fx) {
  if (!a) { fx.remove(); return; }
  a.finished.then(() => fx.remove(), () => fx.remove());
}

// 左右の世界が開く。画面遷移と同じタイミングで描き始め、操作は止めない
export function gateOpen() {
  if (quiet || !Element.prototype.animate) return;
  gate?.remove();
  const fx = gate = layer();
  fx.innerHTML = '<i class="wing"></i><i class="wing"></i><i class="seal"></i>';
  for (const [i,dir] of [-1,1].entries()) {
    play(fx.children[i],[{translate:'0%'},{translate:dir*101+'%'}],M.gate,0,'cubic-bezier(.64,0,.18,1)');
  }
  const seal = play(fx.lastChild,[{transform:'rotate(45deg)',opacity:1},
    {transform:'rotate(135deg) scale(1.5)',opacity:0}],M.gate);
  clearAfter(seal,fx);
}

// click 捕捉なのでスクロール中には光らない。画面が入れ替わってもタップした位置に残す
globalThis.document?.addEventListener('click', e => {
  if (quiet || !e.detail || !Element.prototype.animate) return;
  const btn = e.target.closest('#base [data-a],#pause button,#pauseBtn,#tgtBtn,.sign');
  if (!btn || btn.matches(':disabled,.off,.out,[aria-disabled=true]')) return;
  const fx = layer();
  const point = name => {
    const el = document.createElement('i'); el.className = name;
    el.style.left = e.clientX+'px'; el.style.top = e.clientY+'px'; fx.appendChild(el);
    return el;
  };
  const ring = play(point('echo'),[{opacity:1,scale:'.26'},{opacity:0,scale:'1.55'}],M.tap);
  for (const [x,y] of [[-26,-17],[23,-23],[27,12],[-19,21]]) {
    play(point('spark'),[{transform:'rotate(45deg)',opacity:1},
      {transform:'translate('+x+'px,'+y+'px) rotate(135deg) scale(.25)',opacity:0}],M.tap);
  }
  clearAfter(ring,fx);
},true);

export function leaveBase() {
  for (const a of running) if ($('base').contains(a.effect?.target)) a.cancel();
  homeAt = null;
}
