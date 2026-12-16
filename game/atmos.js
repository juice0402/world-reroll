// 島に固定した風景。左右の世界に別々の位相を持たせ、再構築中は描かない。
import { makeRnd } from '../engine/core.js';
import { createSwarm } from '../engine/swarm.js';
import { AIR } from './data/tune.js';
import { WEATHER } from './data/atmos.js';
import { ctx } from './state.js';
import { F,sideOf,walkAt } from './field.js';
import { budget } from './festivalBudget.js';

const forms={
  petal:[[1,.24,.65,0,0,0,'a'],[.5,.23,.48,.28,.15,.08,'b']],
  sand:[[2.3,.24,.28,0,0,0,'a'],[.7,.21,.25,-1.9,.12,.22,'b']],
  flake:[[1.4,.34,.38,0,0,0,'a'],[.35,1.3,.38,0,0,0,'a'],[.36,.35,1.26,0,0,0,'b']],
  ember:[[.65,1,.65,0,0,0,'a'],[.38,.55,.38,0,-1,0,'b']],
  leaf:[[1,.31,.66,0,0,0,'a'],[.63,.31,.49,.61,.21,0,'b'],[.45,.2,.19,-.65,0,0,0x877032]],
  shard:[[.77,.77,.77,0,0,0,'a'],[.41,.28,.42,0,.43,0,'b']],
  lantern:[[.95,1.15,.95,0,0,0,'a'],[1.1,.2,1.1,0,.64,0,0x964735],[1,.19,1,0,-.64,0,0xa15032],[.26,.36,.26,0,-.9,0,'b']],
  bubble:[[.9,.96,.9,0,0,0,'b'],[.31,.3,.31,-.23,.29,.4,'a']],
  bloom:[[1.5,.48,.4,0,0,0,'a'],[.48,1.5,.4,0,0,0,'b']],
  coin:[[1,1,.21,0,0,0,'a'],[.62,.61,.3,0,0,0,'b']],
  comet:[[1,1,1,0,0,0,'a'],[.6,.6,.6,-1,1,0,'b'],[.33,.33,.33,-2,2,0,'a']],
};
// 花の周りを舞う蝶。羽ばたきは箱の角度と高さを連動させる。
forms.wing=[[.85,.15,.58,.47,0,0,'a'],[.53,.14,.44,.29,0,.4,'b'],[.19,.12,.2,.68,.08,0,0xfff6c4]];
const keys=Object.keys(forms);
const boxes=keys.flatMap((key,i)=>forms[key].map(b=>[...b,1<<i]));
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const anchors=new WeakMap(),pal={};
let swarm,light;
export function makeAir(tex,decals) {
  swarm=createSwarm(ctx.scene,boxes,AIR.cap,{mask:true,shadow:false,mat:{emissive:0x393128}});
  const patch=tex(g=>{
    // 疎らな光の筋。輪郭をぼかし、攻撃予兆の円と区別する。
    for(const [x,z,r,a] of [[46,55,45,.63],[85,74,34,.42],[79,27,17,.59],[31,99,19,.5]]) {
      const fade=g.createRadialGradient(x,z,0,x,z,r);
      fade.addColorStop(0,'rgba(255,255,255,'+a+')');fade.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=fade;g.fillRect(0,0,128,128);
    }
  });
  light=decals(patch,AIR.pools*2,true,true,AIR.tint);
}
function points(side) {
  if(anchors.has(side)) return anchors.get(side);
  const rand=makeRnd(side.seed+side.i*293+side.dim.charCodeAt(0)*371);
  const list=[];
  for(let i=0;i<AIR.samples;i++) {
    const x=(rand()-.5)*F.W,z=(rand()-.5)*F.H;
    if (sideOf(x,z)!==side.i || !walkAt(x,z)) continue;
    list.push({x,z,phase:rand(),speed:.8+rand()*.42});
  }
  anchors.set(side,list);return list;
}
export function airFrame() {
  swarm.begin();light.begin();
  const p=ctx.P.pos,quiet=ctx.lite||reduced?.matches;
  if(!quiet) for(const side of F.sides) {
    if(!side || side.state!=='ok') continue;
    const [kind,one,two,vx,vy,size,color]=WEATHER[side.dim],frame=keys.indexOf(kind);
    const sparse=budget.busy||budget.warnings>0;
    let n=0,lights=0,flies=0;
    for(const a of points(side)) {
      if(Math.abs(a.x-p.x)>AIR.width || Math.abs(a.z-p.z+3)>AIR.depth) continue;
      const t=ctx.t*a.speed,phase=a.phase*6.283,wind=Math.sin(t*.9+phase);
      const u=(t/AIR.life+a.phase)%1,fade=Math.min(1,u*6,(1-u)*6);
      const x=a.x+(u-.5)*vx*AIR.life+.35*wind,z=a.z+.31*Math.cos(t+phase);
      if(sideOf(x,z)!==side.i || !walkAt(x,z) || (p.x-x)**2+(p.z-z)**2<AIR.clear**2) continue;
      const y=kind==='sand' ? .18+u*.35:.27+(vy<0?1-u:u)*Math.min(4,Math.abs(vy)*AIR.life+.86);
      const s=size*fade*(sparse ? .68:1)*(n%6===0?1.42:1);
      const spin=kind==='leaf'||kind==='petal'||kind==='coin';
      pal.a=a.phase<.53?one:two;pal.b=pal.a===one?two:one;
      if(!sparse && (kind==='petal'||kind==='leaf') && flies<AIR.butterflies && fade>.5 &&
          Math.abs(x-p.x)<6 && Math.abs(z-p.z)<7 && n+2<=AIR.cap/2) {
        const flap=.68+.65*Math.sin(t*9+phase);
        pal.a=kind==='leaf'?0x7beee3:0xffbd47;pal.b=0xfff5d7;
        for(const dir of [-1,1]) swarm.put(x,y+.14*wind,z,phase,
          s*2*dir,s*2*dir,s*2,pal,.08,0,flap*dir,keys.indexOf('wing'));
        flies++;n+=2;
        if(n>=AIR.cap/2) break;
        continue;
      }
      swarm.put(x,y,z,spin?t*2:kind==='sand'||kind==='comet'?0:phase,s,s,s,pal,
        kind==='leaf'?0:.16+.13*wind,spin?wind:.1,kind==='shard' ? .78:spin?wind*.7:0,frame);
      if(!sparse && lights<AIR.pools && Math.abs(x-p.x)<7 && Math.abs(z-p.z+1)<10 &&
         sideOf(x-1,z)===side.i && sideOf(x+1,z)===side.i) {
        const streak=kind==='sand'||kind==='comet';
        light.put(x,.15,z,streak?0:.58,streak?4.6:2.8,streak ? .84:4.6,color,fade*(.64+.24*wind));
        lights++;
      }
      if(++n>=(sparse?AIR.low:AIR.cap/2)) break;
    }
  }
  swarm.end();light.end();
  return swarm.n();
}
