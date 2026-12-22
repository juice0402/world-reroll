import { returning } from './returning.js';
// 連続蘇生はペア共通。本人が進みを判定し、相手には開始・中断・定期補正を送る。
import { life, alive, raised, height } from './reviveState.js';
import { RESCUE } from './data/tune.js';
import { T } from '../engine/core.js';
import { ctx } from './state.js';
import { NET } from './data/net.js';
import { WORDS } from './data/words.js';
import { link } from './net/link.js';
import { M } from './mate.js';
import { exitSync } from './net/world.js';
import { F, sideOf, sideState, walkCell, cellOf } from './field.js';
import { ring } from './fx3d.js';
import { burst } from './bits.js';
import { sfx } from './sound.js';

const U = WORDS.ui;
let both = 0, gaveUp = false,  el = null, btn = null, armed = 0, shown = '';
export const waiting = () => !!ctx.P.wait;
export function giveUp() { if (ctx.P.wait) gaveUp = true; }
// たおれた しゅんかんに 決める（game/player.js の setDown）：相手が この 冒険に いれば 待つ
ctx.canWait = () => { const seat = ctx.pair && !ctx.practice && link.mate(); return !!seat && seat.run === link.cur(); };
const standing = i => sideState(i) === 'ok' || sideState(i) === 'warn';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < NET.reviveRange;

export function clearRevive() {
  both = armed = 0; gaveUp = false;
  const p=ctx.P;
  if (p) { p.wait=false; p.reviveT=p.helpDir=p.air=p.rise=0; p.fell=-1; }
  draw(null);
}

// 助ける人から歩いて届く床だけを探索。崩落した時に1回、同じ高さの外周寄りを優先。
function rescueSpot(P) {
  if (!M.on || M.down) return;
  const {W,H}=F;
  const side=sideOf(M.pos.x,M.pos.z);
  // 復帰までに次の床が完成し、助ける側がもう渡っている場合もある。
  const to=standing(side) ? side : 1-P.fell;
  if (!standing(to)) return;
  let [ix,iz]=cellOf(M.pos.x,M.pos.z);
  // 補間中に壁や池に重なった場合は、最寄りの歩けるマスを起点にする。
  if (side!==to || !walkCell(ix,iz)) {
    let min=Infinity;
    for(let z=0;z<H;z++) for(let x=0;x<W;x++) {
      if(!walkCell(x,z)) continue;
      const px=x+.5-W/2, pz=z+.5-H/2;
      const d=(px-M.pos.x)**2+(pz-M.pos.z)**2;
      if(d<min && sideOf(px,pz)===to) { min=d; ix=x; iz=z; }
    }
    if(min===Infinity) return;
  }
  const queue=new Int32Array(W*H), seen=new Uint8Array(W*H);
  let n=0, best=Infinity, spot;
  function add(x,z) {
    const i=z*W+x;
    if (seen[i] || !walkCell(x,z)) return;
    const px=x+.5-W/2, pz=z+.5-H/2;
    if (sideOf(px,pz)!==to) return;
    seen[i]=1; queue[n++]=i;
    const score=Math.abs(Math.abs(px)-(W/2-RESCUE.inset))*3+Math.abs(pz-P.pos.z);
    // マス中央なら半径0.4の四隅も同じ歩行可能マスに収まる。
    if (score<best) { best=score; spot=i; }
  }
  add(ix,iz);
  for(let j=0;j<n;j++){
    const x=queue[j]%W,z=Math.floor(queue[j]/W);
    add(x-1,z);add(x+1,z);add(x,z-1);add(x,z+1);
  }
  return spot==null ? null : [spot%W+.5-W/2,Math.floor(spot/W)+.5-H/2];
}
function rescue(P) {
  const p=rescueSpot(P);
  if(!p) return;
  P.pos.set(p[0],RESCUE.height,p[1]); P.why='hp'; P.air=RESCUE.flight;
  P.vy=0; P.g.rotation.z=0; P.g.visible=true; P.downT=1;
  ring(p[0],p[1],1.6,.4,RESCUE.flight,0x9fe8ff,.8);
}
function revive(P) {
  raised(); P.rise=RESCUE.rise; P.helpDir=0; P.fell=-1;
  P.down = P.wait = false; P.why = ''; P.downT = P.vy = P.reviveT = 0; P.pos.y = 0; P.g.rotation.z = 0; P.g.visible = true;
  P.hp = Math.max(1, P.max * NET.reviveHp); P.iT = NET.reviveWard; P.hurtT = 0; ctx.REP.end = null;
  ring(P.pos.x, P.pos.z, .3, 3.2, .6, 0x9fffd0, .95); burst(P.pos.x, .8, P.pos.z, 0xbfffe0, 18, 4, .13, .6); sfx('rare');
}

