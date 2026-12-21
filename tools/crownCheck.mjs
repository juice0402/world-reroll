// 新装備と帰還・撃破を実際の戦闘と同じ順で検査。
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
const {initProc,updProc,emit}=await import('../game/proc.js');
const {updateNests,rookCounts}=await import('../game/rook.js');
const {F}=await import('../game/field.js');
const {iconModel}=await import('../game/icons.js');
const {buildPenguin,dress}=await import('../game/penguin.js');
const {posePenguin}=await import('../game/poses.js');
c.rnd=()=>.5;c.scene=new T.Scene();c.R={phase:'practice',roll:0};
makeFoes();makeCombat();makeSummons();
const pg=buildPenguin(false);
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
function run(sec,rate=60){
  const dt=1/rate;
  for(let i=0;i<Math.round(sec*rate);i++){c.t+=dt;updProc(dt);updCombat(dt);updSummons(dt);}
}
const {trophies}=await import('../game/data/crown.js');
const {loadGuide,beginGuideRun,recordFoe,finishGuideRun}=await import('../game/guideRecord.js');
const {unlock}=await import('../game/build.js');
const {shopStock}=await import('../game/base.js');
const {hitFoe,foeCount}=await import('../game/enemies.js');
const {fused}=await import('../game/summon.js');
const {resultProps}=await import('../game/crownResult.js');
const {GEAR}=await import('../game/data/gear.js');
const {fixSave}=await import('../game/saveFix.js');
const disk=new Map();
globalThis.localStorage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
const stock=()=>['smith','jeweler'].flatMap(shopStock).flatMap(([,items])=>items).filter(id=>trophies.has(id));
loadGuide(s);
assert.equal(stock().length,0);
for(const boss of new Set([...trophies.values()].map(v=>v.boss))){
  const n=stock().length;
  beginGuideRun();recordFoe(boss);finishGuideRun({},true,0);
  assert.equal(stock().length,n+2,boss);
}
assert.equal(stock().length,12);
for(const [id,{mat}] of trophies){
  s.mats[mat]=1;assert(!unlock(id));assert.equal(s.mats[mat],1);
  s.mats[mat]=2;assert(unlock(id));assert(!unlock(id));assert.equal(s.mats[mat],0);
  assert(JSON.parse(disk.get('world-reroll.save.v1')).own[id]);
  assert(iconModel(id,GEAR[id].fx).children.length,id);
}
// 実際に装備して発動。移動・経過時間も通常のフレーム処理を通す。
for(const [id,{armor,acc}] of trophies){
  const [e]=setup('woodFish');
  s.gear.armor=armor;s.gear.acc[0]=acc;c.B=calc();initProc();
  const h=c.B.hooks.find(h=>h.src===id);assert(h,id);
  e.brn=3;
  for(let i=0;i<170;i++){
    c.t+=.05;c.P.pos.x=i%2;updProc(.05);
    if(!i)emit(h.fx.ev,{e,tags:['direct'],origin:'atk'});
  }
  assert(c.REP.fires[id]>0,id);assert(Number.isFinite(e.hp+c.P.hp+c.P.bar),id);
}
const gems=setup('prismSeed',[[0,1],[0,2],[0,3]]);
run(.45);assert(gems[0].frz>0&&gems[1].brn>0&&gems[2].hp<1e6);
setup('chorusBell');run(2.1);assert(fused());run(4);assert(!fused());
const echo=setup('choirHorn',[3,5,7,9,11].map(z=>[0,z]));
run(1.1);assert.deepEqual(echo.map(e=>e.hp<1e6),[true,true,true,true,false]);
setup('binaryNest');run(2);c.P.pos.x=3.5;run(3);assert.equal(rookCounts()[2],2);
const shots=[];
updateNests(1,null,9,100,1,()=>null,(...args)=>shots.push(args[7]));
assert.deepEqual(shots,[122,122]);
for(const [kind,elem] of [['ice','ice'],['coal','fire'],['bolt','bolt'],['launch'],['chest'],['rainbow']]){
  setup('prismSeed',[]);
  const e=spawnFoe(['chest','rainbow'].includes(kind)?'chest':'boar','grass',0,2);
  if(kind==='rainbow')e.festival=kind;
  e.drop=e.y=0;
  let kills=0;c.onKill=()=>kills++;
  for(let i=0;i<2;i++)hitFoe(e,1e6,9,0,'atk',{elem});
  assert.equal(kills,1);assert.equal(e.finish,kind);
  for(let i=0;i<50;i++)updFoes(.02);
  assert.equal(foeCount(),0);
}
const props=resultProps(pg);
for(const [weapon,d] of Object.entries(GEAR)){
  if(d.slot!=='weapon')continue;
  const gear={weapon,armor:'irisRobe',acc:['elderBud','sunPulse']};
  const loaded=fixSave({...s,gear,presets:[{gear}]},s);
  assert.deepEqual(loaded.gear,gear);assert.deepEqual(loaded.presets[0].gear,gear);
  dress(pg,gear);
  for(const pose of ['cheer','tired','idle']){
    s.last={ok:pose==='cheer',bag:{horn:1}};
    posePenguin(pg,{pose,t:1,dt:.05,spd:1,mv:0,sw:0,ch:0});
    props(pose,gear,.05);pg.g.updateMatrixWorld(true);
    pg.g.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite),weapon));
  }
}
console.log('界主装備12点・星武器4種・撃破と宝箱6種・全武器の帰還 OK');
