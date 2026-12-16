import { forgeGesture } from './gesture.js';
// 朝の鍛冶屋。透明板を使わず、外光と炉の色を離して配置する。
import {T,BOX,batch,makeRnd} from '../engine/core.js';
import {buildKeeper,animKeeper} from './keepers.js';
import {mix} from './noise.js';
export const CLOCK={t:0};   // 工房の 時計（atelier.js が 金づちの 打点に 解放を 合わせる・1.2秒 ごとに 当たる）
export function forge(){
 const g=new T.Group(),pg=buildKeeper('smith'),rng=makeRnd(304),blocks=[],lit=[];
 const put=(x,y,z,w,h,d,c)=>blocks.push([w,h,d,x,y,z,c]);
 const glow=(x,y,z,w,h,d,c)=>lit.push([w,h,d,x,y,z,c]);
 const wood=0x82472b, oak=0xb5713d,iron=0x414453,gold=0xe7ad59;
 const pick=a=>a[Math.floor(rng()*a.length)];
 // 細い目地の奥は下地でふさぐ。接地影は床タイルの色に焼く。
 put(0,-.16,0,5.4,.18,3.36,0x413138);
 for(let i=0;i<18;i++)for(let j=0;j<11;j++){
  const x=(i-8.5)*.3,z=(j-5)*.3;
  let c=pick([0x99796b,0x937669,0xa58772,0x93736b]);
  for(const [cx,cz,r] of [[.14,-.06,.65],[-.87,.93,.5],[1.9,.64,.5],[-1.58,-.59,.83]]){
   c=mix(c,0x251d29,.76*Math.exp(-((x-cx)**2+(z-cz)**2)/(r*r)));
  }
  put(x,-.05,z,.293,.1,.293,c);
 }
 put(0,1.51,-1.65,5.4,3.02,.15,0x372735);
 for(let j=0;j<14;j++)for(let i=0;i<12;i++){
  let x=(i-5.5)*.45,y=.11+j*.22;
  put(x,y,-1.524,.439,.211,.09,pick([0x665257,0x705756,0x5f4d52,0x765c52]));
 }
 for(const x of [-2.5,-.55,.81,2.5]){
  put(x,1.45,-1.34,.18,2.9,.24,wood);
  for(const y of [.22,2.42]){put(x,y,-1.34,.21,.14,.26,iron);put(x,y,-1.195,.055,.055,.03,gold)}
 }
 put(0,2.68,-1.11,5.34,.23,.21,oak);
 // 窓の青空、稜線、木枠
 glow(1.64,1.86,-1.33,1.28,1.31,.06,0x9fdcff);
 for(let i=0;i<10;i++){
  const h=.22+.25*Math.sin(i*.77)**2;
  glow(1.065+i*.127,1.21+h/2,-1.271,.126,h,.04,0x769bb8);
 }
 for(const x of [.98,1.64,2.3])put(x,1.86,-1.19,.073,1.38,.09,oak);
 for(const y of [1.2,1.96,2.51])put(1.64,y,-1.11,1.42,.08,.16,wood);
 // 煙突と積み石
 for(let j=0;j<6;j++)for(let i=0;i<3;i++)put(-1.6+(i-1)*.31,1.45+j*.2,-.96,.304,.19,.59,pick([0x765650,0x8d6554,0x925c44]));
 put(-1.6,.58,-1.13,1.53,1.16,.34,0x321f28);
 for(const side of [-1,1])for(let i=0;i<5;i++)put(-1.6+.635*side,.108+i*.215,-.67,.325,.208,.74,pick([0xa88069,0x87675d,0xab7960]));
 for(let i=-2;i<=2;i++)put(-1.6+i*.319,1.18,-.67,.312,.2,.75,0xb0876c);
 put(-1.6,1.335,-.67,1.73,.099,.88,0x6b4740);
 put(-1.6,.095,-.57,.94,.19,.72,iron);
 const flames=[];
 for(let i=0;i<9;i++){
  const x=-1.6+(i-4)*.102;
  for(let j=0;j<3;j++){
   const m=new T.Mesh(BOX,new T.MeshBasicMaterial({color:[0xff5e18,0xffac23,0xffef9b][j]}));
   m.position.set(x,.35,-.69+j*.145);m.scale.set(.101,1,.12);g.add(m);flames.push({i,j,m});
  }
 }
 const fire=new T.PointLight(0xff943b,3.8,3.55,1.45);fire.position.set(-1.46,.71,-.06);g.add(fire);
 // 吊り看板
 put(.12,1.97,-1.28,.83,1.15,.055,0xa33832);
 put(.12,2.54,-1.2,.96,.064,.063,gold);
 put(.12,2.1,-1.23,.064,.4,.027,0xffdf95);put(.12,2.35,-1.23,.38,.095,.027,0xffdf95);
 // 工具掛け、革巻きの柄、鋼の工具、真鍮の留め具
 for(const x of [1.18,2.21])put(x,.71,-.83,.082,1.42,.14,wood);
 for(const y of [.29,1.02])put(1.7,y,-.69,1.32,.12,.13,oak);
 for(let i=0;i<3;i++){
  const x=1.33+.37*i;
  put(x,.75,-.54,.067,.93,.07,wood);
  put(x,1.24,-.54,.26,.155,.17,i===1?0x8a98aa:iron);
  put(x,.43,-.54,.09,.25,.096,0xa6633d);
  put(x,.56,-.54,.104,.05,.11,gold);
 }
 // 水桶と鉄のたが
 for(let j=0;j<7;j++)put(1.85,.05+.1*j,.62,.66,.097,.64,j===1||j===5?iron:oak);
 put(1.85,.71,.62,.55,.03,.54,0x6094a0);
 for(let i=0;i<3;i++)put(1.11+i*.065,.085+i*.16,.93,.51,.15,.31,[0x77402a,0xa95630,0xb76a3c][i]);
 // 店主と金床
 pg.g.position.set(.14,0,-.06);pg.g.scale.setScalar(1.5);pg.g.rotation.y=-.2;g.add(pg.g);
 const x=-.87,z=.94;
 put(x,.09,z,.63,.18,.46,0x434050);put(x,.26,z,.34,.16,.33,iron);
 put(x,.405,z,.68,.13,.4,0x535461);put(x,.505,z,.88,.07,.43,0x9299a1);
 put(x-.53,.48,z,.18,.094,.24,iron);
 glow(x,.562,z,.48,.044,.112,0xffae49);
 for(const b of blocks){
  const d=Math.hypot(b[3]+1.5,b[4]-.65,b[5]+.39);
  b[6]=mix(b[6],0xff9a45,.37*Math.max(0,1-d/1.86));
 }
 const solid=batch(blocks,g);solid.castShadow=false;
 const bright=batch(lit,g);bright.material=new T.MeshBasicMaterial({color:0xffffff});bright.castShadow=bright.receiveShadow=false;
 const sparks=Array.from({length:9},()=>{const m=new T.Mesh(BOX,new T.MeshBasicMaterial({color:pick([0xffba46,0xffed9a])}));m.visible=false;g.add(m);return m});
 let age=1,prev=-1;
 function update(dt,t){
  const s=t%1.2;CLOCK.t=t;
  animKeeper(pg,t,dt); forgeGesture(pg,t);
  const f=Math.max(0,Math.min(1,(s-.13)/.72, (1.2-s)/.35));
  // 呼吸と身振りでずれる打点を、ひれの角度で補正。道具は握りから離さない。
  const lift=f*f*(3-2*f);
  let contact=1.47;
  if(lift<.4 && !pg.hop){
   let lo=1.21,hi=1.72;
   for(let j=0;j<9;j++){
    pg.fr.rotation.x=-(lo+hi)/2;
    const head=pg.wg.children[1];head.updateWorldMatrix(true,false);
    const e=head.matrixWorld.elements;
    const bottom=e[13]-(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))*.5;
    if(bottom<.584)lo=-pg.fr.rotation.x;else hi=-pg.fr.rotation.x;
   }
   contact+=((lo+hi)/2-contact)*(1-lift/.4);
  }
  pg.fr.rotation.x=-contact-(2.48-contact)*lift;
  fire.intensity=3.45+.18*Math.sin(6*t)+.16*Math.sin(10*t);
  for(const {i,j,m} of flames){
   const h=(.35+.27*Math.sin(i*.3927)+.1*Math.sin(i*4+6*t)+.06*Math.sin(t*9+i))*(1-.29*j);
   m.scale.y=h;m.position.y=.193+h/2;
  }
  age+=dt;if(s<prev&&pg.hop<=0)age=0;prev=s;
  sparks.forEach((m,i)=>{
   m.visible=age<.29;if(!m.visible)return;
   const u=age/.29;m.scale.setScalar(.037*(1-u));
   m.position.set(x+Math.cos(i*2.4)*.45*u,.59+(.45+.07*(i%4))*u-.48*u*u,z+.08+Math.sin(i*2.4)*.3*u);
  });
 }
 return {g,pg,fx:{},update};
}
