import { CHEST } from './data/battle/chests.js';
import { upgradeChest } from './chest.js';
import { openChest,tickGifts } from './chestGifts.js';
import { BATTLE } from './data/battle/tune.js';
import { returning } from './returning.js';
import { treasurePicker } from './outerTreasure.js';
import { announce } from './festivalHud.js';
// 抽選・拾い物・効果は冒険ごと。時間は戦闘のtickのみで進める。
import { makeRnd } from '../engine/core.js';
import { ctx } from './state.js';
import { FEST as F,FEST_UI,TUNE,TREASURE } from './data/tune.js';
import { plan,POOLS,TOKENS } from './data/festival.js';
import { DIMS,SPECIAL_MATS } from './data/dims.js';
import { RESO,BOSS_MATS } from './data/bosses.js';
import { FOES } from './data/foes.js';
import { free,sideDim,sideOf } from './field.js';
import { foes,spawnFoe } from './enemies.js';
import { spawnItem,drops,grab } from './drops.js';
import { ring } from './fx3d.js';
import { burst } from './bits.js';
import { audio,sfx } from './sound.js';
import { allies,hideAllies,thunder } from './festivalAllies.js';
import { hideFestival } from './festivalView.js';
import * as FE from './net/fest.js';
// ペア（game/net/fest.js）：拾い物と イベントの はじまりは 計算する 側だけが 決める（写し＝ctx.puppet は 出さず、届いた 物を 使う）。
//   強化の しるしは 拾った 人だけに 効果・オーブの 秒は 計算する 側の ゲージに 1回だけ。出す 場所は 2人の まわりを 交代で（who）
const who=n=>(ctx.marks?ctx.marks[ctx.P.down?1:n%2]:ctx.P).pos;   // 自分が たおれて いる 間は 相手の まわり

