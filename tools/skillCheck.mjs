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
const { SKILLS,SPECIALS }=await import('../game/data/kit.js');
const { FINISH,SIGNS }=await import('../game/data/skillArt.js');
const { SKILL_SHOW }=await import('../game/data/tune.js');
const { special }=await import('../game/combat.js');
const { emit,dmgFoe }=await import('../game/proc.js');
const { spawnSummon }=await import('../game/summon.js');
const { budget }=await import('../game/festivalBudget.js');
const { makeSkillStage,clearSkillStage,updateSkillStage,sign,flourish }=await import('../game/skillStage.js');
const { clearBits }=await import('../game/bits.js');
const { clearFx3d }=await import('../game/fx3d.js');
const mesh=makeSkillStage();
Math.random=()=>.13;
c.cam={project:()=>[-1,-1]};
function prep(skill,sp,n=8){
  s.special=sp;
  const es=setup('ironSword',Array.from({length:n},(_,i)=>[i%4-1.5,1+Math.floor(i/4)]));
  s.skills=skill?[skill]:[];c.B=calc();c.mode='battle';
  Object.assign(c.P,{spT:0,spCut:0,atkT:999,iT:0,spR:9,galeT:0});
  c.shake=0;initProc();clearBits();clearFx3d();return es;
}
function step(dt=1/60){
  c.t+=dt;updProc(dt);updCombat(dt);updSummons(dt);updateSkillStage(dt,[]);
  for(let j=0;j<mesh.count*16;j++)assert(Number.isFinite(mesh.instanceMatrix.array[j]));
  assert(mesh.count<=(budget.busy?SKILL_SHOW.crowded:c.lite?SKILL_SHOW.light:SKILL_SHOW.boxes));
  return mesh.count;
}
assert.deepEqual(Object.keys(SIGNS).sort(),Object.keys(SKILLS).sort());
assert.deepEqual(Object.keys(FINISH).sort(),Object.keys(SPECIALS).sort());
for(const [id,d] of Object.entries(SKILLS)){
  const [e]=prep(id,'blast');
  c.P.hp=20;c.P.spT=12;c.P.spCut=8;e.frz=e.brn=e.psn=9;
  if(id==='spiritBreath'){c.B.S.summon=2;spawnSummon(8,'atk');}
  let seen=0;
  const draw=()=>{updateSkillStage(1/60,[]);seen=Math.max(seen,mesh.count);};
  if(id==='aimMark'){dmgFoe(e,100,{depth:0,origin:'atk',src:'ironSword',aid:1});draw();}
  for(const fx of d.fx){
    if(!fx.act)continue;
    if(fx.every){
      for(let i=0;i<260;i++){
        if(fx.ev==='move')c.P.pos.x+=.05;
        c.t+=1/60;updProc(1/60);draw();
      }
    }else{
      updProc(.01);c.P.stillT=3;emit(fx.ev,{tags:['direct'],amt:30,aid:1,e,crit:true});draw();
    }
  }
  assert(seen>0,id);
}
for(const mode of ['full','lite','busy']){
  c.lite=mode==='lite';budget.busy=mode==='busy';
  for(const id of Object.keys(SIGNS)){
    prep(id,'blast');sign(id,{x:1,z:2},5,2);
    assert(step()>0,id);
  }
  for(const id of Object.keys(SPECIALS)){
    prep(null,id);assert(special());assert(!special());
    let peak=0;
    for(let f=0;f<120;f++)peak=Math.max(peak,step());
    assert(peak>0,id);assert.equal(c.REP.fires[id],1);
    clearSkillStage();assert.equal(mesh.count,0);
  }
}
budget.busy=c.lite=false;
for(const hz of [20,60,120]){
  for(const id of ['shock','frostBreath','healWave','emberAura','chainBolt']){
    const counts=[];
    for(const active of [false,true]){
      prep(id,'starBless');
      if(active)assert(special());
      for(let i=0;i<hz*8;i++){
        step(1/hz);
        if(id==='chainBolt')emit('hit',{tags:['direct'],aid:i,amt:5});
      }
      counts.push(c.REP.fires[id]||0);
    }
    assert(counts[1]>counts[0],id+' '+counts);
    if(hz===60)console.log(id,counts);
  }
}
for(const id of ['thunderCall','starfall','lance']){
  prep(null,id,0);special();
  let seen=0;
  for(let f=0;f<45;f++)seen+=step();
  assert(seen>0 && !c.REP.dmg[id]);
}
prep(null,'blast');
sign('link_spark',null);
assert(step()>0);
for(const id of Object.keys(SIGNS))sign(id,null,5,2);
flourish('blast',5);
updateSkillStage(.12,[{x:0,z:0,r1:12}]);
assert.equal(mesh.count,0);
updateSkillStage(.04,[]);assert(mesh.count>0);
clearFx3d();assert(!mesh.visible);
console.log('41自動技・18必殺技、通常／軽量／混雑、予兆優先、加護の短縮 OK');

// 色を消しても形と動きで区別できること、回転した角まで予兆の外にあること。
const {drawSign}=await import('../game/skillSigns.js');
for(const light of [false,true]){
  const shapes=new Set();
  for(const id of Object.keys(SIGNS)){
    const frames=[];
    for(const t of [.08,.27,.54,.88]){
      const rows=[];
      drawSign((...args)=>{
        assert(args.every(Number.isFinite),id);
        assert(args.slice(3,6).every(x=>x>=0),id);
        rows.push([...args.slice(0,6),...args.slice(7)].map(x=>x.toFixed(2)));
      },{id,x:0,z:0,tx:1,tz:2,aim:.5,count:5,r:2.5},t,light);
      assert(rows.length>0 && rows.length<=40,id);
      frames.push(JSON.stringify(rows));
    }
    assert(new Set(frames).size>=3,id);
    shapes.add(frames.join());
  }
  assert.equal(shapes.size,Object.keys(SIGNS).length);
}
const cases=['shock','miasma','emberAura','frostBreath','shell','counter','mend','callPen','killShock','iceBreak','chainBolt','twinShot'];
for(const size of [1,3,8,12]){
  prep(null,'blast',0);
  for(const id of cases.slice(0,size))sign(id,null,0,3);
  let peak=0;
  for(let f=0;f<50;f++){
    updateSkillStage(1/60,[]);
    peak=Math.max(peak,mesh.count);
  }
  assert(!mesh.visible && peak>0 && peak<=SKILL_SHOW.light);
  console.log('同時発動',size,'箱の最大数',peak);
}
prep(null,'blast',0);
const area={x:1.8,z:0,r1:.4};
for(const id of cases)sign(id,null,0,3);
updateSkillStage(.18,[area]);
assert(mesh.count>0);
const m=new T.Matrix4(),v=new T.Vector3();
for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m);
  for(let j=0;j<8;j++){
    v.set((j&1)-.5,((j>>1)&1)-.5,((j>>2)&1)-.5).applyMatrix4(m);
    assert(Math.hypot(v.x-area.x,v.z-area.z)>=area.r1+SKILL_SHOW.warningMargin);
  }
}
