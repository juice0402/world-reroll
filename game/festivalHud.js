// 7×7の箱絵。上から1行ずつ。画面の言語・絵文字フォントに依存しない。
import { FEST_UI as U } from './data/tune.js';
import { EVENTS } from './data/festival.js';
const masks={
  rage:[42,107,127,62,28,28,8],sandClock:[127,34,20,8,20,62,127],
  rain:[28,28,127,127,127,28,28],power:[8,28,62,127,28,28,28],
  rapid:[68,102,51,25,51,102,68],thunder:[14,28,56,126,14,28,16],
  rapidSp:[62,34,20,8,28,62,62],giant:[99,99,0,8,0,99,99],
  twins:[54,54,0,119,119,54,54],phoenix:[65,99,119,62,28,42,8],
  rush:[8,28,46,93,42,28,8],parade:[28,54,107,107,107,54,28],
  vault:[62,65,127,119,99,65,127],lucky:[54,54,8,54,54,8,16],
  harvest:[1,7,13,29,59,30,32],thief:[65,99,127,85,62,28,8],
  meteor:[3,7,14,60,116,112,32],beast:[34,85,0,28,62,127,54],
  fever:[8,20,8,54,73,54,0],pull:[99,99,0,99,99,62,28],
  shine:[8,73,42,28,42,73,8],torrent:[0,50,77,0,50,77,0],
  rainbow:[28,34,73,85,93,65,65],echo:[8,42,73,73,73,42,8],
  kings:[8,73,107,127,62,0,62],blessing:[8,28,8,107,127,62,28],
};
const glyphs={};
for(const [id,rows] of Object.entries(masks)){
  // 同色の連続区間をまとめて描画。
  const runs=glyphs[id]=[];
  rows.forEach((row,y)=>{
    for(let x=0;x<7;){
      if(!(row&(64>>x))){x++;continue;}
      const start=x++;
      while(x<7&&(row&(64>>x)))x++;
      runs.push([start*2-7,y*2+5,(x-start)*2]);
    }
  });
}
export const shades={rage:'#ff946a',sandClock:'#91eeff',rain:'#82ffad',power:'#ffda70',rapid:'#84eef9',thunder:'#d7b1ff',
  magnet:'#65fff0',core:'#ffd970',echo:'#82ffad'};
const hues=['#ffcf78','#a0ffcb','#79eaff','#efbaff'];
function tint(id){return shades[id]||hues[EVENTS[id][2]];}

// 横幅を超える場合だけ折り返す。取得順を保ち、失効時は残った列を中央に寄せる。
export function timers(c,s,ids,w,top,still){
  const max=Math.max(1,Math.floor((w-16)/U.pitch));
  const prev=s.hudSlots||{},dt=s.t-(s.hudTime??s.t);
  const added=ids.some(id=>!prev[id]);
  const k=still?1:1-Math.exp(-dt/U.slide);
  const next={};
  c.save();c.textAlign='center';c.font='800 12px sans-serif';
  for(let i=0;i<ids.length;i++){
    const id=ids[i],left=s.active[id],finite=Number.isFinite(left);
    const col=i%max,row=Math.floor(i/max),n=Math.min(max,ids.length-row*max);
    const goal=w/2+(col-(n-1)/2)*U.pitch;
    const old=prev[id];
    let x=goal;
    if(!added&&old&&old.row===row&&old.w===w)x=old.x+(goal-old.x)*k;
    next[id]={x,row,w};
    const y=top+row*U.height;
    c.save();c.translate(Math.round(x),y);
    c.globalAlpha=finite && !still ? .45+.55*Math.min(1,left/U.fade) : 1;
    c.fillStyle='#122326e8';
    c.beginPath();c.moveTo(-12,0);c.lineTo(12,0);c.lineTo(16,4);c.lineTo(16,34);
    c.lineTo(12,38);c.lineTo(-12,38);c.lineTo(-16,34);c.lineTo(-16,4);c.closePath();c.fill();
    c.fillStyle=tint(id);
    for(const [dx,dy,len] of glyphs[id])c.fillRect(dx,dy,len,2);
    c.fillStyle=shades.rain;
    c.fillText(finite?Math.ceil(left)+'秒':'1回',0,33,28);
    c.restore();
  }
  c.restore();s.hudTime=s.t;s.hudSlots=next;
  return top+Math.ceil(ids.length/max)*U.height;
}

// 通知ごとに開始時刻を持つ。非常に多い同時取得は待機中の同種だけ合算。
export function announce(s,id,text){
  const list=s.notices ||= [];
  if(list.length>=U.limit){
    const waiting=list.find(o=>o.id===id&&o.start>s.t);
    if(waiting){waiting.n++;return;}
  }
  const start=list.length?Math.max(s.t,list.at(-1).start+U.interval):s.t;
  list.push({id,text,start,n:1});
}
export function floatPickups(c,s,x,y,w,h,floor,still){
  if(!s.notices?.length)return;
  const mid=Math.max(92,Math.min(w-92,x));
  const base=Math.max(floor+U.lift+12,Math.min(h-18,y-14));
  c.save();c.textAlign='center';c.font='800 13px sans-serif';
  c.shadowBlur=3;c.shadowColor='#061519';
  for(const o of s.notices){
    const elapsed=s.t-o.start+1e-9,t=elapsed/U.life;
    if(t<0||t>=1)continue;
    const lift=still?Math.floor(elapsed/U.interval)*U.line:t*U.lift;
    const text=o.text+(o.n>1?' ×'+o.n:'');
    const r=Math.min(90,text.length*6.5+11);
    c.globalAlpha=Math.min(1,.45+t*6,(1-t)*4);
    c.fillStyle='#102525c9';c.fillRect(mid-r,base-lift-14,r*2,19);
    c.fillStyle=shades[o.id];c.fillText(text,mid,base-lift,r*2-8);
  }
  c.restore();
}
