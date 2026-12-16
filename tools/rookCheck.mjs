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
const {ROOK_ITEMS}=await import('../game/data/rook.js');
const {ROOK}=await import('../game/data/tune.js');
const {makeCombat,clearCombat,updCombat}=await import('../game/combat.js');
const {makeSummons,clearSummons,updSummons,summonCount}=await import('../game/summon.js');
const {makeFoes,clearFoes,spawnFoe,updFoes}=await import('../game/enemies.js');
const {initProc,updProc}=await import('../game/proc.js');
const {rookCounts}=await import('../game/rook.js');
const {F}=await import('../game/field.js');
const {iconModel}=await import('../game/icons.js');
const {buildPenguin,dress}=await import('../game/penguin.js');
const {posePenguin}=await import('../game/poses.js');
const {WLOOK}=await import('../game/data/volumes.js');
const {volCells}=await import('../game/volume.js');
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
// 同じ個体で持ち替えた次のフレームに、口の開きやメガホンの姿勢を持ち越さない。
for(const weapon of ['shortBow','oakStaff','bellRelic','fisherNet','woodFish']){
  dress(pg,{weapon,armor:'cloth',acc:[null,null]});
  const state={t:1,dt:0,sw:.65,spd:1};
  posePenguin(pg,state);
  pg.wg.updateMatrix();
  const held=pg.wg.matrix.clone();
  const wings=[...pg.fr.children,...pg.fl.children].filter(m=>m.userData.skin);
  const rest=wings.map(m=>{m.updateMatrix();return m.matrix.clone();});
  for(const id of ['snowVoice',weapon,'lavaGem',weapon,'guardChime',weapon,'boltNest',weapon]){
    dress(pg,{weapon:id,armor:'cloth',acc:[null,null]});
    posePenguin(pg,state);
    pg.g.updateMatrixWorld(true);
    assert(pg.wg.matrixWorld.elements.every(Number.isFinite),id);
    if(id==='lavaGem')assert(pg.eyes.beak.children[1].rotation.x>0);
    if(id===weapon){
      assert(pg.wg.matrix.equals(held),weapon);
      wings.forEach((m,i)=>assert(m.matrix.equals(rest[i]),weapon));
    }
  }
  assert.equal(pg.eyes.beak.children[1].rotation.x,0,weapon);
  assert.deepEqual(pg.eyes.beak.scale.toArray(),[1,1,1],weapon);
}
for(const [id,d] of Object.entries(ROOK_ITEMS)){
  const [e]=setup(id);
  const art=volCells(d.kind,WLOOK[id]);
  assert(art.cells.length>100 && art.cells.every(row=>row.every(Number.isFinite)),id);
  let vertices=0;iconModel(id,d.fx).traverse(m=>{vertices+=m.geometry?.attributes.position.count||0});assert(vertices>0);
  dress(pg,s.gear);
  const pose=(ch,sw=0,dt=0,mv=0)=>{
    posePenguin(pg,{t:1,dt,sw,ch,spd:1,mv});
    pg.g.updateMatrixWorld(true);
    pg.g.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),id));
    return pg.body.worldToLocal(pg.wg.getWorldPosition(new T.Vector3()));
  };
  const home=pose(0);
  assert(pg.wg.visible);
  if(d.kind==='voice')assert(home.x<-.5 && home.y<.4);
  if(d.kind==='nestbox')assert(home.distanceTo(pose(1))<.001);
  let last=home;
  for(let frame=1;frame<=60;frame++){
    const pos=pose(frame/60,0,1/60,1);
    assert(last.distanceTo(pos)<.1,id+' ため中の移動');
    last=pos;
  }
  for(const [ch,sw] of [[1,0],[0,1],[.1,.65],[.2,.2],[0,0]]){
    const pos=pose(ch,sw);
    if(d.kind==='voice' && (ch===1||sw>=.65)){
      const lip=pg.eyes.beak.localToWorld(new T.Vector3(0,0,.09));
      const inlet=pg.wg.localToWorld(new T.Vector3(0,.107,-.16));
      assert(lip.distanceTo(inlet)<.05);
      for(const arm of [pg.fr,pg.fl]){
        const tip=arm.children.filter(o=>o.userData.skin).at(-1);
        const hand=pg.wg.worldToLocal(tip.localToWorld(new T.Vector3(0,-.5,0)));
        assert(Math.abs(hand.x)<.08&&hand.y<0&&Math.abs(hand.z)<.04,id);
      }
    }
    if(d.kind==='gemspit'&&sw===.65){
      assert(!pg.wg.visible && pg.eyes.beak.children[1].rotation.x>0);
    }
    if(d.kind==='choir' && !sw){
      assert(new T.Vector3(0,1,0).transformDirection(pg.wg.matrixWorld).y>.95);
    }
    if(d.kind==='nestbox'&&sw===.65)assert(!pg.wg.visible && pos.y<home.y-.06);
  }
  assert(pg.wg.visible);
  if(d.kind==='voice'){
    const first=pose(0,1,1/60);
    assert(first.distanceTo(home)<.3);
    for(let f=1;f<=4;f++)pose(0,1-f/12,1/60);
    assert(pg.wg.getWorldPosition(new T.Vector3()).distanceTo(pg.eyes.beak.getWorldPosition(new T.Vector3()))<.31);
  }
  run(10);
  assert(c.REP.dmg[id]>0&&e.hp<e.max,id);
  assert.equal(c.REP.capped,0);
  if(id==='dewChime')assert(c.P.hp>55);
  if(id==='guardChime')assert(c.P.bar>0);
  if(id==='thornNest')assert(e.psn>0);
  if(id==='lavaGem')assert(e.brn>0);
  if(id==='glacierGem'||id==='snowVoice')assert(e.frz>0);
  console.log(id,'単体10秒',Math.round(c.REP.dmg[id]));
}
for(const hz of [20,60,120]){
  const es=setup('riverGem',[[0,1],[0,3],[0,5],[0,7]]);
  run(.7,hz);
  assert(es.every(e=>e.hp<e.max),'連続跳弾');
  const all=setup('brassVoice',[[1,0],[-1,0],[0,-2],[0,2],[0,6]]);
  run(.34,hz);assert(all.slice(0,4).every(e=>e.hp<e.max)&&all[4].hp===all[4].max);
  setup('starChime',[[0,2]],['partner']);run(5,hz);assert.equal(summonCount(),1);
  setup('starChime');run(5,hz);assert.equal(summonCount(),ROOK.choir.cap);
  setup('pineNest');c.P.pos.x=-2;run(2,hz);c.P.pos.x=2;run(2,hz);
  assert.equal(rookCounts()[2],2);
  F.sides[0].state='fall';c.P.pos.x=13;const dmg=c.REP.dmg.pineNest;
  run(2,hz);assert.equal(rookCounts()[2],1);assert(c.REP.dmg.pineNest>dmg);
  F.sides[1].state='fall';run(.2,hz);assert.equal(rookCounts()[2],0);
}
// こぺんは近くの敵より、指定された強敵を優先する。
const [near,far]=setup('starChime',[[1,0],[0,4]]);
c.tgt='boss';far.max*=2;
run(1.3);assert(far.hp<1e6&&near.hp===1e6);c.tgt='near';
setup('riverGem');run(.5);const plain=c.REP.dmg.riverGem;
setup('riverGem',[[0,2]],['split']);run(.5);assert(c.REP.dmg.riverGem>plain);
const [behind]=setup('riverGem',[[0,6]]);
for(const side of F.sides) side.blocked.fill(1,27*F.W,28*F.W);
run(.6);assert.equal(behind.hp,behind.max);
const [solo]=setup('windVoice');run(1.55);solo.kz=0;run(.35);assert(solo.kz<0);
const [target]=setup('pineNest');run(1);const hp=target.hp;
c.P.pos.x=14;run(ROOK.nest.life+1);assert(target.hp<hp&&rookCounts()[2]===0);
for(const weapon of Object.keys(ROOK_ITEMS)){
  setup(weapon,[[0,1],[1,1],[-1,1]],['quick','wide','split','pierce']);
  run(7,30);assert.equal(c.REP.capped,0);assert(Object.values(c.REP.dmg).every(Number.isFinite));
  c.P.down=true;run(.1);assert.deepEqual(rookCounts(),[0,0,0]);assert.equal(summonCount(),0);
}
clearCombat();assert.deepEqual(rookCounts(),[0,0,0]);
console.log('跳弾・全周・召喚・巣箱の独立射撃と崩落 OK');
