// ペンギン専用の通常攻撃。武器を外した時と次の出撃で前の攻撃を持ち越さない。
import { T } from '../engine/core.js';
import { createSwarm } from '../engine/swarm.js';
import { ROOK,CROWN as K } from './data/tune.js';
import { ROOK_ITEMS } from './data/rook.js';
import { BASE,HOUSE,JEWEL } from './data/rookArt.js';
import { ctx } from './state.js';
import { flyAt,free,walkAt } from './field.js';
import { foesNear } from './enemies.js';
import { dmgFoe,freeze,burn,poison,doAct,emit } from './proc.js';
import { spawnSummon,rally } from './summon.js';
import { bit,burst } from './bits.js';
import { ring } from './fx3d.js';
import { cutCircle } from './grass.js';
import { sfx,audio } from './sound.js';

const {stone:G,voice:V,nest:N}=ROOK;
const gems=[],waves=[],nests=[],mouth=new T.Vector3();
let crystal,feet,roof,beat=0,place=0;
export function makeRook() {
  crystal=createSwarm(ctx.scene,JEWEL,G.max,{shadow:false});
  feet=createSwarm(ctx.scene,BASE,N.max);
  roof=createSwarm(ctx.scene,HOUSE,N.max);
}
export function clearRook(){
  gems.length=waves.length=nests.length=beat=place=0;
  for(const sw of [crystal,feet,roof]) if(sw) {sw.begin();sw.end();}
}
export const rookCounts=()=>[gems.length,waves.length,nests.length];
const palette=d=>({c:d.color,d:d.shade});
function nextTarget(g){
  let nearest=null,best=Infinity;
  foesNear(g.x,g.z,G.jump,(e,d)=>{
    if(!g.hit.has(e)&&d<best){nearest=e;best=d;}
  });
  return nearest;
}
function shatter(g){
  const r=G.r*(1+ctx.B.S.area/100), o={...g.o,depth:1};
  foesNear(g.x,g.z,r,e=>{
    dmgFoe(e,g.dmg*G.power*(1+G.split*ctx.B.S.split),o);
    if(g.item.form===1) freeze(e,G.sec,1,'atk');
    if(g.item.form===2) burn(e,G.sec,1,'atk');
  });
  ring(g.x,g.z,.12,r,.24,g.item.color,.67);
  burst(g.x,.4,g.z,g.item.color,ctx.lite?3:7,2.4,.12,.35);
}
function travel(g,dt){
  if((g.life-=dt)<=0) return false;
  if(g.wind>0){
    g.wind-=dt;
    if(g.wind>0)return true;
    if(ctx.P.eyes?.beak){
      ctx.P.eyes.beak.localToWorld(mouth.set(0,0,.09));
      g.x=mouth.x;g.z=mouth.z;g.y=mouth.y;
    }
    crystal.put(g.x,g.y,g.z,0,1,1,1,g.pal);
    return true;
  }
  if(g.e.hp<=0||g.e.fall) g.e=nextTarget(g);
  if(!g.e){shatter(g);return false;}
  const dx=g.e.x-g.x,dz=g.e.z-g.z,d=Math.hypot(dx,dz),step=Math.min(d,ctx.B.W.speed*dt);
  // 小さいマスの障害物もすり抜けない。
  for(let k=0;k<step;k+=.25){
    const u=Math.min(k+.25,step)/(d||1);
    if(!flyAt(g.x+dx*u,g.z+dz*u)){shatter(g);return false;}
  }
  g.x+=dx*step/(d||1);g.z+=dz*step/(d||1);
  const u=1-Math.min(1,(d-step)/g.span);
  crystal.put(g.x,.55+(g.y-.55)*(1-u)+Math.sin(u*Math.PI)*.45,g.z,g.life*8,1,1,1,g.pal,0,0,g.life*6);
  if(d-step>g.e.d.r+.12)return true;
  g.hit.add(g.e);
  // 跳ね続けるほど音程が上がる。破裂する最後の一粒まで耳でも追える。
  const note=G.chord[Math.min(g.hit.size,G.chord.length)-1];
  audio.tone('gemBounce',{f:note,f2:note*1.5,d:.14,type:'sine'},.074,.045);
  const index=(g.hit.size-1)%K.tones.length,royal=g.item.form===3;
  const elem=royal?K.tones[index]:g.o.elem;
  dmgFoe(g.e,g.dmg*G.decay**(g.hit.size-1),royal?{...g.o,elem}:g.o);
  if(royal){
    ring(g.x,g.z,.1,.86,.21,K.hues[index],.72);
    g.pal.c=K.hues[(index+1)%K.hues.length];
    if(g.e.hp>0){
      if(elem==='ice')freeze(g.e,K.afflict,1,'atk');
      if(elem==='fire')burn(g.e,K.afflict,1,'atk');
    }
  }
  burst(g.x,.58,g.z,royal?K.hues[index]:g.item.color,3,1,.08,.25);
  g.e=g.hit.size<G.targets+ctx.B.S.pierce ? nextTarget(g) : null;
  if(!g.e){shatter(g);return false;}
  g.y=.55;g.span=Math.max(.1,Math.hypot(g.e.x-g.x,g.e.z-g.z));
  return true;
}
function pulse(w,dt){
  w.t+=dt;
  if(w.t<0)return true;
  if(!w.started){w.started=true;ring(w.x,w.z,.1,w.r,V.duration,w.item.color,w.echo?.45:.7);}
  if(w.echo && !w.sounded){
    w.sounded=true;
    audio.tone('honkReply',{f:V.reply,f2:V.reply*.74,d:.24,type:'triangle'},.12,.14);
    const n=ctx.lite?6:12;
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,v=w.r/V.duration;
      bit(w.x,.5,w.z,Math.sin(a)*v,.5,Math.cos(a)*v,w.item.color,.12,V.duration,2);
    }
  }
  const r=w.r*Math.min(1,w.t/V.duration);
  foesNear(w.x,w.z,r,(e,d)=>{
    if(w.hit.has(e))return;
    if(w.relay&&w.sent)return;
    w.hit.add(e);
    const k=(w.pull&&!e.d.boss&&!e.big?-V.pull:ctx.B.W.knock*8)/(d||1);
    dmgFoe(e,w.dmg,{...w.o,kx:(e.x-w.x)*k,kz:(e.z-w.z)*k});
    // 1声に1本の反響。既に反響した相手には戻さず、分岐もしない。
    if(w.item.form===3 && !w.echo && !w.sent){
      w.sent=true;
      if(!w.relay||w.relay<K.relay)waves.push({x:e.x,z:e.z,r:K.jump,t:0,dmg:w.relay?w.dmg:w.dmg*K.falloff,
        o:{...w.o,depth:1},item:w.item,hit:w.relay?w.hit:new Set([e]),relay:(w.relay||0)+1});
    }
    if(w.echo&&w.item.form===2)freeze(e,V.sec,1,'atk');
  });
  if(w.t>=V.duration){cutCircle(w.x,w.z,w.r);return false;}
  return true;
}
export function perform(item,tg,dmg,far,o){
  const p=ctx.P,{x,z}=p.pos;
  if(item.kind==='gemspit'){
    const u=x+Math.sin(p.aim)*.38,v=z+Math.cos(p.aim)*.38;
    if(gems.length<G.max)gems.push({x:u,z:v,y:.92,span:Math.max(.1,Math.hypot(tg.x-u,tg.z-v)),e:tg,hit:new Set(),item,pal:palette(item),life:G.life,wind:G.wind,dmg,o});
    sfx('spit');
  }else if(item.kind==='choir'){
    const added=spawnSummon(ROOK.choir.life*(1+ctx.B.S.dur/100),'atk');
    rally(tg,!added);
    if(!added){
      // 満員の合図は指揮する相手の頭上へ集まる三つの鈴色の光。
      audio.tone('choirAnswer',{f:ROOK.choir.note,f2:ROOK.choir.note*1.5,d:.28},.09,.18);
      for(let i=-1;i<=1;i++)bit(tg.x+i*.56,1.32,tg.z,-i*2,-1.8,0,item.color,.14,.27,0);
    }
    ring(x,z,.2,1.2,.36,item.color,.55);sfx('chimeCall');
  }else if(item.kind==='voice'){
    beat=(beat+1)%V.beat;
    waves.push({x,z,r:far,t:0,dmg,o,item,hit:new Set(),pull:!beat&&item.form===1});
    if(!beat)waves.push({x,z,r:far*V.outer,t:-V.delay,dmg:dmg*V.echo,o:{...o,depth:1},item,hit:new Set(),echo:true});
    sfx('honk');
  }
}

