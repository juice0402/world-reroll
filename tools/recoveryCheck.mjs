// 回復の二重計上・吸収・凍結の境界。通常のビルド計算と命中処理を通す。
import assert from 'node:assert/strict';
globalThis.window={};
globalThis.addEventListener=()=>{};
globalThis.document={addEventListener};
const {ctx:c}=await import('../game/state.js');
const {SAVE:s,calc}=await import('../game/build.js');
const {BALANCE}=await import('../game/data/tune.js');
const {BATTLE}=await import('../game/data/battle/tune.js');   // 回復の 倍率（#141）
const {initProc,updProc,healP,freeze,dmgFoe}=await import('../game/proc.js');
const {makeFoes,spawnFoe}=await import('../game/enemies.js');
const {T}=await import('../engine/core.js');
c.P={pos:{x:0,z:0},max:100,aim:0,hp:100,bar:0};
c.R={phase:'practice',roll:0};
c.t=0;c.scene=new T.Scene();makeFoes();
s.gear={weapon:'ironSword',armor:'cloth',acc:[null,null]};
s.skills=[];s.custom=[];s.tree={};
const base=calc().S;
s.custom=['mender'];
assert.equal(calc().S.heal,base.heal+8);
s.gear.armor='sproutCloak';
assert.ok(calc().S.heal>base.heal+8 && calc().S.heal<base.heal+18);
s.gear.armor='guardPlate';
s.custom=['rampart','arcane'];
assert.ok(calc().S.barrier>BALANCE.barrierKnee && calc().S.barrier<75+base.atk*BALANCE.arcane/100);
// 発動条件が複数そろっても連携は重ならない。
s.gear.armor='cloth';s.gear.acc=['crystalEye','luckyCharm'];
s.skills=['shock','critWave'];s.custom=['sharp','keen'];
assert.equal(calc().hooks.filter(h=>h.src==='link_spark').length,1);
s.gear.acc=[null,null];s.skills=['mend'];s.custom=[];
c.B=calc();initProc();c.P.max=c.B.S.hp;c.P.hp=10;
for(let i=0;i<80;i++){c.t+=.05;updProc(.05);}
updProc(.01);
assert.equal(c.P.hp,10+c.P.max*BALANCE.mend/100*BATTLE.heal);
c.P.max=c.P.hp=100;
s.skills=[];s.custom=['leech'];c.B=calc();

// 異なる倍率で受け取り、回復分と余りを取り違えていないことも確かめる。回復の 倍率（BATTLE.heal）を かけた あとが 10・3 に なる 量を わたす。
c.B.hooks=['heal','overheal'].map((ev,i)=>({src:ev+'Probe',fx:{t:'on',ev,
  act:{do:'barrier',of:'amt',pow:i?50:100}}}));
initProc();updProc(.01);
healP(10/BATTLE.heal);
assert.deepEqual(c.REP.fires,{overhealProbe:1});
assert.equal(c.P.bar,5);
c.t++;c.P.hp=96;healP(10/BATTLE.heal);
assert.equal(c.P.bar,5+4+3);
assert.equal(c.P.hp,100);
assert.equal(c.REP.healed,4);
assert.deepEqual(c.REP.fires,{overhealProbe:2,healProbe:1});
c.t++;c.P.hp=50;healP(3/BATTLE.heal);
assert.equal(c.P.bar,15);
assert.deepEqual(c.REP.fires,{overhealProbe:2,healProbe:2});
const e=spawnFoe('boar','grass',1,0);
freeze(e,1,0,'atk');freeze(e,2,0,'atk');
assert.equal(e.frz,2);
e.hp=1;
assert.ok(dmgFoe(e,100,{src:'ironSword',depth:0,noCrit:true,origin:'atk'}));
assert.equal(c.P.hp,53+c.B.S.leech/100*BATTLE.heal);
assert.equal(c.REP.dmg.ironSword,1);
s.gear.acc=['lifeRing',null];s.custom=[];c.B=calc();initProc();updProc(.01);
const weak=spawnFoe('boar','grass',1,0);
weak.hp=2;
const hp=c.P.hp;
dmgFoe(weak,100,{src:'ironSword',depth:0,noCrit:true,origin:'atk'});
assert.equal(c.P.hp,hp+.2*BATTLE.heal);
assert.equal(c.REP.fires.lifeRing,1);
const boss=spawnFoe('bossBoar','grass',2,0);
freeze(boss,1,0,'atk');freeze(boss,3,0,'atk');
assert.equal(boss.frz,1);
c.t++;boss.frz=0;freeze(boss,1,0,'atk');
assert.equal(boss.frz,0);
c.t+=BALANCE.thaw;freeze(boss,1,0,'atk');
assert.equal(boss.frz,1);
console.log('OK 回復・余剰・吸収・重ねがけ・ボスの再凍結');
