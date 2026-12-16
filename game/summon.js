// 召喚：小さな ペンギン「こぺん」。召喚数まで・秒が たつと 消える。いちばん 近い 敵へ 走って つつく
// 強さは 攻撃力 × TUNE.sumAtk × 召喚獣の 強さ（召喚数は 攻撃力に つながない）。ひとりの 相棒（solo）は 大きく
import { createSwarm } from '../engine/swarm.js';
import { CROWN as K,ROOK,TUNE } from './data/tune.js';
import { MINI } from './data/models.js';
import { nearest } from './enemies.js';
import { free } from './field.js';
import { burst } from './bits.js';
import { dmgFoe } from './proc.js';
import { giantPose } from './skillStage.js';
import { ctx } from './state.js';

const L = []; let sw = null;
export function makeSummons() { sw = createSwarm(ctx.scene, MINI, 16); }
let joinedUntil=0,readyAt=0;
export const fused=()=>ctx.t<joinedUntil;
export function clearSummons() { L.length = 0; joinedUntil=readyAt=0; }
export const summonCount = () => L.length;

// 枠が埋まった呼び鈴は通常のこぺんに次の一撃を指示。守護の大精霊は別枠。
export function rally(target,boost){
  if(ctx.B.weapon==='chorusBell'&&ctx.t>=readyAt&&L.filter(s=>!s.big).length>=K.minimum){
    joinedUntil=ctx.t+K.fuse;readyAt=ctx.t+K.rest;
    for(const s of L)if(!s.big)burst(s.x,.5,s.z,0xffda79,4,2,.11,.33);
  }
  for(const s of L) if(!s.big){
    s.target=target;
    if(boost)s.command=true;
  }
}

// cap：この 数までは 召喚数が 足りなくても 出す（必殺技の 精霊大行進）
export function spawnSummon(sec, origin, cap = 0, big = false) {   // big：守護の大精霊（1体だけ・大きく 強い。数には 入れない）
  const P = ctx.P;
  if (big) { const o = L.find(s => s.big); if (o) { o.life = Math.max(o.life, sec); return false; } }
  else {
    let count=0,oldest=null;
    for(const s of L) if(!s.big){
      count++;
      if(!oldest || s.life<oldest.life) oldest=s;
    }
    if(count>=Math.max(cap,ctx.B.S.summon)){
      if(oldest) oldest.life=Math.max(oldest.life,sec);
      return false;
    }
  }
  const a = Math.random() * Math.PI * 2, x = P.pos.x + Math.cos(a) * .9, z = P.pos.z + Math.sin(a) * .9;
  L.push({ x: free(x, z, .2) ? x : P.pos.x, z: free(x, z, .2) ? z : P.pos.z, y: 2, vy: 0, life: sec, cd: .3, ry: a, t: Math.random() * 9, hop: 0, origin, big });
  burst(x, .5, z, 0xe8f4ff, 6, 2.5, .1, .3);
  return true;
}

export function updSummons(dt) {
  const P = ctx.P, S = ctx.B.S, big = !!ctx.B.flags.solo, sp = 7.5 * (big ? .9 : 1);
  if(P.down)joinedUntil=readyAt=0;
  const flock=fused()?L.filter(s=>!s.big&&s.life>dt):null;
  if(flock&&flock.length<K.minimum)joinedUntil=0;
  sw.begin();
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i]; s.life -= dt; s.t += dt; s.cd -= dt;
    if (s.life <= 0 || P.down) { burst(s.x, .4, s.z, 0xe8f4ff, 5, 2, .1, .3); L[i] = L[L.length - 1]; L.pop(); continue; }
    const joined=fused()&&!s.big;
    if(joined&&s!==flock[0]){
      s.x=flock[0].x;s.z=flock[0].z;s.y=0;s.command=false;
      s.cd=TUNE.sumRate*.5;continue;
    }
    if (s.y > 0) { s.vy -= 20 * dt; s.y = Math.max(0, s.y + s.vy * dt); }
    const choir=ctx.B.W.kind==='call'&&!s.big;
    if(choir && (!free(s.x,s.z,.1)||Math.hypot(P.pos.x-s.x,P.pos.z-s.z)>ROOK.choir.leash)){
      s.x=P.pos.x;s.z=P.pos.z;s.y=.5;s.vy=0;
    }
    if(choir && s.target && (s.target.hp<=0 || s.target.fall ||
        Math.hypot(s.x-s.target.x,s.z-s.target.z)>ROOK.choir.leash)) s.target=null;
    const e = s.target || nearest(s.x,s.z,s.big?9:choir?ROOK.choir.reach:7);
    const reach = joined||s.big ? 1.5 : big ? 1.1 : .8;
    let tx = P.pos.x - s.x, tz = P.pos.z - s.z, go = Math.hypot(tx, tz) > 2.2;
    if (e) { tx = e.x - s.x; tz = e.z - s.z; go = Math.hypot(tx, tz) > reach; }
    const L2 = Math.hypot(tx, tz) || 1;
    if(go){
      const x=s.x,z=s.z,nx=x+tx/L2*sp*dt,nz=z+tz/L2*sp*dt;
      if(free(nx,z,.15))s.x=nx;
      if(free(s.x,nz,.15))s.z=nz;
      s.hop+=dt;
      // 岩や池で動けないときは、狙った相手の手前の歩ける場所に呼び直す。
      if(choir&&e){
        s.stuck=Math.hypot(s.x-x,s.z-z)<sp*dt*.1?(s.stuck||0)+dt:0;
        if(s.stuck>ROOK.choir.stuck){
          s.stuck=0;
          const px=e.x-tx/L2*reach*.8,pz=e.z-tz/L2*reach*.8;
          if(free(px,pz,.15)){
            s.x=px;s.z=pz;s.y=.6;s.vy=0;
            burst(px,.45,pz,0xffdf8c,4,1,.1,.25);
          }
        }
      }
    }else s.stuck=0;
    if (L2 > .05) s.ry = Math.atan2(tx, tz);
    if (e && !go && s.cd <= 0) {
      s.cd = TUNE.sumRate; s.peck = .15;
      const power=choir ? ctx.B.W.mult*(s.command?1+ROOK.choir.boost:1)*(ctx.fest?.power||1) : TUNE.sumAtk;
      if(s.command){s.command=false;burst(e.x,.45,e.z,0xffdd83,3,1,.09,.2);}
      dmgFoe(e, S.atk * power * (joined?flock.length*K.force:1) * (s.big ? 4.5 : 1) * (1 + S.sumPow / 100), { src: choir?ctx.B.weapon:'summonPen', depth: 1, origin: s.origin, summon: 1, kx: tx / L2 * 1.5, kz: tz / L2 * 1.5 });
    }
    s.peck = Math.max(0, (s.peck || 0) - dt);
    const k = joined?K.giant:s.big ? 2.3 : big ? 1.55 : 1, hop = go ? Math.abs(Math.sin(s.hop * 14)) * .12 : 0, fade = s.life < 1 ? s.life : 1;
    if(s.big)giantPose(s.x,s.y+hop,s.z,s.ry,k*fade,s.t);
    sw.put(s.x, s.y + hop, s.z, s.ry, k * fade, k * fade, k * fade, null, s.peck > 0 ? .5 : 0, s.peck * 2, 0);
  }
  sw.end();
}
