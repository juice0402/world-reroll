// 風・接触・花びらは草むら全体で従来どおり計算し、影を落とさない草と花の描画だけを絞る。
import { createSwarm } from '../engine/swarm.js';
import { BLADE, FLOWER } from './data/models.js';

const visible=[];
let blades,flowers,n=0,nb=0,nf=0;
export function initGrassView(scene) {
  blades=createSwarm(scene,BLADE,2600,{shadow:false});
  flowers=createSwarm(scene,FLOWER,320,{shadow:false});
}
export function beginGrass() { n=nb=nf=0; }
export function clearGrassView() {
  beginGrass();
  visible.length=0;
  if(blades) blades.im.visible=flowers.im.visible=false;
}
export function queueGrass(p,y,h) {
  // 画面外でも従来の上限には数える。草の順番と花の数が変わらないようにする。
  if(p.f ? nf++>=flowers.cap : nb++>=blades.cap) return;
  p.drawY=y; p.drawH=h;
  visible[n++]=p;
}

// モデルの全頂点を含む、根元を中心とした球。傾き・回転では半径は変わらない。
const radius=parts=>Math.max(...parts.map(([w,h,d,x,y,z])=>
  Math.hypot(Math.abs(x)+w/2,Math.abs(y)+h/2,Math.abs(z)+d/2)));
const bladeR=radius(BLADE),flowerR=radius(FLOWER);
export function drawGrass(cam) {
  if(!blades) return;
  blades.begin(); flowers.begin();
  const a=cam.matrixWorldInverse.elements;
  for(let i=0;i<n;i++){
    const p=visible[i],x=p.x,y=p.drawY,z=p.z,h=p.drawH;
    const r=(p.f?flowerR:bladeR)*Math.max(1,h);
    const u=a[0]*x+a[4]*y+a[8]*z+a[12],v=a[1]*x+a[5]*y+a[9]*z+a[13];
    if(u+r<cam.left || u-r>cam.right || v+r<cam.bottom || v-r>cam.top) continue;
    (p.f?flowers:blades).put(x,y,z,0,1,h,1,p.pal,0,p.bz*.85+p.lz,-p.bx*.85-p.lx);
  }
  blades.end(); flowers.end();
}
