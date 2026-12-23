// 登場の予告・着地・消滅の音を冒険の時計に合わせる。音量と同時発音数は既存のSEバス。
import { CLARITY } from './data/battle/tune.js';
import { ctx } from './state.js';
import { audio, rareSong, stopRareSong } from './sound.js';
import { RARE as R } from './data/tune.js';
import { WORDS } from './data/words.js';
import { T } from '../engine/core.js';

const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const quiet = () => ctx.lite || reduce?.matches;
const notes = [];
const score = {
  rise:[[0,72,172,.85,.19],[.09,147,294,.62,.1],[.35,233,880,.5,.055,'sawtooth']],
  land:[[0,190,38,.84,.32],[0,1210,83,.12,.085,'sawtooth'],[.08,98,49,.7,.23,'sine'],[.21,330,64,.39,.14]],
  strike:[[0,260,55,.31,.2],[.04,117,52,.42,.13,'sine']],
  fall:[[0,135,32,.92,.24,'sine'],[.06,540,72,.32,.09,'sawtooth'],[.18,392,392,.64,.13],[.28,587,587,.64,.12],[.4,784,784,.8,.1],[.43,1175,1175,.84,.07,'sine']],
  rare:[[0,659,659,.38,.12],[.11,988,988,.48,.1],[.23,1319,1568,.56,.08,'sine']],
};
export function cue(kind,gain=1) {
  if (!audio.isOn()) return;
  score[kind].forEach(([delay,f,f2,d,v,type='triangle'],i)=>{
    notes.push({delay,key:'encounter-'+kind+i,sound:{f,f2,d,type},volume:v*gain});
  });
}
let banner, view;
// 同じ個体が通信復帰で作り直されても、発見の演出は繰り返さない。
const discovered=new Set();
const point = new T.Vector3();
export function clearShow() {
  discovered.clear(); stopRareSong();
  notes.length=0; banner=null;
  if (view) view.hidden=true;
}
export function reveal(e) {
  if (banner?.e.big?.boss && !e.big?.boss) return;
  const rank=e.d.rareRank;
  if (rank) {
    const key=(e.lv ?? ctx.R?.roll)+'/'+e.k;
    if(discovered.has(key)) return;
    discovered.add(key);
    if(!ctx.bigs?.some(b=>b.big?.boss && b.hp>0)) rareSong();
  } else {
    stopRareSong();
    cue('rise',e.big?.boss?1:.68);
  }
  const title=rank ? WORDS.rareTitle[rank] : e.big.boss ? WORDS.bossTitle : WORDS.resoTitle;
  banner={e,title,age:0,duration:e.big?.boss || rank===3 ? R.intro : R.boundary};
}
function surface() {
  const el=document.createElement('canvas');
  el.width=640; el.height=192; el.setAttribute('aria-hidden','true');
  el.className='rareBanner';
  el.style.cssText='position:absolute;pointer-events:none;top:23%;left:50%;transform:translateX(-50%);width:min(96%,320px)';
  ctx.stageEl.after(el);
  return el;
}
export function tickShow(dt) {
  for (let i=notes.length-1;i>=0;i--) {
    const n=notes[i];
    if ((n.delay-=dt)>0) continue;
    audio.tone(n.key,n.sound,n.volume,.16); notes.splice(i,1);
  }
  if (!banner) return;
  banner.age+=dt;
  const {e,title,age,duration}=banner;
  if (age>=duration || e.hp<=0 || e.fall || ctx.P.down) {
    banner=null; if (view) view.hidden=true; return;
  }
  view ||= surface(); view.hidden=false;
  const c=view.getContext('2d'), t=age/duration;
  const u=quiet()?1:1-(1-Math.min(1,t*6))**3;
  const tint=e.big?.boss?'#ff895d':e.big?'#c29fff':'#77ffdc';
  const gold='#ffda81';
  c.setTransform(2,0,0,2,320,96); c.clearRect(-160,-48,320,96);
  c.globalAlpha=Math.min(1,u,(1-t)*5);
  const diamond=(x,y,w,h,color)=>{
    c.fillStyle=color; c.beginPath(); c.moveTo(x-w,y); c.lineTo(x,y-h);
    c.lineTo(x+w,y); c.lineTo(x,y+h); c.closePath(); c.fill();
  };
  const g=c.createLinearGradient(-155,0,155,0);
  ['#19112600','#1c1228ee','#291829fa','#1c1228ee','#19112600'].forEach((col,i)=>g.addColorStop(i/4,col));
  c.fillStyle=g; c.fillRect(-155,-29,310,58);
  for (const s of [-1,1]) {
    diamond(0,s*29,153*u,1.4,gold);
    diamond(0,s*32,84*u,.7,tint);
    diamond(s*113*u,0,11,15,gold); diamond(s*113*u,0,9,13,'#201529');
    diamond(s*113*u,0,4,8,tint); diamond(s*136*u,0,12,1,gold);
    if (!quiet()) diamond(s*(244*t-122),s*29,15,2,'#fffde7');
  }
  if (e.d.rareRank && !quiet()) {
    // 描画済みの額縁の余白だけで、金の粒を左右に浮かべる。
    for(let i=0;i<10;i++){
      const p=(t+i*.37)%1, r=Math.sin(p*Math.PI);
      diamond((i%2?1:-1)*(100+(i*13)%49),38-76*p,1.6*r,3.1*r,i%3?gold:'#fff9df');
    }
  }
  c.textAlign='center'; c.fillStyle=tint; c.font='bold 11px sans-serif'; c.fillText(title,0,-11);
  c.fillStyle='#fff6db'; c.font='900 22px sans-serif'; c.fillText(e.d.name,0,16,192);
}
// 正投影なので、各箱の中心と3軸の縦成分だけで8頂点の最上端が分かる。
// 描画済みの姿勢をそのまま使い、名前のある敵だけを調べる。
const projection=new T.Matrix4();
function nameTop(e,h,fallback){
  const mesh=e.labelMesh;
  if(!mesh || !e.labelCount)return fallback-CLARITY.gap;
  const cam=ctx.stage.cam;
  mesh.updateWorldMatrix(true,false);
  projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(mesh.matrixWorld);
  const a=projection.elements, x=a[1], y=a[5], z=a[9], m=mesh.instanceMatrix.array;
  let top=-Infinity;
  for(let i=e.labelStart*16,end=i+e.labelCount*16;i<end;i+=16){
    const center=x*m[i+12]+y*m[i+13]+z*m[i+14]+a[13];
    const span=Math.abs(x*m[i]+y*m[i+1]+z*m[i+2])
      +Math.abs(x*m[i+4]+y*m[i+5]+z*m[i+6])
      +Math.abs(x*m[i+8]+y*m[i+9]+z*m[i+10]);
    top=Math.max(top,center+span*.5);
  }
  return (1-top)*h*.5-CLARITY.gap;
}

