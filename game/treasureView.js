// 拾い物と宝箱で同じ縁を使う。先に少し大きい箱を描き、奥行きを書かずに本体を重ねる。
import { createSwarm } from '../engine/swarm.js';
import { T } from '../engine/core.js';
import { TOKEN_EDGE as E, CLARITY as C, TREASURE as L, FEST } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { sideDim,sideOf } from './field.js';
import { ctx } from './state.js';
import { tex,decals } from './fx3d.js';
import { budget } from './festivalBudget.js';

const lum=c=>(.2126*(c>>16&255)+.7152*(c>>8&255)+.0722*(c&255))/255;
const bright=Object.fromEntries(Object.entries(DIMS).map(([k,d])=>[k,+(lum(d.top[0])>E.bright)]));
export function makeEdges(parts,order) {
  const big=parts.map(b=>[b[0]+E.w*2,b[1]+E.w*2,b[2]+E.w*2,b[3],b[4],b[5],0,b[7]]);
  const edges=[];
  let count=0;
  return {
    begin() { count=0;for(const b of edges)b?.begin(); },
    at(x,z) {
      const k=Math.floor(count++/C.tokenCap)*2+(bright[sideDim(sideOf(x,z))]||0);
      if (!edges[k]) {
        edges[k]=createSwarm(ctx.scene,big,C.tokenCap,{order,shadow:false,mask:true,
          mat:{emissive:k&1?E.dark:E.c,depthWrite:false}});
        edges[k].im.renderOrder=1;
      }
      return edges[k];
    },
    end() { for(const b of edges)b?.end(); },
    hide() { for(const b of edges)if(b)b.im.visible=false; },
  };
}

// 光の柱は全箱で1描画。新しいライト・影・時計は増やさない。
function column() {
  const fade=tex(g=>{
    const v=g.createLinearGradient(0,0,0,128);
    for(const [u,a] of [[0,0],[.55,.45],[.85,1],[1,0]])v.addColorStop(u,'rgba(255,255,255,'+a+')');
    g.fillStyle=v;g.fillRect(0,0,128,128);
    g.globalCompositeOperation='destination-in';
    const h=g.createLinearGradient(0,0,128,0);
    for(const [u,a] of [[0,0],[.4,.58],[.5,1],[.6,.58],[1,0]])h.addColorStop(u,'rgba(255,255,255,'+a+')');
    g.fillStyle=h;g.fillRect(0,0,128,128);
  });
  return decals(fade,FEST.cap,true,false);
}
const point=new T.Vector3(), clue={};
let beam;
export function hideBeams() {
  if (beam) { beam.begin();beam.end(); }
}

// 戦闘の予兆と退避を優先。画面外の箱は近い1個だけ知らせる。
export function treasureLight(chests,still) {
  if (!chests.length || ctx.R.phase!=='hunt' || ctx.P.down || budget.warnings) {
    hideBeams();return;
  }
  const {w,h}=ctx.cam.v, p=ctx.P.pos, quiet=still||budget.busy;
  let nearest=Infinity;
  beam?.begin();
  for(const e of chests) {
    if (e.hp<=0 || e.fall || e.drop>0) continue;
    const rare=e.box?.tier>=3 || e.festival==='rainbow';
    const [x,y]=ctx.cam.project(point.set(e.x,.3,e.z));
    if (x<0 || x>w || y<0 || y>h) {
      const dist=(p.x-e.x)**2+(p.z-e.z)**2;
      if (dist<nearest) {
        nearest=dist;
        clue.x=Math.min(w-18,Math.max(18,x));
        clue.y=Math.min(h*.76,Math.max(106,y));
        clue.rare=rare;
      }
      continue;
    }
    if (!quiet) {
      beam??=column();
      beam.put(e.x,.38+L.height/2,e.z,0,L.width,L.height,rare?L.prism:L.light,L.opacity);
    }
  }
  beam?.end();
  return nearest<Infinity?clue:null;
}

// 画面端の案内だけのために全面を塗り直さない。箱の種類が変わったときだけ描き直す。
let mark, lastRare, lastX, lastY;
export function chestHint(q,token) {
  if (!q || (token && Math.abs(q.x-token[0])<54 && Math.abs(q.y-token[1])<50)) {
    if (mark && !mark.hidden) mark.hidden=true;
    return;
  }
  if (!mark) {
    mark=document.createElement('canvas');
    mark.width=mark.height=56;
    mark.className='chestHint';mark.setAttribute('aria-hidden','true');
    mark.style.cssText='position:absolute;left:-14px;top:-14px;width:28px;height:28px;pointer-events:none;z-index:2';
    ctx.stageEl.after(mark);
  }
  if (lastRare!==q.rare) {
    lastRare=q.rare;
    const g=mark.getContext('2d');
    g.setTransform(2,0,0,2,28,28);g.clearRect(-14,-14,28,28);
    g.fillStyle='#161327';g.fillRect(-11,-6,22,14);g.fillRect(-9,-9,18,5);
    g.fillStyle=q.rare?'#9cfff3':'#ffcf68';g.fillRect(-9,-5,18,11);g.fillRect(-7,-7,14,4);
    g.fillStyle=q.rare?'#8053b1':'#83452d';g.fillRect(-6,-5,12,3);g.fillRect(-6,0,12,5);
    g.fillStyle='#fff6d7';g.fillRect(-2,-2,4,5);g.fillRect(5,-13,2,8);g.fillRect(2,-10,8,2);
  }
  const x=Math.round(q.x),y=Math.round(q.y);
  if (x!==lastX || y!==lastY) {
    mark.style.transform='translate3d('+x+'px,'+y+'px,0)';
    lastX=x;lastY=y;
  }
  if (mark.hidden) mark.hidden=false;
}