// 毎こま（game/main.js の tick・3択で 止まって いる 間は 呼ばれない＝蘇生も 止まる）
export function updRevive(dt) {
  const P = ctx.P;
  if (!ctx.pair || ctx.practice) { P.wait = false; return draw(null); }
  const peer=life.peer?.session===link.session ? life.peer : null;
  const live=M.on && link.s.on && link.mate()?.on && !!peer;
  const mateDown=M.on && (M.down || !!peer?.state);
  const broken=ctx.R.phase==='fall' || ctx.R.phase==='build';
  if (!P.down) {
    if (returning()) return draw(null);
    P.wait=gaveUp=false; P.reviveT=both=0; P.fell=-1;
    if (!mateDown) { if (live) alive(dt); return draw(null); }
    life.safe=0;
    const air=peer?.state>=2, sec=peer?.sec || life.sec;
    const active=live && peer.state===1 && !broken && peer.roll===ctx.R.roll;
    const t=active ? Math.max(0,Math.min(sec-.01,peer.ms/1000+peer.dir*(ctx.t-peer.at)*(peer.dir<0?NET.reviveDrain:1))) : 0;
    return draw({ x:M.pos.x,z:M.pos.z,y:peer?.state===3?height(peer.air-(ctx.t-peer.at)):0,k:t/sec,sec,text:air?U.landing:broken?U.broken:t>0?U.reviving:U.mateDown });
  }
  life.safe=0;
  // 相手が 帰還の 門に 入った：たおれて 待つ 人も いっしょに 帰還（12/22 しょーくん「帰還した 場合は、一緒に 帰還が いい」）
  if (P.wait && exitSync.mateHome()) { P.wait = false; ctx.REP.end = null; draw(null); return ctx.onReturn(); }
  both = mateDown ? both + dt : 0;
  const hope = P.wait && ctx.canWait() && !gaveUp && both < NET.downGrace;   // canWait：相手が この 冒険に いる（点検は ここを 差しかえて「たおれたら すぐ 終える」場面を 作る）
  if (!hope) { P.wait = false; return draw(null); }
  P.wait = true; if (P.why === 'fall' && !(P.fell >= 0)) P.fell = sideOf(P.pos.x, P.pos.z);
  // 足もとの 床が くずれた（たおれて いた 側が 落ちる）→ いっしょに 落ちて、のこった 側へ
  if (P.why !== 'fall' && !standing(sideOf(P.pos.x, P.pos.z))) { P.fell = sideOf(P.pos.x, P.pos.z); P.why = 'fall'; P.vy = 0; }
  if(P.why==='fall' || P.air>0) {
    if(P.why==='fall') {
      if(P.pos.y < -8 && !mateDown) rescue(P);
      if(P.pos.y < -30) { P.pos.y=-30; P.vy=0; }
    } else {
      P.air=Math.max(0,P.air-dt); P.pos.y=P.air?height(P.air):0;
      if(!P.air) {
        ring(P.pos.x,P.pos.z,.2,2,.36,0x9fe8ff,.8);
        if(!ctx.lite) burst(P.pos.x,.2,P.pos.z,0xcaf0ff,9,2,.1,.35);
      }
    }
    P.reviveT=P.helpDir=0;
    return draw({ x:P.pos.x,z:P.pos.z,y:Math.max(0,P.pos.y),k:0,text:mateDown?U.bothDown:U.landing,mine:true });
  }
  // 門が決まったら蘇生は不要。相手の入場を待って一緒に帰還する。
  if (returning()) { P.helpDir=P.reviveT=0; return draw(null); }
  // 退避終了の通知が遅れている間は、写しだけで蘇生を確定しない。
  const hold=ctx.puppet && ctx.R.phase==='escape' && ctx.R.t>=ctx.R.warn;
  const helped=!hold && live && !mateDown && near(P.pos,M.pos);
  if (broken || mateDown) P.reviveT=0;
  else if(!hold) P.reviveT=Math.max(0,P.reviveT+(helped?dt:-dt*NET.reviveDrain));
  P.helpDir=broken || mateDown || hold ? 0 : helped ? 1 : P.reviveT>0 ? -1 : 0;
  const sec=life.sec;
  if (helped && P.reviveT+1e-8>=sec) { revive(P); return draw(null); }
  draw({x:P.pos.x,z:P.pos.z,k:P.reviveT/sec,sec,mine:true,
    text:mateDown?U.bothDown:broken?U.broken:P.reviveT>0?U.reviving:U.downWait});
}

