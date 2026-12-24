// 3つから えらぶ カード：上に 挿絵つきの カードが 3まい（上に のこり 秒）。上から どんっと 落ちて はずむ
// 3択の間は戦闘停止。投票が締め切られたら、札をしまって退避の時計に切り替える。
import { DIMS } from './data/dims.js';
import { FOES } from './data/foes.js';
import { BOSSES, RESO } from './data/bosses.js';
import { WORDS } from './data/words.js';
import { sideDim } from './field.js';
import { choose } from './roll.js';
import { iconURL } from './icons.js';
import { mountLock, updLock, resetLock, canVote } from './rollLock.js';
import { SEAL } from './data/tune.js';
import { ctx } from './state.js';

const $ = id => document.getElementById(id);
const S = [], K = 260, C = 13;   // ばねの 強さ・とまりやすさ
let first=null, key = '', tm = null, ty = -200, tv = 0, secs = '', label = '';

// 複数指ではブラウザが click を作らない。札を押した最初の指を優先する。
const card = target => target.closest?.('.sign:enabled:not(.out)');
// 2本目が札の外でも検知する。地面だけの操作と一時停止中の操作は奪わない。
function multi(e) {
  if (!key || !canVote(ctx.R) || !$('pause').hidden) return;
  const touches=Array.from(e.touches);
  if (!touches.some(t=>t.identifier===first)) {
    first=Array.from(e.changedTouches).find(t=>card(t.target))?.identifier;
  }
  if (first==null || touches.length<2) return;
  const b=card(touches.find(t=>t.identifier===first)?.target || $('signs'));
  if (!b || !$('signs').contains(b)) return;
  if (e.cancelable) e.preventDefault();
  if (ctx.R.pick!==ctx.R.cands[+b.dataset.i]) choose(+b.dataset.i);
}
const release=e=>{ if (first!=null && !Array.from(e.touches).some(t=>t.identifier===first)) first=null; };
function watchTouches(on) {
  first=null;
  const method=on?'addEventListener':'removeEventListener';
  document[method]('touchstart',multi,{capture:true,passive:false});
  for (const type of ['touchend','touchcancel']) document[method](type,release,true);
}

export function mountSigns() {
  const box = $('signs');
  mountLock(box);
  box.innerHTML = '<div class="row">' + [0, 1, 2].map(i => `<button type="button" class="sign" data-i="${i}"><img alt=""><span class="tags"></span><b></b><small></small><small hidden></small></button>`).join('') +
    '</div><div class="tm" role="timer"><small id="sgSide"></small><span id="sgVote">選択</span><b id="sgSec"></b></div>';
  box.addEventListener('click', e => {
    const b=card(e.target);
    if (b && canVote(ctx.R) && ctx.R.pick!==ctx.R.cands[+b.dataset.i]) choose(+b.dataset.i);
  });
  tm = box.querySelector('.tm');
  for (const el of box.querySelectorAll('.sign')) S.push({ el, cv: el.querySelector('img'), name: el.querySelector('b'), tags: el.querySelector('.tags'), y: -300, vy: 0, wait: 0, out: true, id: '' });
}

export function clearSigns() {
  if (key) watchTouches(false);
  resetLock();key='';ty=-200;tv=0;
  for(const s of S){s.out=true;s.y=-300;s.vy=0;s.wait=0;}
  $('signs').classList.remove('on');
}

