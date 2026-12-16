// 発射音と打点を分け、連打・分裂時も同時に鳴る数を抑える。
import { ctx } from './state.js';
import { audio } from './sound.js';
import { bit } from './bits.js';
import { budget } from './festivalBudget.js';
import { RHYTHM as H } from './data/tune.js';

const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const quiet=()=>ctx.lite||budget.busy||reduce?.matches;
const {sin,cos,PI}=Math;
function note(key,start,end,duration,volume){
  audio.tone(key,{f:start,f2:end,d:duration,type:'triangle'},volume,H.rateLimit);
}
export function attackNote(w,p,fin=false,heavy=false){
  const pair=H.notes[w.model];
  if(!pair)return;
  const pitch=w.ramp?Math.min(H.pitchCap,1+(p.rmp||0)*w.ramp.per)
    :w.model==='sword'&&p.cmb===2?1.26:w.twin&&p.side?1.16:1;
  const accent=fin||heavy;
  note('weaponBeat',pair[0]*pitch,pair[1]*(accent?.72:1),accent?.24:.12,accent?.135:.078);
}
export function closeAccent(p,w,hit,fin,r,strong){
  const {x,z}=p.pos, a=p.aim, n=quiet()?H.quiet:H.full;
  attackNote(w,p,fin,strong);
  if(!hit.length)return;
  const chip=(ang,d,y,vy,c,s=.105)=>{
    const dx=sin(ang), dz=cos(ang);
    bit(x+dx*d,y,z+dz*d,dx*1.5,vy,dz*1.5,c,s,.22,6);
  };
  if(w.tip){
    for(let i=1;i<=n;i++)chip(a,r*i/n,.6,0,strong?0xffdf78:0xb8efff,strong?.15:.09);
  }else if(w.quake){
    // 地面に放射状の割れ目。輪と同じ有効範囲で止める。
    for(let i=0;i<n;i++){
      const q=2*PI*i/n;
      chip(q,r*.53,.1,1,0xffc465,.19);
      chip(q,r*.83,.12,3,0x98633e,.23);
    }
  }else if(w.blade){
    for(let i=0;i<n;i++){
      const u=i/(n-1)-.5;
      chip(a+(p.side?1:-1)*u*1.9,r*.79,.55+u*.69,.4,p.side?0x9af4ff:0xfff5b8);
    }
  }else if(w.sled){
    for(let i=0;i<n;i++)chip(a+(i/n-.5)*1.9,r*.76,.21,1+(p.mom||0)*2,0xdbfbff);
  }else if(w.ball){
    for(let i=0;i<n;i++)chip(a+i*2*PI/n,r*.94,.37,.6,0xa8bfd5);
  }else if(fin||strong){
    const color=w.exec?0xff6347:w.bash?0xffd454:w.twin?0xd0feff:0xffce74;
    for(let i=0;i<n;i++)chip(a+(i/(n-1)-.5)*(w.combo?.arc||w.arc)*PI/180,r*.86,.3,2.4,color,.155);
  }
}
// 投網の結び目は中心へ、雪玉は外へ。弾の色に頼らず向きを変える。
export function landingAccent(b,r){
  const net=!!b.lob.slow,n=quiet()?H.quiet:H.full;
  note('weaponLand',net?450:180,net?225:42,.21,.13);
  for(let i=0;i<n;i++){
    const a=i*2*PI/n, d=net?r:.2,v=net?-r*3:r*2.9;
    bit(b.x1+sin(a)*d,.21,b.z1+cos(a)*d,sin(a)*v,net?.65:3.4,cos(a)*v,net?0xf3cb78:0xdaffff,net?.13:.22,.34,8);
  }
}
export function flight(b,dt){
  if(!b.trailColor||quiet()||Math.floor(b.t/H.trail)===Math.floor((b.t-dt)/H.trail))return;
  const c=b.ret?0x83f5ec:b.trailColor;
  bit(b.x,.59,b.z,0,.15,0,c,b.big*.105,.15,1);
}
export function contact(b,e){
  if(!b.trailColor)return;
  if(b.relic){
    // 聖具が通った線へ小型だけを寄せる。左右のずれに応じて引く。
    if(!e.big&&!e.d.boss&&!e.d.loot){
      const nx=cos(b.a),nz=-sin(b.a),k=((b.x-e.x)*nx+(b.z-e.z)*nz)*H.relicPull;
      e.kx+=k*nx;e.kz+=k*nz;
    }
    note('relicChord',440*(1+b.hit.size*.25),880,.19,.08);
    bit(e.x,.6,e.z,0,3,0,0xffdf8a,.22,.32,3);
  }else if(b.ret)note('fishCatch',770,1050,.15,.077);
  else if(b.heavy && b.hit.size)note('pierce',510,230,.11,.087);
}