// 画面外の希少種には端の菱形で方向を示す。
export function track(e) {
  let el=e.marker;
  if (!el) {
    e.marker=el=document.createElement('div');
    el.kind=e.d.rareRank?'rare':e.big?.reso?'reso':'boss';
    el.caption=(e.d.rareRank?'✦ ':e.big?.reso?'◆ ':'♛ ')+e.d.name;
    el.setAttribute('aria-hidden','true'); ctx.stageEl.after(el);
  }
  const height=e.k==='lantern'?3.25:Math.max(1.6,e.d.r*2.6);
  const [x,y]=ctx.cam.project(point.set(e.x,e.y+height,e.z)), {w,h}=ctx.cam.v;
  const dx=x-w/2, dy=y-h/2, scale=Math.max(1,Math.abs(dx)/(w/2-20),Math.abs(dy)/(h*.35));
  const far=scale>1;
  if(el.hidden)el.hidden=false;
  if(el.far!==far){
    el.far=far; el.className='foeName '+el.kind+(far?' far':'');
    el.textContent=far?'➤':el.caption;
  }
  const px=Math.round(far?w/2+dx/scale:x);
  const py=Math.round(far?h/2+dy/scale:nameTop(e,h,y));
  const rot=far?Math.round(Math.atan2(dy,dx)*180/Math.PI):0;
  if(el.px===px && el.py===py && el.rot===rot && el.width===w && el.arrow===far) return;
  el.width=w; el.arrow=far;
  el.px=px; el.py=py; el.rot=rot;
  // 札自身の実幅で端だけを制限。端末幅の一定割合で頭から離さない。
  el.style.transform=far
    ? `translate(${px}px,${py}px) translate(-50%,-50%) rotate(${rot}deg)`
    : `translate(clamp(4px, ${px}px - 50%, ${w-4}px - 100%), calc(${py}px - 100%))`;
}