function setup(R) {
  watchTouches(true);
  const snap = R.t>=SEAL.shut || $('app').classList.contains('uiQuiet');
  S.forEach((s, i) => {
    s.id = R.cands[i]; const boss = !!BOSSES[s.id];   // ボスの カードは ボスの 形と 名前・金と 赤の わく
    s.cv.src = iconURL(boss ? 'foe:' + s.id : 'world:' + s.id); s.name.textContent = boss ? FOES[s.id].name : DIMS[s.id] ? DIMS[s.id].name : s.id;
    s.el.classList.toggle('boss', boss); s.el.classList.toggle('home', s.id === 'home');
    // 札の ひとこと：のこる 側と そろって 中ボスが 出る 札に「共鳴」・特別な 世界と 帰還の地に 短い 説明
    const dim = boss ? BOSSES[s.id].dim : s.id, reso = RESO[dim] && dim === sideDim(1 - R.side) && !R.resoOn, h = WORDS.hint[s.id];
    const world = DIMS[dim], mat = boss ? BOSSES[s.id].mat : world.drop.id;
    s.el.style.setProperty('--sky', '#' + world.card[0].toString(16).padStart(6, '0'));
    const rare = FOES[R.rares?.[s.id]];
    const tag = rare && WORDS.rareTag[rare.rareRank];
    s.el.querySelector('small').textContent = rare?.name || h || WORDS.name[mat] || (boss ? '' : world.drop.name);
    const hint = s.el.lastElementChild;
    hint.textContent = BOSSES[s.id]?.hint || ''; hint.hidden = !hint.textContent;
    s.tags.innerHTML = reso ? `<i class="reso">${boss ? WORDS.resoBoss : WORDS.reso}</i>` : tag ? `<i class="reso">${tag}</i>` : '';
    s.el.dataset.mate = WORDS.ui.pMatePick;   // ペア：相手が えらんだ 札の しるし（.sign.mate）
    s.y = snap ? 0 : -260 - i * 30; s.vy = 0;
    s.wait = snap ? 0 : SEAL.shut + i * .05;
    s.out = false; s.el.disabled = false;
    s.el.style.transform = 'translateY('+s.y+'px)';
  });
  ty = snap ? 0 : -200; tv = 0; secs = '';
}

// 札が 落ちて はずんでいる あいだ（帰還の 矢印を 札に かさねない）
export const signsMoving = () => S.some(s => !s.out && (Math.abs(s.vy) > 30 || Math.abs(s.y) > 3));
export function updSigns(dt,w,h) {
  if (!tm) return;
  dt = Math.min(dt, .05);
  const R = ctx.R, show = canVote(R), timed = show || R?.phase === 'escape';
  updLock(R,dt,w,h);
  if (!timed && !key && !$('signs').classList.contains('on')) return;
  const quiet = $('app').classList.contains('uiQuiet');
  if (show) { const k = R.roll + ':' + R.cands.join(); if (k !== key) { key = k; setup(R); } }
  else if (key) { watchTouches(false); key = ''; S.forEach((s, i) => { s.out = true; s.wait = i * .04; s.el.disabled = true; }); }
  $('signs').classList.toggle('on', timed || S.some(s => s.y > -250));
  // のこり 秒（上の 小さな 札）
  if (quiet) { ty=timed?0:-200; tv=0; }
  tv += (K * ((timed ? 0 : -200) - ty) - C * tv) * dt; ty += tv * dt; tm.style.transform = `translate(-50%,${ty.toFixed(1)}px)`;
  if (timed) {
    const n = Math.max(0, Math.ceil(R.warn - R.t));
    // 矢印はペンギンから安全地帯へ向かうものだけ。選択と崩壊の時計を区別する。
    const side = R.side === 0 ? '左' : '右';
    const learning = show && R.lesson?.choice;
    const text = learning ? '次の世界を選ぼう' : side + (show ? 'が崩れる' : '側崩壊まで');
    if (label !== text) {
      label = text; $('sgSide').textContent = text; $('sgVote').hidden = !show || !!learning;
      tm.classList.toggle('learning',!!learning);
    }
    const timer = learning ? '' : n ? n + '秒' : '同期中';
    const status=learning ? text : (show ? text+'、戦闘停止中・選択' : '退避、'+text)+timer;
    if (status !== secs) {
      secs = status; $('sgSec').textContent = timer;
      tm.setAttribute('aria-label',status); tm.classList.toggle('hot', n <= 3);
    }
  }
  S.forEach(s => {
    const target = s.out ? -300 : 0;
    if (quiet) { s.y=target; s.vy=0; s.wait=0; }
    if ((s.wait -= dt) > 0) return;
    s.vy += ((s.out ? K * .7 : K) * (target - s.y) - C * s.vy) * dt; s.y += s.vy * dt;
    const sq = 1 + Math.max(-.06, Math.min(.08, s.vy * .00025)), pick = show && R.pick === s.id;
    s.el.style.transform = `translateY(${s.y.toFixed(1)}px) scale(${1 / Math.sqrt(sq)},${sq.toFixed(3)})`;
    if (s.el.getAttribute('aria-pressed') !== String(!!pick)) s.el.setAttribute('aria-pressed', String(!!pick));
    s.el.classList.toggle('on', pick); s.el.classList.toggle('mate', show && !!R.mate && R.mate === s.id); s.el.classList.toggle('dim', show && !!R.pick && !pick); s.el.classList.toggle('out', s.out);
  });
}