export function clearFestival() {
  hideFestival(); hideAllies();
  if (ctx.P) ctx.P.g.scale.setScalar(1);
  ctx.fest=null;
}
function reset(r) {
  const rnd=makeRnd(r.base*7919+r.roll*104729);
  rnd();rnd();
  // 履歴は警告・崩壊をまたいで同じ冒険だけに残す。
  const ids=plan(r.roll,r.lastEvents||[],rnd);
  if (ids.length) r.lastEvents=ids;
  ctx.fest={rnd,roll:r.roll,ids,t:0,active:{},ground:[],flights:[],
    nextPower:F.firstPower,cut:[],age:0,flash:0,chain:0,chainT:0,dropChest:r.roll===0||rnd()<F.chestRate,
    nextWave:0,wave:0,nextMeteor:0,bolt:0,twin:0,scale:1,power:1,speed:1,turn:0};
  if (ctx.puppet) FE.join(ctx.fest);
}
function spot(s,p=ctx.P.pos) {
  const a=s.rnd()*Math.PI*2;
  for(let i=0;i<48;i++) {
    const angle=a+i*2.4,d=F.spawnRadius*(1-.12*(i%4));
    const x=p.x+Math.cos(angle)*d,z=p.z+Math.sin(angle)*d;
    const dim=sideDim(sideOf(x,z));
    if (free(x,z,.35) && !DIMS[dim]?.peace) return {x,z,dim};
  }
}
function rainbowChest(e) {
  if(e.box && !ctx.puppet)upgradeChest(e);
  e.festival='rainbow';
}
function summon(s,kind,n) {
  if (ctx.puppet) return;   // 写しは わかせない（敵も 宝箱も 計算する 側から 届く）
  const chest=kind==='rainbow'||kind==='vault';
  const rainbow=kind==='rainbow'||s.active.rainbow;
  const place=chest ? treasurePicker(foes) : null;
  let room=F.cap-foes.filter(e=>e.festival && e.hp>0 && !e.fall).length;
  for(let i=0;i<n && room>0;i++) {
    const p=chest?place(rainbow?'rainbow':'chest',s.rnd()):spot(s,who(s.roll+i));
    if (!p) continue;
    const {x,z,dim}=p, lord=Object.values(RESO)[i%Object.keys(RESO).length];
    const rare=kind==='beast'?Object.keys(FOES).filter(id=>FOES[id].rareRank===1):[];
    const id=kind==='kings'?lord.foe:kind==='thief'?'fennec':kind==='parade'?'bunny':
      kind==='beast'?(rare.length?rare[i%rare.length]:null)||['boar','bee','owlMage'][i%3]:kind==='rush'?'slime':'chest';
    const e=spawnFoe(id,dim,x,z,null,i*.065,true);
    if (!e) continue;
    room--; e.festival=kind;
    if (kind==='kings') {e.prize=lord.mat;e.callT=Infinity;}
    if (id==='chest') {
      if (rainbow) rainbowChest(e);
      continue;
    }
    e.pow*=F.weakDmg; e.hp=e.max=Math.max(1,e.hp*(e.prize?F.kingHp:F.weak));
    if (!e.prize) e.pal={...e.pal,a:kind==='beast'?0xba76ff:0xffc343,w:0xfffabb};
  }
}
function token(s,id,p) {
  if (ctx.puppet) return;
  p??=treasurePicker(foes,null,who(s.roll+s.turn++))(id,s.rnd());
  if (!p) return;
  if (s.ground.length>=F.orbMax) {
    const i=s.ground.findIndex(o=>!o.id);
    const old=i>=0?s.ground.splice(i,1)[0]:s.ground.shift();
    if (i>=0 && !old.to) flight(s,old);
    FE.taken(s,old);
  }
  const o={id,x:p.x,z:p.z,t:0};
  s.ground.push(o);FE.made(s,o);
  ring(p.x,p.z,.1,1.4,.6,0xffdc72,.9);
}
function orb(s,x,z,rank) {
  if (ctx.puppet) return;
  const sec=F.secondsByRank[rank];
  if (s.ground.length>=F.orbMax) {
    const q=s.ground.find(o=>!o.id&&!o.to);
    if (q) q.sec+=sec;
    return;
  }
  const o={x,z,t:0,rank,sec};
  s.ground.push(o);FE.made(s,o);
}
function attract(s) {
  for (const o of s.ground) if (!o.id) o.mag=true;
  // 大磁石・次元の核・吸引でも、近くで拾ったときと同じ時点でペアの袋に反映する。
  for (const d of drops) if (!d.fall && !d.mag) {
    grab(d,null);
    ctx.onGrab?.(d);
  }
}
export function festivalKill(e) {
  const s=ctx.fest,kind=e.festival;
  // ダウン演出中や3択に切り替わった直後も、確定した撃破の素材は失わない。
  const rainbow=e.d.loot && (e.box?.tier>=3||kind==='rainbow'||s?.active.rainbow);
  if (kind==='rush') spawnItem(e.x,e.z,DIMS[e.dim].drop,false);
  if (e.prize) spawnItem(e.x,e.z,{id:e.prize,c:BOSS_MATS[e.prize]});
  if (['thief','beast','parade'].includes(kind)) spawnItem(e.x,e.z,DIMS[e.dim].rare,true,kind==='thief'?F.bonusDrops:1);
  if (rainbow) spawnItem(e.x,e.z,SPECIAL_MATS.starShard,true,F.gems);
  if(e.box)openChest(ctx.R.phase==='hunt'?s:null,e);
  if (!s || ctx.puppet || ctx.R.phase!=='hunt' || (ctx.P.down && !ctx.P.wait)) return;
  const a=s.active;
  const rank=s.rnd(), base=F.threshold.findIndex(v=>rank<v);
  const n=a.fever?F.fever:1;
  for (let i=0;i<n;i++) orb(s,e.x+.36*Math.sin(i*2.1),e.z+.36*Math.cos(i*2.1),
    Math.min(3,(e.d.loot?2:base)+(a.shine?1:0)));
  if (e.d.loot) {
    token(s,'core',e);
    if (rainbow) orb(s,e.x,e.z,3);
  }
}
function buff(s,id,duration) {
  if(duration>=(s.active[id]||0)){
    s.active[id]=duration;
  }
}
// ex・age：ペアの 写しが 計算する 側から 受けた「世界の祝福」の 3つと、始まってからの 秒（とちゅうから そろえた とき）
export function beginEvent(s,ids,ex,age=0) {
  const left=F.seconds-age;
  s.started=s.t-age; s.cut=ids.slice(); s.age=0; s.ids=ids;
  for (const id of ids) {
    buff(s,id,id==='phoenix'?Infinity:left);
    if (id==='blessing') {
      if (!ex) {
        const choices=POOLS[1].filter(k=>!ids.includes(k)&&k!=='phoenix');
        ex=[];
        for(let i=0;i<3;i++) ex.push(choices.splice(Math.floor(s.rnd()*choices.length),1)[0]);
      }
      for (const k of ex) buff(s,k,left);
    }
    if (id==='rainbow'||id==='vault') summon(s,id,F.chestCount);
    if (id!=='rush' && F.packs[id]) summon(s,id,F.packs[id]);
  }
  s.bless=ex;FE.began(s,ids,ex);
  if (s.active.rainbow) for(const e of foes) if(e.d.loot) rainbowChest(e);
  const p=ctx.P.pos;
  ring(p.x,p.z,.35,5,.68,0x63fff0,.85);
  if (!ctx.lite) burst(p.x,.8,p.z,0xffd668,22,4,.12,.72);
  audio.tone('fest-open',{f:220,f2:55,d:.65,type:'triangle'},.22);
  audio.tone('fest-rise',{f:392,f2:1175,d:.5},.12);
}
function pickup(s,o) {
  const id=o.id;
  s.picked=id;s.notice=TOKENS[id][0];s.noticeT=1.3;
  if (id==='magnet'||id==='core') {
    attract(s);
    if (id==='core') {
      s.notice+='  全回収 ＋'+F.coreSeconds+'秒短縮';
      flight(s,{rank:3,sec:F.coreSeconds});
    }
  } else buff(s,id,F.bonusTime);
  announce(s,id,s.notice);
  ring(o.x,o.z,.3,4,.55,0xffea96,1); sfx('rare');
}
function flight(s,o) {
  if (s.flights.length>=F.flights) { s.flights.at(-1).sec+=o.sec; return; }
  s.flights.push({rank:o.rank,sec:o.sec,t:0,bend:(s.rnd()-.5)*180});
}
function collect(s,dt) {
  const p=ctx.P.pos, me=!ctx.P.down;   // me：たおれて 待つ 間（ペア・game/revive.js）は 拾わない
  if (s.active.pull && me) attract(s);
  for (let i=s.ground.length-1;i>=0;i--) {
    const o=s.ground[i]; o.t+=dt;
    const q=o.to?.on?o.to.pos:p;   // ペア：相手が 拾った オーブは 相手へ 飛ぶ
    const dx=q.x-o.x,dz=q.z-o.z,d=Math.hypot(dx,dz);
    if (o.id) {
      if (!me || d>F.collect || o.t<TREASURE.collectDelay) continue;
      pickup(s,o);FE.taken(s,o);
    } else {
      if (o.t<.18) continue;
      if (me && d<F.magnet+ctx.B.S.magnet) o.mag=true;
      if (!o.mag) continue;
      if (d>.35) {
        const v=Math.min(1,dt*F.attract/d);
        o.x+=dx*v;o.z+=dz*v;continue;
      }
      if (!o.to) {flight(s,o);FE.taken(s,o);}
    }
    s.ground.splice(i,1);
  }
  s.flash=Math.max(0,s.flash-dt);s.chainT-=dt;
  let sum=0;
  for(let i=s.flights.length-1;i>=0;i--) {
    const o=s.flights[i];o.t+=dt;
    if (o.t>=F.fly) {sum+=o.sec;s.flights.splice(i,1);}
  }
  if (sum) {
    if (!ctx.puppet) ctx.R.gauge=Math.min(1,ctx.R.gauge+sum/TUNE.gaugeSec);   // 写しの ゲージは 計算する 側から 届く
    s.saved=(s.flash>0?s.saved:0)+sum; s.flash=.62;
    s.chain=s.chainT>0?Math.min(7,s.chain+1):0;s.chainT=.45;
    const f=523*2**(s.chain/7);
    audio.tone('orb',{f,f2:f*1.5,d:.16,type:'sine'},.095,.045);
  }
}
function effects(s,dt) {
  const a=s.active,p=ctx.P,me=!p.down;
  s.speed=a.rapid?F.rapid:1;
  s.scale=a.giant?F.giant:1; p.g.scale.setScalar(s.scale);
  s.power=(a.rage?CHEST.rage:a.power?F.power:1)*(a.echo?F.echoAtk:1);
  if (a.rapidSp && me) p.spT=Math.max(0,p.spT-(F.sp-1)*dt);
  if ((a.rain||a.echo) && me) p.hp=Math.min(p.max,p.hp+p.max*dt*BATTLE.heal*((a.rain?F.regen:0)+(a.echo?F.echoHeal:0)));
  if (a.torrent && !ctx.puppet) ctx.R.gauge=Math.min(1,ctx.R.gauge+(F.torrent-1)*dt/TUNE.gaugeSec);
  if (a.thunder && me && (s.bolt-=dt)<=0) {thunder();s.bolt=F.thunderGap;}
  if (a.twins && me) allies(s,dt); else hideAllies();
  if (a.meteor && !ctx.puppet && s.t>=s.nextMeteor) {
    s.nextMeteor=s.t+F.rainGap;
    const q=spot(s,who(s.roll+s.turn++)); if(q) {spawnItem(q.x,q.z,SPECIAL_MATS.starShard);ring(q.x,q.z,1.4,.2,.6,0xffdf71,1);}
  }
  const elapsed=s.t-(s.started||0);
  if (a.rush && s.wave<F.waves && elapsed>=s.nextWave) {
    summon(s,'rush',F.perWave);s.wave++;s.nextWave+=F.waveGap;
  }
  if (a.rush && !s.magnet && elapsed>=F.magnetAt) {token(s,'magnet');s.magnet=true;}
  if ((a.thief || a.parade) && !ctx.puppet) for(const e of foes) {
    if (e.hp<=0||e.fall||e.drop>0||e.frz>0) continue;
    if (e.festival!=='thief' && e.festival!=='parade') continue;
    if (!a[e.festival]) continue;
    const m=ctx.marks?.[1].pos, q=m && Math.hypot(e.x-m.x,e.z-m.z)<Math.hypot(e.x-p.pos.x,e.z-p.pos.z)?m:p.pos;   // 近い ほうの 人から 逃げる
    const angle=e.festival==='thief'?Math.atan2(e.z-q.z,e.x-q.x):e.seed*Math.PI*2;
    e.kx=F.speed*Math.cos(angle)-e.vx;e.kz=F.speed*Math.sin(angle)-e.vz;
    e.cd=1;
  }
}
export function updFestival(dt) {
  if (ctx.R?.lesson?.waves) return;
  const r=ctx.R;
  if (ctx.noFest) { if (ctx.fest) clearFestival(); return; }   // はかりの 道具（tools/buildLab.py）：突発イベントを 止める
  if ((ctx.P.down && !ctx.P.wait) || returning() || r.phase!=='hunt') {
    if (ctx.fest) clearFestival();
    return;
  }
  if (ctx.fest?.roll!==r.roll) reset(r);
  const s=ctx.fest;
  s.t+=dt;s.age+=dt;s.noticeT=Math.max(0,(s.noticeT||0)-dt);
  while(s.notices?.length && s.t-s.notices[0].start>=FEST_UI.life)s.notices.shift();
  for (const k in s.active) if ((s.active[k]-=dt)<=0) delete s.active[k];
  if (ctx.puppet) {
    // 始めるのは 計算する 側の 知らせで。「前の ロールと かぶらない」の 控えも 実際に 始まった 中身に 合わせる（あとで 引きついでも 同じ 抽選に）
    if (s.begin && s.started==null) { r.lastEvents=s.begin.ids; beginEvent(s,s.begin.ids,s.begin.ex,s.begin.age); }
    s.begin=null;
  } else if (s.ids.length && s.started==null && s.t>=F.delay) beginEvent(s,s.ids);
  if (s.dropChest && s.t>=F.chestAt) {summon(s,'vault',1);s.dropChest=false;}
  if (s.t>=s.nextPower) {
    const list=['rapid','power','rain','thunder'];
    token(s,list[Math.floor(s.rnd()*list.length)]);
    s.nextPower+=F.powerGap;
  }
  if (s.cut.length && s.age>=F.cut) {s.cut.shift();s.age=0;}
  if (s.cut.length && s.age>=.17 && s.age-dt<.17) audio.tone('fest-chord',{f:988,f2:1568,d:.5},.1);
  collect(s,dt);effects(s,dt);tickGifts(s,dt);
}
