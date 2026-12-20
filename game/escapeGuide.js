// 崩れる側は赤。方向を示す金の矢印は、解錠後に自分が危険なときだけ出す。
import { ESCAPE } from './data/tune.js';
import { WORDS } from './data/words.js';
import { previewSide, sideOf } from './field.js';
import { warnLeft } from './roll.js';
import { ctx } from './state.js';

const $ = id => document.getElementById(id);
let showing = false, roll = -1, side = -1, wasDanger = false, arrived = false, light = 0;
let width, height, edge, half, tagHeight;

export function clearEscape() {
  if (!showing) return;
  showing = wasDanger = arrived = false; roll = side = -1; light = 0;
  $('danger').hidden = $('flee').hidden = $('safeGlow').hidden = true;
  previewSide(-1);
}

// 札が引き上がる間も、北端のキャラ・HPと3択の間に挟まない。
function point(R, w, h, x, y, foot, quiet) {
  const tag = $('flee'), right = R.side === 0;
  if (tag.hidden || width !== w || height !== h || tag.className !== (right ? 'r' : 'l')) {
    tag.hidden = false;
    tag.className = right ? 'r' : 'l';
    tag.firstChild.textContent = (right ? '右へ' : '左へ') + WORDS.ui.flee;
    const cards = $('signs');
    width = w; height = h; edge = cards.offsetTop + cards.offsetHeight;
    half = tag.offsetWidth/2; tagHeight = tag.offsetHeight;
  }
  const below = y-12-tagHeight < edge+6;
  const tx = Math.max(half+6, Math.min(w-half-6, x+(right ? 1 : -1)*half*.3));
  const ty = Math.min(h-tagHeight-6, below ? Math.max(edge,foot)+8 : y-12-tagHeight);
  tag.style.transform = 'translate('+Math.round(tx)+'px,'+Math.round(ty)+'px) translateX(-50%)';
  // UI も退避の時計で動かす。左向きは矢印の列ごと鏡写し。
  const arrows = tag.lastChild.children;
  for (let i=0; i<arrows.length; i++) {
    const phase = R.t/ESCAPE.arrowSec-i*.17;
    const wave = quiet ? 1 : .5+.5*Math.cos(phase*2*Math.PI);
    arrows[i].style.opacity = (.61+.39*wave).toFixed(2);
    arrows[i].style.transform = 'translateX('+(quiet ? 0 : 3*wave).toFixed(1)+'px)';
  }
}

export function updEscape(dt,w,h,hx,hy,scr) {
  const {R,P} = ctx, voting = R.phase==='warn', escaping = R.phase==='escape';
  if (P.down || !(voting || escaping)) { clearEscape(); return false; }
  const fresh = !showing || roll!==R.roll || side!==R.side;
  if (fresh) {
    showing = true; roll = R.roll; side = R.side; arrived = wasDanger = false; light = 0;
    const band = $('danger');
    band.hidden = false; band.className = side ? 'r' : 'l';
  }
  if (voting) previewSide(side);
  const danger = escaping && sideOf(P.pos.x,P.pos.z)===side;
  const quiet = $('app').classList.contains('uiQuiet');
  const glow = $('safeGlow');
  // 画面外で崩れるときも端の細い赤みで示す。実際の境目は地表の色に任せる。
  if (fresh || escaping) $('danger').style.opacity = (voting ? .42 : .58+.36*(1-warnLeft())).toFixed(2);
  if (danger) {
    light = 0;
    point(R,w,h,hx,hy,scr(P.pos.x,0,P.pos.z)[1],quiet);
  } else {
    if (!$('flee').hidden) $('flee').hidden = true;
    if (escaping && wasDanger && !arrived) {
      arrived = true; light = quiet ? 0 : ESCAPE.glowSec;
    }
  }
  wasDanger = danger;
  if (quiet || voting) light = 0;
  if (glow.hidden !== (light<=0)) glow.hidden = light<=0;
  if (light>0) {
    const k = 1-light/ESCAPE.glowSec, [x,y] = scr(P.pos.x,0,P.pos.z);
    glow.style.transform = 'translate('+Math.round(x)+'px,'+Math.round(y)+'px) scale('+(1.22-.47*(1-k)**3).toFixed(3)+')';
    glow.style.opacity = (1-k*k).toFixed(2);
    light = Math.max(0,light-dt);
  }
  return danger;
}
