// 画面を開かずに、実際の模型・姿勢・自動攻撃・召喚・当たりを確認する。
import assert from 'node:assert/strict';
globalThis.window={};
globalThis.addEventListener=()=>{};
const noop=()=>{};
const paint={translate:noop,beginPath:noop,lineTo:noop,closePath:noop,fill:noop,stroke:noop,fillRect:noop,createRadialGradient:()=>({addColorStop:noop})};
globalThis.document={addEventListener,createElement:()=>({getContext:()=>paint})};
const {T}=await import('../engine/core.js');
const {ctx:c}=await import('../game/state.js');
const {SAVE:s,calc}=await import('../game/build.js');
const {makeCombat,clearCombat,updCombat}=await import('../game/combat.js');
const {makeSummons,clearSummons,updSummons}=await import('../game/summon.js');
const {makeFoes,clearFoes,spawnFoe,updFoes}=await import('../game/enemies.js');
const {initProc,updProc}=await import('../game/proc.js');
const {F}=await import('../game/field.js');
c.rnd=()=>.5;c.scene=new T.Scene();c.R={phase:'practice',roll:0};
makeFoes();makeCombat();makeSummons();
function setup(id,positions=[[0,2]],custom=[]){
  F.sides=[0,1].map(()=>({dim:'grass',state:'ok',blocked:new Uint8Array(F.W*F.H)}));
  c.P={pos:{x:0,z:0},aim:0,atkT:0,hp:55,max:100,bar:0,spW:0};
  c.t=0;s.gear={weapon:id,armor:'cloth',acc:[null,null]};s.skills=[];s.custom=custom;
  c.B=calc();c.B.S.crit=0;clearFoes();clearCombat();clearSummons();initProc();
  const es=positions.map(([x,z])=>spawnFoe('boar','grass',x,z));
  updFoes(.01);
  for(const e of es){e.hp=e.max=1e6;e.y=e.drop=0;}
  return es;
}
const {GEAR}=await import('../game/data/gear.js');
const {WEAPONS}=await import('../game/data/weapons.js');
const {buildPenguin,dress}=await import('../game/penguin.js');
const {posePenguin}=await import('../game/poses.js');
const {updPlayer}=await import('../game/player.js');
const {clearBits}=await import('../game/bits.js');
const {clearFx3d}=await import('../game/fx3d.js');
const pg=buildPenguin(false);
Math.random=()=>.5;
c.hold={vec:()=>({m:0})};
const gear=kind=>Object.keys(GEAR).find(id=>GEAR[id].kind===kind);
function begin(kind,positions=[[0,1.1]]){
  const id=gear(kind);
  assert(id,kind);
  const es=setup(id,positions);
  for(const e of es)e.kx=e.kz=0;
  dress(pg,s.gear);clearFx3d();clearBits();
  return es;
}
function frame(hz=60){
  const dt=1/hz;c.t+=dt;updProc(dt);updCombat(dt);updSummons(dt);
}
for(const kind of Object.keys(WEAPONS)){
  const [e]=begin(kind);
  for(const ch of [0,.5,.9,1]){
    posePenguin(pg,{t:1,dt:1/60,ch,spd:1});
    pg.g.updateMatrixWorld(true);
    pg.g.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),kind));
  }
  for(let j=0;j<180;j++){
    frame();
    pg.cmb=c.P.cmb;
    posePenguin(pg,{t:c.t,dt:1/60,sw:c.P.swing,ch:c.P.ch,side:c.P.side,spd:1});
    pg.g.updateMatrixWorld(true);
    assert(pg.wg.matrixWorld.elements.every(Number.isFinite),kind);
    c.P.swing=Math.max(0,(c.P.swing||0)-1/12);
  }
  assert(e.hp<e.max,kind);
  assert.equal(c.REP.capped,0);
}
const rear=begin('sword',[[0,1],[.8,-1.2]])[1];
frame();assert.equal(rear.hp,rear.max);
c.P.atkT=0;frame();assert.equal(rear.hp,rear.max);
c.P.atkT=0;frame();assert(rear.hp<rear.max);
const [front,back]=begin('hammer',[[0,1],[0,-1]]);
frame();assert(front.stg>c.t && back.stg>c.t && c.P.atkT>1);
const [big]=begin('hammer');big.big=true;frame();assert(!(big.stg>c.t));
function push(guardT){
  const [e]=begin('shield');c.P.guardT=guardT;frame();return e.kz;
}
assert(push(.25)>push(0));
for(const hz of [20,60,120]){
  const targets=begin('crossbow',[[0,.72],[0,2.25],[0,3.77],[0,5.25]]);
  for(const e of targets)e.d={...e.d,r:.09};
  for(let f=0;f<hz*.35;f++)frame(hz);
  assert(targets.every(e=>e.hp<e.max),'石弓 '+hz);
  const [fish]=begin('boomerang',[[0,2]]);
  for(let f=0;f<hz*.4;f++)frame(hz);
  const once=fish.hp;c.P.atkT=99;
  for(let f=0;f<hz*.5;f++)frame(hz);
  assert(once<fish.max && fish.hp<once,'魚 '+hz);
}
const [,pulled]=begin('relic',[[0,1],[.33,2]]);
for(let f=0;f<16;f++)frame();
assert(pulled.kx<0);
const [,elite]=begin("relic",[[0,1],[.33,2]]);elite.big=true;
for(let f=0;f<16;f++)frame();
assert.equal(elite.kx,0);
const [,snared]=begin('net',[[0,1],[.9,1.4]]);
for(let f=0;f<30;f++)frame();
assert(snared.kx<-2&&snared.slw>c.t);
begin('shield');
c.P=Object.assign(pg,c.P,{guardT:.3,spR:0,spT:5,hurtT:0,iT:0,aimT:0,face:0,walkT:0,swing:1,
  glow:{visible:false},bub:{set:noop},turnV:0,
  chargeRing:{scale:{setScalar:noop},material:{map:{image:{getContext:()=>({clearRect:noop,beginPath:noop,arc:noop,stroke:noop})}}}}});   // 足元の 必殺の 輪（#141）の 代わり
