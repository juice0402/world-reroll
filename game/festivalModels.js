// 箱を積んだ拾い物。磁石は白い極、薬瓶はコルク栓、砂時計は金の枠。
import { createSwarm } from '../engine/swarm.js';
import { ctx } from './state.js';
import { tex,decals } from './fx3d.js';
import { FEST,CLARITY as C,LOOT_LIGHT as L,TOKEN_EDGE as E } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { F,sideOf } from './field.js';
import { budget } from './festivalBudget.js';
const gold=0xffbd43,light=0xfff3bf,iron=0x434052;
const models={
  magnet:[[.72,.2,.24,0,-.25,0,0xe44638],[.46,.1,.23,0,-.38,0,0x9b3029]],
  rain:[[.48,.55,.46,0,-.08,0,0x258458],[.64,.38,.5,0,-.09,0,0x56d987],
    [.32,.16,.3,0,.26,0,0xb4f8e8],[.39,.08,.35,0,.33,0,gold],[.23,.13,.23,0,.42,0,0xbc7835],
    [.1,.3,.065,0,-.09,.27,light],[.29,.1,.07,0,-.09,.27,light]],
  rapid:[[.36,.56,.32,0,0,0,0xa4ecf4],[.28,.14,.07,0,.17,.18,gold],
    [.08,.27,.07,0,0,.18,gold],[.26,.08,.07,0,-.22,.18,gold]],
  power:[[.21,.5,.22,0,-.22,0,0x733e29],[.28,.1,.29,0,-.44,0,gold],
    [.8,.42,.44,0,.16,0,0xb93d30],[.19,.53,.52,0,.16,0,gold]],
  thunder:[[.58,.16,.21,0,0,0,gold],[.21,.32,.2,.02,.16,0,0xffdc65],
    [.25,.17,.21,.16,.36,0,light],[.21,.3,.2,-.02,-.18,0,gold],[.19,.17,.2,-.17,-.37,0,0xf28b21]],
  core:[[.41,.55,.41,0,0,0,0xa772ed],[.54,.32,.53,0,0,0,0xe392ff],[.14,.14,.08,0,0,.28,light]],
};
for(const k of [-1,1]) {
  models.magnet.push([.21,.46,.24,k*.26,.02,0,0xf04b39],[.22,.21,.25,k*.26,.35,0,0xfff7d7],
    [.22,.065,.26,k*.26,.22,0,iron]);
  models.rapid.push([.64,.11,.44,0,k*.34,0,gold],[.08,.65,.11,k*.26,0,0,0x965334]);
  models.power.push([.15,.48,.5,k*.37,.16,0,iron]);
  models.core.push([.42,.12,.4,0,k*.36,0,gold],[.18,.18,.16,k*.36,0,0,light]);
}
const ids=Object.keys(models);
const parts=ids.flatMap((id,i)=>models[id].map(b=>[...b,1<<i]));
const stone=[[.23,.32,.22,0,0,0,'a'],[.32,.21,.26,0,0,0,'b'],[.11,.1,.1,-.05,.12,.08,light]];
const palettes=[[0x388fd7,0x7bcfff],[0x209b73,0x69e8a0],[0x9959d5,0xde96ff],[0xef8a2d,0xffda5f]].map(([a,b])=>({a,b}));
const batches=[],edges=[];
// ふちどり：ひとまわり大きい箱を奥行きを書かずに先に描き、本体を上から描く（外側のふちだけ残る）。
const big=parts.map(b=>[b[0]+E.w*2,b[1]+E.w*2,b[2]+E.w*2,b[3],b[4],b[5],0,b[7]]);
const lum=c=>(.2126*(c>>16&255)+.7152*(c>>8&255)+.0722*(c&255))/255;
const bright=Object.fromEntries(Object.entries(DIMS).map(([k,d])=>[k,+(lum(d.top[0])>E.bright)]));
function edge(i,x,z) {
  const k=i*2+(bright[F.sides?.[sideOf(x,z)]?.dim]||0);
  if (!edges[k]) {
    edges[k]=createSwarm(ctx.scene,big,C.tokenCap,{shadow:false,mask:true,mat:{emissive:k&1?E.dark:E.c,depthWrite:false}});
    edges[k].im.renderOrder=1;
  }
  return edges[k];
}
let jewels,halo,sparks;
// 光はまとめて描画。個別のライト・タイマー・ゲーム乱数は使わない。
function prepareLight() {
  const fade=tex(g=>{
    const fill=g.createRadialGradient(64,64,0,64,64,64);
    for (const [p,a] of [[0,1],[.36,.72],[.72,.18],[1,0]]) fill.addColorStop(p,'rgba(255,255,255,'+a+')');
    g.fillStyle=fill;g.fillRect(0,0,128,128);
  });
  halo=decals(fade,FEST.orbMax,true,true,L.fade);
  sparks=createSwarm(ctx.scene,[[1,1,1,0,0,0,light]],L.sparks,{shadow:false,mat:{emissive:0xffda80}});
}
function gleam(o,t,quiet,dim) {
  const phase=o.x*.73+o.z*1.39;
  const pulse=quiet?0:Math.sin(t*2*Math.PI/L.cycle+phase);
  const gain=o.id==='core'?L.core:1;
  halo.put(o.x,.16,o.z,0,L.size,L.size,L.color[o.id],L.opacity*gain*dim*(1+pulse*.16));
  if (!quiet) {
    const u=((t+Math.abs(phase))%L.interval)/L.rise;
    if (u<1) {
      const k=.092*Math.sin(Math.PI*u);
      sparks.put(o.x+.5*Math.cos(phase+u),.55+u*1.15,o.z+.42*Math.sin(phase+u),t,k,k,k);
    }
  }
  return .07+gain*L.pulse*(1+pulse)*dim;
}
function batch(i) {
  if (!batches[i]) {
    batches[i]=createSwarm(ctx.scene,parts,C.tokenCap,{shadow:false,mask:true,mat:{emissive:0x372720}});
    batches[i].im.renderOrder=2;
  }
  return batches[i];
}
const groups=[];
export function hideModels() {
  for(const b of batches) b.im.visible=false;
  for(const b of edges) if(b) b.im.visible=false;
  if(jewels) {
    jewels.im.visible=sparks.im.visible=false;
    halo.begin();halo.end();
  }
}
export function drawModels(ground,still) {
  if (!ground.length) { hideModels();budget.orbs=0;return; }
  if (!jewels) {
    const opts={shadow:false,mat:{emissive:0x29211d}};

    prepareLight();
    jewels=createSwarm(ctx.scene,stone,FEST.orbMax,opts);
  }
  for(const b of batches) b.begin();
  for(const b of edges) b?.begin();
  jewels.begin();halo.begin();sparks.begin();
  const quiet=still||budget.busy||budget.warnings>0,dim=quiet?L.dim:1;
  const r=C.join[+budget.busy],t=still?0:ctx.t;
  let n=0,token=0;
  for (const o of ground) {
    if (o.id) {
      const bi=Math.floor(token++/C.tokenCap),y=.89+.09*Math.sin(t*3),ry=.35*Math.sin(t*2),fr=ids.indexOf(o.id);
      batch(bi).put(o.x,y,o.z,ry,1.24,1.24,1.24,null,gleam(o,t,quiet,dim),-.76,-.13,fr);
      edge(bi,o.x,o.z).put(o.x,y,o.z,ry,1.24,1.24,1.24,null,0,-.76,-.13,fr);
      continue;
    }
    // 表示だけ近くの石にまとめる。判定・速度・取得時刻・秒数は一粒ずつ独立。
    let i=0;
    for(;i<n;i++) {
      const a=groups[i];
      if ((a.x-o.x)**2+(a.z-o.z)**2<r*r) {a.count++;a.rank=Math.max(a.rank,o.rank);break;}
    }
    if(i===n) {
      const a=groups[n++]|| (groups[i]={});
      a.x=o.x;a.z=o.z;a.count=1;a.rank=o.rank;
    }
  }
  for(let i=0;i<n;i++){
    const a=groups[i],s=1+.15*a.rank+Math.min(.8,.23*Math.log2(a.count));
    const size=L.orbSize*s;
    halo.put(a.x,.15,a.z,0,size,size,palettes[a.rank].b,L.orbLight[a.rank]*dim);
    jewels.put(a.x,.45+.055*Math.sin(3*t+a.z),a.z,t*1.2,s,s,s,palettes[a.rank],.12,.18,.35);
  }
  for(const b of batches) b.end();
  for(const b of edges) b?.end();
  jewels.end();halo.end();sparks.end();budget.orbs=n;
}
