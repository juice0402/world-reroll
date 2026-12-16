import { budget } from './festivalBudget.js';
import { CLARITY as C } from './data/tune.js';
import { drawModels,hideModels } from './festivalModels.js';
// カットイン・拾い物・飛跡を一枚にまとめ、ゲームの時計だけで描く。
import { T } from '../engine/core.js';
import { ctx } from './state.js';
import { FEST as F } from './data/tune.js';
import { EVENTS,TOKENS } from './data/festival.js';

const point=new T.Vector3(), motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const ink='#161327',ivory='#fff6d7',gold='#ffcf68';
const palette=['#ffbd55','#ff8070','#64ffe4','#ed99ff'];
const colors=['#5cbaff','#60ffc1','#ce8bff','#ffbf49'];
const names=['TREASURE','POWER UP','REROLL','MIRACLE'];
let layer,c,w,h,bar,still;
const pos=(x,y,z)=>ctx.cam.project(point.set(x,y,z));
export function hideFestival() { hideModels();if(layer) layer.hidden=true; }
function surface() {
  if (!layer) {
    layer=document.createElement('canvas');
    layer.className='festival';layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
    ctx.stageEl.after(layer);c=layer.getContext('2d');
  }
  layer.hidden=false;
  const v=ctx.cam.v;
  if (w!==v.w||h!==v.h) {
    w=v.w;h=v.h;
    const ratio=Math.min(1.5,devicePixelRatio,Math.sqrt(1400000/(w*h)));
    layer.width=Math.ceil(w*ratio);layer.height=Math.ceil(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    bar=document.querySelector('#gauge .bar').getBoundingClientRect();
  }
  c.clearRect(0,0,w,h);
}
function poly(col,...xy) {
  c.fillStyle=col;c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2) c.lineTo(xy[i],xy[i+1]);
  c.closePath();c.fill();
}
function gem(x,y,r,col) {
  poly(col,x-r,y,x,y-r*1.28,x+r,y,x,y+r*1.28);
}
function label(text,x,y,size,col,max=300) {
  c.fillStyle=col;c.font='900 '+size+'px sans-serif';c.textAlign='center';
  c.fillText(text,x,y,max);
}
function star(x,y,r,col) {
  poly(col,x-r,y,x-r*.16,y-r*.16,x,y-r*1.28,x+r*.16,y-r*.16,x+r,y,x+r*.16,y+r*.16,x,y+r*1.28,x-r*.16,y+r*.16);
}
function crest(type,col) {
  gem(0,0,31,gold);gem(0,0,29,ink);gem(0,0,25,col);gem(0,0,23,'#302039');
  if (!type) {
    poly(gold,-14,-3,-9,-10,-5,-3,0,-14,5,-3,10,-10,14,-3,10,6,-10,6);
    c.fillStyle=ivory;c.fillRect(-9,8,18,3);gem(0,0,3,ink);
  } else if (type===1) poly(col,-3,-15,10,-15,2,-3,11,-3,-8,17,-3,2,-10,2);
  else if (type===2) {gem(0,0,13,col);gem(0,0,9,ink);star(0,0,6,ivory);}
  else {star(0,0,16,col);star(0,0,9,ivory);}
}
function intro(s) {
  const id=s.cut[0],[title,sub,k]=EVENTS[id],col=palette[k];
  const t=s.age/F.cut, open=Math.min(1,t*7,(1-t)*6);
  c.save();c.globalAlpha=Math.max(0,open);
  c.translate(w/2,Math.max(116,h*.21));
  const scale=Math.min(1.32,w/390,h/640);
  c.scale(scale,scale);
  if(!still) {
    c.translate((t<.5?-1:1)*380*(1-open)**3,0);
    c.rotate(-.041);
    for(let i=0;i<21;i++) {
      const x=(i*137+t*410)%460-230,y=(i%2?1:-1)*(28+i*1.7);
      poly(i%3?col:ivory,x,y,x+20+i,y-2,x+42+i,y-2);
    }
  }
  poly(col,-210,-28,172,-46,143,29,-175,47);
  poly('#131222f5',-214,-34,212,-38,158,34,-202,39);
  poly('#403149',-198,-32,173,-36,145,-29,-206,-26);
  poly(col,-213,37,195,28,154,35,-148,40);
  poly(gold,-92,-46,63,-46,55,-32,-100,-32);
  label('✦  '+names[k]+'   /   EVENT',-19,-35,10,ink,137);
  c.save();c.translate(-121,0);if(!still)c.rotate((open-1)*2);crest(k,col);c.restore();
  c.shadowColor='#090719';c.shadowBlur=4;
  label(title,28,1,26,ivory,221);label(sub,28,22,13,col,228);c.shadowBlur=0;
  if (!still) {
    star(t*374-184,-33,10,ivory);star(168-t*332,35,8,gold);
    for(let j=0;j<18;j++) {
      const x=(j*79+120*t)%380-190,y=(j%2?1:-1)*(41+((j*17+32*t)%38));
      star(x,y,1+3*Math.abs(Math.sin(j+7*t)),j%2?col:ivory);
    }
  }
  c.restore();
}
// 近い一つに小さな札。画面外は最寄りの方向だけ。
function hint(list) {
  let near,dist=Infinity;
  const p=ctx.P.pos;
  for (const o of list) if (o.id) {
    const d=Math.hypot(o.x-p.x,o.z-p.z);
    if(d<dist) { near=o;dist=d; }
  }
  if (!near) return;
  const [x,y]=pos(near.x,1.1,near.z),name=TOKENS[near.id][0];
  const u=Math.min(w-36,Math.max(36,x)),v=Math.min(h*.77,Math.max(104,y));
  if(u!==x||v!==y) {
    c.save();c.translate(u,v);c.rotate(Math.atan2(y-v,x-u));
    poly(ink,13,0,-5,-9,-5,9);poly(gold,10,0,-3,-6,-3,6);c.restore();
  } else if(dist>C.labelRange || budget.busy && near.id!=='magnet') return;
  c.save();c.translate(u,v>h*.48 ? v+24 : v-27);
  poly('#251c24d9',-30,-9,30,-9,26,9,-26,9);
  label(name,0,4,11,ivory,50);c.restore();
}
function flying(s) {
  const p=ctx.P.pos,[x,y]=pos(p.x,.85,p.z);
  const end=bar.left+bar.width*ctx.R.gauge,top=bar.top+1;
  budget.trails=0;
  const stride=Math.max(1,Math.ceil(s.flights.length/C.trails[+budget.busy]));
  if(!still) for(let i=0;i<s.flights.length;i+=stride) {
    const o=s.flights[i];budget.trails++;
    const u=o.t/F.fly,v=Math.max(0,u-.22);
    const X=t=>x+(end-x)*t+o.bend*4*t*(1-t),Y=t=>y+(top-y)*t*t;
    const col=colors[o.rank];
    poly(col+'b0',X(v),Y(v),X(u)-2,Y(u),X(u)+2,Y(u));
    star(X(u),Y(u),7,col);gem(X(u),Y(u),3,'white');
  }
  if (s.flash>0) {
    c.save();c.globalAlpha=Math.min(1,s.flash*5);
    if(!still) star(end,top,16*s.flash+4,ivory);
    c.shadowBlur=4;c.shadowColor=ink;
    label('−'+Number(s.saved.toFixed(2))+' 秒',Math.max(139,Math.min(w-110,end)),top-10,14,ivory);
    c.restore();
  }
}
export function drawFestival() {
  budget.orbs=budget.trails=0;
  const s=ctx.fest;
  if (!s) return;
  const keys=Object.keys(s.active);
  if (!keys.length && !s.ground.length && !s.flights.length && !s.flash && !s.noticeT) {hideFestival();return;}
  still=ctx.lite||motion?.matches;
  drawModels(s.ground,still);
  if (!keys.length && !s.flights.length && !s.flash && !s.noticeT && !s.ground.some(o=>o.id)) {
    if(layer) layer.hidden=true;
    return;
  }
  surface();
  hint(s.ground);
  flying(s);
  if (s.cut.length) intro(s);
  if (s.noticeT>0) {
    c.fillStyle='#1c162be6';c.fillRect(w/2-107,h*.64-17,214,24);
    label(s.notice,w/2,h*.64,13,ivory,204);
  }
  if (!s.cut.length && keys.length) {
    const top=bar.bottom+(document.getElementById('bossBar').hidden?12:46);
    const k=keys[Math.floor(ctx.t/2)%keys.length],left=s.active[k];
    c.save();c.translate(w/2,top);
    poly('#191326e6',-94,0,94,0,85,22,-85,22);
    const col=palette[EVENTS[k][2]];
    poly(col,-84,21,-84+168*(Number.isFinite(left)?Math.min(1,left/F.seconds):1),21,-84,23);
    gem(-78,11,3,col);gem(78,11,3,col);
    label(EVENTS[k][0]+(Number.isFinite(left)?'  '+Math.ceil(left)+'s':'')+(keys.length>1?'  ＋'+(keys.length-1):''),0,16,12,col,144);c.restore();
  }
}