for(let i=0;i<40;i++){c.t+=1/60;updPlayer(1/60);}
assert.equal(pg.guardT,0);assert(pg.spR>.6);assert.equal(pg.swing,0);
console.log('武器',Object.keys(WEAPONS).length,'系統の実打・構え、連撃・集敵・貫通・往復・ガード・必殺技復帰 OK');

// 開幕の非会心。実際の小隊として出し、単体・巻き込み・攻撃系の組合せを比較する。
function opening(id,n,custom=[],tree={}) {
  s.tree=tree;
  setup('amberBlade',[],custom);
  const es=Array.from({length:n},(_,i)=>spawnFoe(id,'grass',i-(n-1)/2,1.3,{aggro:true}));
  for(const e of es)e.y=e.drop=0;
  updFoes(.01);frame();
  return es;
}
for(const k of ['bee','fennec','shooter','boar','scorpion']){
  const [e]=opening(k,1);
  assert(e.hp>0 && e.hp<e.max,k+' 初撃');
  if(k!=='scorpion'){c.P.atkT=0;frame();assert(e.hp<=0,k+' 二撃目');}
}
assert(opening('bee',3).every(e=>e.hp>0));
assert(opening('bee',4).every(e=>e.hp<=0),'大剣の巻き込み');
assert(opening('bee',1,['sharp'])[0].hp>0);
assert(opening('bee',2,['sharp']).every(e=>e.hp<=0));
for(const k of ['bee','fennec','shooter'])assert(opening(k,1,['sharp'],{a1:1})[0].hp<=0,k+' 研ぎすまし＋攻撃');
assert(opening('boar',1,['sharp'],{a1:1})[0].hp>0);
for(const k of ['slime','bee','bossBoar','queenBee','dawnBoar','chest','bone','straw']){
  const e=spawnFoe(k,'grass',0,1,k==='slime'?{}:null);
  assert.equal(e.max,e.d.hp,k+' 小隊外・大発生');
}
const {difficulty,packHp}=await import('../game/difficulty.js');
const {FOES}=await import('../game/data/foes.js');
const {DIMS}=await import('../game/data/dims.js');
const packIds=new Set(Object.values(DIMS).flatMap(d=>Object.keys(d.mix)));
for(const id of packIds){
  if(id==='slime')continue;
  const {hp}=FOES[id];
  let prev=0;
  for(let roll=0;roll<=50;roll++){
    const scale=difficulty(roll).hp,next=packHp(hp,scale);
    assert(next>=prev);
    if(roll>=30)assert.equal(next,hp*scale);
    prev=next;
  }
}
console.log('初期大剣・カスタムとツリー・通常敵の耐久推移 OK');
