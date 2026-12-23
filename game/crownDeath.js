// 撃破後の表示だけを置き換える。報酬・撃破判定・乱数・敵の座標を変更しない。
import { uploadInstances } from './instanceUpload.js';
import { T,BOX } from '../engine/core.js';
import { ctx } from './state.js';
import { budget } from './festivalBudget.js';
import { CROWN as K } from './data/tune.js';
import { audio } from './sound.js';

const m=new T.Object3D(),color=new T.Color(),limit=480;
const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const quiet=()=>ctx.lite||reduce?.matches||budget.busy;
const rainbow=[0xffc652,0xff91ba,0xaa87ff,0x71edff,0x8affb2];
let layer;
export function beginFinales(){
  if(layer){layer.count=0;layer.visible=false;}
}
export function endFinales(){
  if(!layer?.count)return;
  layer.visible=true;
  uploadInstances(layer);
}
// warm.js：出撃の ときに 先に 作る（箱ごとの 色も 持たせて、はじめての 撃破で シェーダーを 作らない）
export function warmFinales(){
  if(layer)return;
  layer=new T.InstancedMesh(BOX,new T.MeshBasicMaterial(),limit);
  layer.count=0;layer.frustumCulled=false;layer.setColorAt(0,color.setHex(0xffffff));ctx.scene.add(layer);
}
function box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
  warmFinales();
  if(layer.count>=limit)return;
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);m.updateMatrix();
  layer.setColorAt(layer.count,color.setHex(c));layer.setMatrixAt(layer.count++,m.matrix);
}
export function finishKind(e,meta,kx,kz){
  if(e.d.loot)return e.box?.tier>=3||e.festival==='rainbow'||ctx.fest?.active?.rainbow?'rainbow':'chest';
  if(e.d.boss||e.big||e.k==='straw')return;
  if(e.frz>0||meta?.elem==='ice')return 'ice';
  if(meta?.elem==='bolt')return 'bolt';
  if(e.brn>0||meta?.elem==='fire')return 'coal';
  if(meta?.accent||Math.hypot(kx,kz)>=K.launch)return 'launch';
}
export function finishStart(e,meta,kx,kz){
  e.finish=finishKind(e,meta,kx,kz);
  if(e.d.loot){
    e.kx=e.kz=0;
    const rare=e.finish==='rainbow';
    audio.tone('unlockChest',{f:rare?784:523,f2:rare?1568:880,d:.26,type:'sine'},.12,.12);
  }else if(e.finish==='launch')e.launchDir=Math.atan2(kx,kz);
}
// 箱の後ろの辺を軸に蓋を回す。金具の隙間 → 光 → 宝石の放物線。
function chest(e,u){
  const rare=e.finish==='rainbow',a=e.pal?.a??0x854525,g=e.pal?.g??0xffc552;
  const x=e.x,y=e.y,z=e.z,open=1-(1-Math.min(1,Math.max(0,(u-.14)/.48)))**3;
  const k=Math.min(1,(1-u)*5),angle=open*1.84;
  box(x,y+.15*k,z,.55*k,.3*k,.39*k,a);
  box(x,y+.3*k,z,.58*k,.035*k,.41*k,g);
  for(const q of [-1,1])box(x+q*.2*k,y+.15*k,z,.035*k,.3*k,.41*k,g);
  box(x,y+(.30+.2*Math.sin(angle)+.06*Math.cos(angle))*k,z+(-.2+.2*Math.cos(angle)-.06*Math.sin(angle))*k,
    .58*k,.12*k,.4*k,e.pal?.b??0xc17935,-angle);
  box(x,y+.26*k,z+.218*k,.09*k,.09*k,.03*k,g);
  box(x,y+.32*k,z,.51*k,(.015+Math.sin(Math.PI*u)*.12)*k,.43*k,0xfff9cf);
  const v=Math.max(0,(u-.21)/.79);
  if(!v)return;
  const count=quiet()?3:rare?12:6;
  for(let i=0;i<count;i++){
    const t=i*2.4,r=v*(.54+i%3*.16),h=.33+4*v*(1-v)*(.65+i%4*.19);
    const size=(1-v*v)*(i%2?.1:.135);
    box(x+Math.sin(t)*r,y+h,z+Math.cos(t)*r,size,size*1.3,size,rare?rainbow[i%5]:i%2?g:0xfff4a0,t+v*4,t,.75);
  }
}
// true を返す の間だけ通常の敵模型を非表示。
export function finale(e){
  const u=e.dead,x=e.x,y=e.y,z=e.z;
  if(!e.finish||u<0||layer?.count>limit-24)return false;
  if(e.d.loot){chest(e,u);return true;}
  if(e.finish==='launch')return false;
  const r=Math.max(.32,e.d.r),n=quiet()?5:12;
  if(e.finish==='bolt'){
    if(u>.32||reduce?.matches)return false;
    // 一瞬の稲妻に浮かぶ頭・背骨・肋骨。
    const c=0xfff6b8;
    box(x,y+r*1.53,z,r*.84,r*.7,r*.6,c);
    box(x,y+r*.72,z,.065,r,.065,c);
    for(const q of [-1,1])box(x+q*r*.17,y+r*1.59,z+r*.33,.07,.07,.05,0x574371);
    for(let i=0;i<3;i++)box(x,y+r*(1.05-i*.24),z,r*(1.06-i*.16),.06,.09,c);
    return true;
  }
  const ice=e.finish==='ice';
  if(u<(ice?.12:.22))return false;
  for(let i=0;i<n;i++){
    const t=i*2.4+e.seed,v=ice?u:Math.min(1,u*1.4),d=r*v*(ice?3:1.25);
    const size=r*(1-u)*(.32+.13*(i%3));
    const h=ice?r*(1-v)*(1+v*4):r*(1-v)*(1+i%3*.5);
    const col=ice?(i%2?0x85ddff:0xe6fbff):(i%4?0x433137:0xffa742);
    box(x+d*Math.sin(t),y+.06+h,z+d*Math.cos(t),size,size*(ice?1.8:1),size,col,t,u*5,t+u);
  }
  return true;
}
export function launchPose(e,m){
  if(e.finish!=='launch'||quiet())return 0;
  const u=e.dead;
  m.y+=K.lift*4*u*(1-u);m.rz+=Math.sin(e.launchDir)*u*Math.PI;
  m.rx+=Math.cos(e.launchDir)*u*Math.PI;
  m.oz=0;return K.flight*u;
}
