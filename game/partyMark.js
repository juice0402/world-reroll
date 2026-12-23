// 位置便で届く残量。頭上のゲージと枠外の道しるべは同じ要素を使い回す。
import { M } from './mate.js';
import { ctx } from './state.js';
let mark;
function badge(id,body){
  const el=document.createElement('div');
  el.id=id; el.hidden=true; el.innerHTML=body;
  document.getElementById('app').appendChild(el);
  return el;
}
export function mountMarks(){
  mark=badge('partner','<i></i><b></b><em></em>');
}
export function hideMarks(){ if(mark) mark.hidden=true; }
function move(el,x,y){
  x=Math.round(x); y=Math.round(y);
  if(el.px===x && el.py===y)return;
  el.style.transform='translate('+x+'px,'+y+'px)';
  el.px=x; el.py=y;
}
export function updateMarks(w,h,scr,locked,portal){
  const p=ctx.P;
  // ダウン中は既存の蘇生表示を優先し、画面外だけ赤い案内を残す。
  const on=ctx.pair && M.on && !locked && !portal;
  if(!on){ if(!mark.hidden)mark.hidden=true; return; }
  const [x,y]=scr(M.pos.x,1.85,M.pos.z);
  const top=ctx.bigs?.length?95:61, bottom=h-72;
  const edge=x<30||x>w-30||y<top||y>bottom;
  const hide=M.down && !edge;
  if(mark.hidden!==hide)mark.hidden=hide;
  if(hide)return;
  if(mark.edge!==edge || mark.down!==M.down){
    mark.edge=edge; mark.down=M.down;
    mark.className=(edge?'outside ':'')+(M.down?'rescue':'');
    mark.setAttribute('aria-label',M.down?'味方がダウン':'味方の体力');
  }
  if(mark.hp!==M.health){
    mark.hp=M.health;
    mark.style.setProperty('--life',String(M.health));
  }
  if(!edge){ move(mark,x,y); return; }
  const [cx,cy]=scr(p.pos.x,.75,p.pos.z), dx=x-cx, dy=y-cy;
  const k=Math.max(0,Math.min(1,dx?(dx>0?w-30-cx:30-cx)/dx:1,dy?(dy>0?bottom-cy:top-cy)/dy:1));
  move(mark,cx+dx*k,cy+dy*k);
  const angle=Math.round(Math.atan2(dy,dx)*180/Math.PI);
  if(angle!==mark.angle){mark.angle=angle; mark.lastChild.style.transform='rotate('+angle+'deg)';}
}
