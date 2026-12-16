// ホームの 朝の 島の 飾り（指南書 45）：石門・つた・花・木・光の 粒。ゲームの 状態や 当たりは 持たない
// 動かない 物は まとめて 1つ（batch）・光の 粒だけ 毎フレーム 動かす。島が 上下しても ちらつかないよう 面を 重ねない
import {T,batch,makeRnd} from '../engine/core.js';
// 同じ 面に 重なる 箱を はなす（ちらつきの もと）：色の ちがう 2つの 箱の、同じ 向きの 面が 同じ 平面で 重なって いたら、小さい ほうを ほんの 少し ちぢめる
// 乱数で 置く 物は たまたま 面が そろう ことが ある ので、並びを 作った あとに 1回 通す（tools/zfight.mjs と 同じ 見方・下の 面は 見ない）
export function settle(L){
 const E=2e-4,S=.004,lo=(b,k)=>b[3+k]-b[k]/2,hi=(b,k)=>b[3+k]+b[k]/2;
 const over=(a,b,k)=>Math.min(hi(a,k),hi(b,k))-Math.max(lo(a,k),lo(b,k))>1e-4;
 for(let pass=0;pass<6;pass++){
  let moved=0;
  for(let k=0;k<3;k++)for(const f of k===1?[hi]:[hi,lo]){
   const u=(k+1)%3,v=(k+2)%3,M=new Map();   // 面の 高さごとに 分けて、同じ 高さの 箱だけ くらべる
   for(const b of L){
    if(b[7])continue;
    const q=Math.round(f(b,k)/E);
    for(let d=-1;d<=1;d++)for(const a of M.get(q+d)||[]){
     if(a[6]===b[6]||Math.abs(f(a,k)-f(b,k))>=E||!over(a,b,u)||!over(a,b,v))continue;
     const m=a[0]*a[1]*a[2]<b[0]*b[1]*b[2]?a:b;
     for(let n=0;n<3;n++)m[n]=Math.max(m[n]*.5,m[n]-S);
     moved++;
    }
    const g=M.get(q);if(g)g.push(b);else M.set(q,[b]);
   }
  }
  if(!moved)break;
 }
 return L;
}
// 箱の 並びだけ（tools/zfight.mjs が 同じ 面の 重なりを 見る）
export function gardenBlocks(){
 const rnd=makeRnd(227),blocks=[],pick=a=>a[Math.floor(rnd()*a.length)];
 const box=(x,y,z,w,h,d,c)=>blocks.push([w,h,d,x,y,z,c]);
 const foliage=[0x648e2f,0x96b52d,0xc8d845,0xacc533,0x698537];
 const stone=[0xd8c6a0,0xa89c88,0xe7d4af,0xc9b99f];
 // 左うしろの こわれた 石門
 // 石と 苔は 列ごとに 1つずつ（要石も）。苔は 上の 面と 前の 面を 分けて 重ねない
 const tops=[.84,1.01,1.12,1.19,1.23,1.19,1.12,1.01,.84];
 const lengths=[.14,.20,0,.085,.12,.07,0,.15,.095];
 for(let i=0;i<9;i++){
  const x=-1.12+(i-4)*.123,top=tops[i],bottom=(i===0||i===8) ? .64 : tops[i>4?i+1:i-1]-.115;
  box(x,(top+bottom)/2,-1.09,.122,top-bottom,.281,pick(stone));
  if(lengths[i]){
   const h=lengths[i];
   box(x,top+.018,-1.09,.116,.036,.278,pick(foliage));
   box(x,top-h/2, -.9325,.096,h,.034,pick(foliage));
  }
 }
 for(const x of [-1.612,-.628]){
  for(let i=0;i<4;i++)box(x,.0675+.135*i,-1.09,.19+rnd()*.03,.133,.29,pick(stone));
  box(x,.59,-1.09,.26,.096,.34,0xe6d3ac);
  box(x,-.225,-1.15,.39,.45,.5,0x8e9b47);
 }
 // 木と 草の 並びを 試作の まま 残すため、乱数を 313回 空送り（新しい 飾りは 部位ごとに 別の 種に する）
 for(let i=0;i<313;i++)rnd();
 // 木の 幹と 葉（上の 葉は 日の 当たる 明るい 色）
 for(let j=0;j<18;j++)box(-1.67+.05*Math.sin(j*.4),j*.105,-1.26,.23,.115,.23,0x795134);
 for(let j=0;j<8;j++)box(-1.66+j*.07,1.1+j*.075,-1.26,.14,.16,.16,0x765137);
 for(let i=0;i<580;i++){
  let x=rnd()*2-1,y=rnd()*2-1,z=rnd()*2-1;if(x*x+y*y+z*z>1)continue;
  const s=.09+rnd()*.16;
  box(-1.57+x*.94,1.81+y*.50,-1.28+z*.52,s,s*.92,s,y>.35?pick([0xbacf37,0xe0df52,0xa6c138]):pick(foliage));
 }
 for(let i=0;i<1150;i++){
  const a=rnd()*6.283,r=.52+1.04*Math.sqrt(rnd()),x=r*Math.cos(a),z=r*Math.sin(a);
  if(z>.1&&Math.abs(x)<.51)continue;
  let h=.014+rnd()**3*.08;
  box(x,h*.5+.013,z,.017+rnd()*.032,h,.028,pick(foliage));
  if(i%14===0)box(x,h+.024,z,.041,.034,.039,pick([0xfff7df,0xffcf23,0xfffbe1,0xc2a2ff]));
 }
 for(let i=0;i<32;i++){
  let a=rnd()*Math.PI,x=1.78*Math.cos(a),z=1.78*Math.sin(a),len=2+rnd()*14;
  // たれる つた：箱を たてに 重ねない（高さ＝間かく）・1本ごとに 奥行きを 少し かえる（となりの つたと 同じ 面に ならない）＝島が 上下しても ちらつかない
  const dz=.078+(i%5)*.004,y0=-.12-(i%7)*.006;
  for(let j=0;j<len;j++)box(x+Math.sin(j)*.035,y0-j*.057,z,.07,.057,dz,pick(foliage));
 }
 return settle(blocks);
}
export function garden(parent){
 const root=new T.Group();parent.add(root);
 batch(gardenBlocks(),root);
 const motes=new T.InstancedMesh(new T.BoxGeometry(.015,.015,.015),new T.MeshBasicMaterial({color:0xffef95}),32);
 root.add(motes);motes.frustumCulled=false;
 const matrix=new T.Matrix4();
 return (on,t)=>{root.visible=on;if(!on)return;
  for(let i=0;i<32;i++){
   const a=i*7.15+t*.24,k=.65+.45*Math.cos(a*5);
   matrix.makeScale(k,k,k);matrix.setPosition(1.55*Math.sin(a),.08+((i*1.87+t*.12)%1.65),Math.cos(i*2.4)*.84);
   motes.setMatrixAt(i,matrix);
  }
  motes.instanceMatrix.needsUpdate=true;
 };
}