// 巣箱は足元の空き地に設置。近距離に重ねず、寿命か崩落で撤去。
function deploy(p,item){
  const {x,z}=p.pos;
  const near=nests.find(n=>Math.hypot(n.x-x,n.z-z)<N.spacing);
  const life=N.life*(1+ctx.B.S.dur/100);
  if(near)return false;
  let a=x,b=z;
  for(const q of [-1,1]){
    const u=x+q*Math.cos(p.aim)*.82,v=z-q*Math.sin(p.aim)*.82;
    if(free(u,v,.32)&&nests.every(n=>Math.hypot(n.x-u,n.z-v)>=N.spacing)){a=u;b=v;break;}
  }
  if(!walkAt(a,b))return false;
  if(nests.length>=N.max)nests.shift();
  nests.push({x:a,z:b,t:0,life,aim:p.aim,cd:0,n:0,pal:palette(item)});
  sfx('clack');return true;
}
export function updateNests(dt,tg,far,dmg,speed,pick,shot){
  const {P:p,B:b}=ctx,item=ROOK_ITEMS[b.weapon],s=b.S;
  for(let i=nests.length-1;i>=0;i--){
    const n=nests[i];
    if((n.life-=dt)<=0||!walkAt(n.x,n.z))nests.splice(i,1);
  }
  place-=dt*speed;
  if(tg&&place<=0&&deploy(p,item)){place=N.place;p.swing=1;}
  let focus=null;
  if(item.form===3&&nests.length===2&&nests.every(n=>n.t>=N.build)){
    const [a,b]=nests;
    let best=Infinity;
    foesNear(a.x,a.z,far,(e,d)=>{
      const dist=Math.hypot(e.x-b.x,e.z-b.z);
      if(dist>far||d>far)return;
      const score=d+dist-(ctx.tgt==='boss'&&e.d.boss?100:0);
      if(score<best){focus=e;best=score;}
    });
  }
  for(const n of nests){
    n.t+=dt;n.cd-=dt*speed;
    const e=focus||pick(n.x,n.z,far,far);
    if(e)n.aim=Math.atan2(e.x-n.x,e.z-n.z);
    if(e&&n.t>=N.build&&n.cd<=0){
      n.cd=1/b.W.rate;
      const aid=ctx.aid=(ctx.aid||0)+1;
      const mark=++n.n%N.burst===0?item.form:0;
      for(let j=0;j<=s.split;j++){
        const a=n.aim+(j-s.split/2)*.21;
        shot(n.x,n.z,a,b.W.speed,far,'bolt',1+s.pierce,focus?dmg*K.focus:dmg,{src:b.weapon,depth:0,origin:'atk',elem:b.elem,proj:1,aid,mark:j===Math.floor(s.split/2)?mark:0});
      }
      if(focus)ring(n.x,n.z,.18,.65,.22,item.color,.65);
      if(n.n%N.burst===0){
        audio.tone('nestAccent',{f:N.bass,f2:N.bass*.35,d:.16,type:'triangle'},.14,.09);
        bit(n.x,.78,n.z,Math.sin(n.aim)*4,1,Math.cos(n.aim)*4,item.color,.24,.12,2);
      }
      emit('attack',{aid},0);sfx('shot');
    }
    const k=Math.min(1,n.t/N.build,n.life*3);
    feet.put(n.x,0,n.z,0,1,k,1,n.pal);
    roof.put(n.x,.5*k,n.z,n.aim,k,k,k,n.pal,0,Math.max(0,n.cd*b.W.rate-.7)*.6);
  }
}
export function nestHit(o,e){
  if(o.mark===1)poison(e,N.sec,1,'atk');
  if(o.mark===2)doAct({do:'chain',pow:N.bonus,n:N.chain,r:N.jump},{e:e.hp>0?e:null},1,o.src,'atk');
  o.mark=0;
}
export function beginRook(dt){
  crystal.begin();feet.begin();roof.begin();
  for(let i=gems.length-1;i>=0;i--)if(!travel(gems[i],dt))gems.splice(i,1);
  for(let i=waves.length-1;i>=0;i--)if(!pulse(waves[i],dt))waves.splice(i,1);
}
export function endRook(){crystal.end();feet.end();roof.end();}