// 画面の 札：たおれた 人の 上に 進みの 輪と ひとこと（画面の 外なら ふちに よせる）
// たおれた 本人には 画面の 下に「あきらめる」（まちがえて 押さない ように 2回・3秒 たつと もどる）
function mount() {
  el = document.createElement('div'); el.id = 'revive'; el.hidden = true; el.innerHTML = '<i></i><b></b><em></em>';
  btn = document.createElement('button'); btn.id = 'giveUp'; btn.type = 'button'; btn.hidden = true; btn.textContent = U.giveUp;
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (performance.now() < armed) return giveUp();
    armed = performance.now() + 3000; btn.textContent = U.giveUp2;
  });
  for (const k of ['pointerdown', 'touchstart']) btn.addEventListener(k, e => e.stopPropagation());
  ctx.stageEl.parentNode.append(el, btn);
}
let lastX, lastY, lastAngle, lastDeg;
function draw(v) {
  if (typeof document === 'undefined' || !ctx.stageEl) return;
  if (btn && btn.hidden === !!(v && v.mine)) { btn.hidden = !(v && v.mine); armed = 0; btn.textContent = U.giveUp; }
  if (btn && armed && performance.now() >= armed) { armed = 0; btn.textContent = U.giveUp; }
  if (!v) { if (el && !el.hidden) el.hidden = true; return; }
  if (!el) { mount(); btn.hidden = !v.mine; }
  const {w,h}=ctx.cam.v, [sx, sy] = ctx.cam.project(point.set(v.x, 1.9+(v.y||0), v.z));
  const x=Math.round(Math.max(79, Math.min(w-79,sx))), y=Math.round(Math.max(116, Math.min(h-148,sy)));
  if (x!==lastX || y!==lastY) {
    el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    lastX=x; lastY=y;
  }
  const deg=Math.round(Math.max(0,Math.min(1,v.k))*360);
  if (lastDeg!==deg) { lastDeg=deg; el.style.setProperty('--k',deg+'deg'); }
  const arrow=el.children[2], off=!v.mine && (sx<0 || sx>w || sy<0 || sy>h);
  if(arrow.hidden===off) arrow.hidden=!off;
  if(off) {
    const angle=Math.round(Math.atan2(sy-y,sx-x)*180/Math.PI);
    if(lastAngle!==angle) { lastAngle=angle; arrow.style.transform='rotate('+angle+'deg)'; }
  }
  const timed=v.sec && (v.text===U.reviving || v.text===U.downWait || v.text===U.mateDown);
  const label=v.text+(timed?' '+(Math.ceil((1-v.k)*v.sec*10)/10).toFixed(1)+U.seconds:'');
  const key = label + (v.k>0 ? '+' : '') + (v.mine ? '!' : '');
  if (key !== shown) { shown = key; el.children[1].textContent = label; el.classList.toggle('help',v.k>0); el.classList.toggle('mine', !!v.mine); }
  if(el.hidden) el.hidden = false;
}
const point = new T.Vector3();
