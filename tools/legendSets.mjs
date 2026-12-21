// 画面を開かずに、実際の模型・姿勢・自動攻撃・召喚・当たりを確認する。
import assert from 'node:assert/strict';
globalThis.window={};
globalThis.addEventListener=()=>{};
const noop=()=>{};
const disk=new Map();
globalThis.localStorage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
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
const {snapshot,restorePreset,preview}=await import('../game/preset.js');
const {fixSave}=await import('../game/saveFix.js');
const {stars}=await import('../game/data/legendSets.js');
const {starEffects,resonance,starLines}=await import('../game/legendLink.js');
const {GEAR}=await import('../game/data/gear.js');
const {SKILLS,CUSTOMS}=await import('../game/data/kit.js');
const {STAR_POWER,STAR_STEP}=await import('../game/data/tune.js');
const {relics,KING}=await import('../game/data/legend.js');
const {availableGear,recordFoe}=await import('../game/guideRecord.js');
const {unlock}=await import('../game/build.js');
const {emit}=await import('../game/proc.js');
const {buildPenguin,dress}=await import('../game/penguin.js');
const {posePenguin}=await import('../game/poses.js');
const {clearBits,bitCount}=await import('../game/bits.js');
const {clearFx3d}=await import('../game/fx3d.js');
const {seamBloom,meeting}=await import('../game/seamBloom.js');
const pg=buildPenguin(false),first=structuredClone(s);
s.presets=[];
for(let i=0;i<3;i++){
  s.gear={weapon:relics[i],armor:i?'cloth':null,acc:['bellCharm','luckyCharm']};
  s.skills=['shock','callPen','mend'];
  s.special='gale';s.custom=['sharp','quick','split','chill','pack','leech','heavy','pierce'];
  s.tree={a1:1,a2:1,d1:1};
  for(const id of [s.gear.weapon,...s.gear.acc,...s.skills,...s.custom,s.special])s.own[id]=1;
  s.presets.push(snapshot(s));
}
const saved=fixSave(JSON.parse(JSON.stringify(s)),first);
assert.deepEqual(saved.presets,s.presets);
for(let i=0;i<3;i++){
  const p=saved.presets[i],before=snapshot(saved);
  assert.equal(restorePreset(saved,i,2),'pPts');assert.deepEqual(snapshot(saved),before);
  delete saved.own.gale;assert.equal(restorePreset(saved,i,3),'pLocked');saved.own.gale=1;
  assert.equal(restorePreset(saved,i,3),undefined);assert.deepEqual(snapshot(saved),p);
  saved.custom[0]=null;saved.gear.acc[0]=null;delete saved.tree.a1;
  assert.deepEqual(p,s.presets[i]);assert(!preview(p,x=>x).includes('undefined'));
}
Object.assign(s,first);
assert.equal(relics.length,28);
for(const id of relics)assert(!availableGear(id,s));
recordFoe(KING);
Math.random=()=>.5;
for(const id of relics){
  assert(availableGear(id,s));assert(!unlock(id));s.mats.starHeart=1;
  assert(unlock(id));assert(!unlock(id));assert.equal(s.mats.starHeart,0);
  assert(JSON.parse(disk.get('world-reroll.save.v1')).own[id]);
  const [,,,skill,stone,acc]=stars[id];
  assert(SKILLS[skill]&&CUSTOMS[stone]&&GEAR[acc].slot==='acc',id);
  const clean=JSON.stringify(STAR_POWER[id]);
  s.gear={weapon:id,armor:'cloth',acc:[null,null]};s.custom=[null,null,null,null,stone];s.skills=[];
  assert.equal(resonance(id,s).count,0);
  for(let mask=0;mask<8;mask++){
    s.skills=mask&1?[skill]:[];s.custom=mask&2?[stone]:[];s.gear.acc=[mask&4?acc:null,null];
    const n=[1,2,4].filter(m=>mask&m).length;
    assert.equal(resonance(id,s).count,n);
    const fx=starEffects(id,s),base=GEAR[id].fx.find(f=>f.t==='on').act;
    const key=base.do==='summon'?'sec':'pow';
    assert.equal(fx.find(f=>f.t==='on').act[key],Math.round(base[key]*STAR_STEP**n*10)/10);
    assert(!/undefined|NaN/.test(starLines(id,s).join('')),id);
    c.B=calc();assert.deepEqual(c.B.hooks.filter(h=>h.src===id).map(h=>h.fx),fx.filter(f=>f.t==='on'));
    assert.equal(fx.length,GEAR[id].fx.length+Number(n===3));
  }
  assert.equal(JSON.stringify(STAR_POWER[id]),clean);
  dress(pg,s.gear);posePenguin(pg,{t:1,sw:.5,dt:1/60});pg.g.updateMatrixWorld(true);
  pg.g.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),id));
  F.sides=[0,1].map(()=>({dim:'grass',state:'ok',blocked:new Uint8Array(F.W*F.H)}));
  c.P={pos:{x:0,z:0},aim:0,atkT:0,hp:55,max:100,bar:0,spW:0};
  c.t=0;clearFoes();clearCombat();clearSummons();clearFx3d();clearBits();initProc();
  const e=spawnFoe('boar','grass',0,1);updFoes(.01);e.hp=e.max=1e6;e.y=e.drop=0;
  // 連携条件が成立した戦闘で通常・追加の各フックを個別に検査。
  for(const {fx} of c.B.hooks.filter(h=>h.src===id)){
    initProc();updProc(.01);c.t+=10;
    e.frz=e.psn=e.brn=1;c.P.stillT=1;
    const d={e,tags:['direct'],crit:true,amt:10};
    if(fx.ev==='move')for(let j=0;j<fx.every;j++){c.P.pos.x=j%2?0:1;updProc(.01);}
    else if(fx.ev==='tick')updProc(fx.every);
    else for(let j=0;j<(fx.every||1);j++)emit(fx.ev,d);
    assert(c.REP.fires[id],id+' '+fx.ev);
  }
  c.P.pos.x=0;
  for(let f=0;f<300;f++){c.t+=1/60;updProc(1/60);updCombat(1/60);updSummons(1/60);}
  assert(e.hp<e.max&&Number.isFinite(e.hp),id);assert.equal(c.REP.capped,0,id);
}
assert.equal(meeting('snow','volcano'),'steam');assert.equal(meeting('volcano','snow'),'steam');
c.R.phase='hunt';clearBits();F.sides[0].dim='volcano';F.sides[1].dim='snow';
F.sides[1].state='build';seamBloom();assert.equal(bitCount(),0);
F.sides[1].state='ok';seamBloom();const n=bitCount();assert(n>0);
seamBloom();assert.equal(bitCount(),n);
F.sides[0]={...F.sides[0]};seamBloom();assert.equal(bitCount(),2*n);
console.log('3枠の保存と復元、星装備28本×8通り、実打、境界の再生成 OK');
const {drawFestival}=await import('../game/festivalView.js');
const {updFestival,clearFestival}=await import('../game/festival.js');
// 実際の拾得、描画命令、軽量時の間引きと失効を同じ時計で点検。
const labels=[];
Object.assign(paint,{setTransform:noop,clearRect:noop,moveTo:noop,save:noop,restore:noop,
  translate:noop,fillText(text){labels.push([text,this.fillStyle]);}});
const canvas={getContext:()=>paint,style:{},setAttribute:noop};
globalThis.devicePixelRatio=1;
document.createElement=()=>canvas;
document.querySelector=()=>({getBoundingClientRect:()=>({left:0,width:100,bottom:10,top:5})});
document.getElementById=()=>({hidden:true});
c.stageEl={after:noop};c.cam={v:{w:390,h:844},project:v=>[195+v.x*25,400-v.y*25]};
c.P.g=pg.g;c.P.hp=50;c.R={phase:'hunt',roll:1,base:1,gauge:0};
updFestival(.01);
const f=c.fest;
f.ids=[];f.dropChest=false;f.nextPower=Infinity;
const pick=id=>{f.ground.push({id,x:0,z:0,t:1});updFestival(.01);drawFestival();};
pick('rain');
assert(c.P.hp>50);assert(labels.some(([t,col])=>t==='10秒'&&col==='#82ffad'));
const aura=c.scene.children.at(-1);
assert.equal(aura.count,4);
pick('rapid');assert.equal(aura.count,8);
pick('power');assert.equal(aura.count,8);
assert.deepEqual(Object.keys(f.hudSlots),['rain','rapid','power']);
assert.deepEqual(f.notices.map(o=>o.text),['再生','加速','剛力']);
for(let i=0;i<53;i++)updFestival(1/60);
labels.length=0;drawFestival();
assert.deepEqual(labels.map(l=>l[0]),['10秒','10秒','10秒','再生','加速','剛力']);
pick('rain');assert.equal(f.active.rain,10);assert(f.active.power<10);
assert.equal(Object.keys(f.hudSlots).length,3);
assert.equal(f.notices.length,4);
c.lite=true;drawFestival();assert(!aura.visible);
c.lite=false;drawFestival();assert(aura.visible);
for(let i=0;i<620;i++)updFestival(1/60);
drawFestival();assert(!aura.visible&&canvas.hidden);
clearFestival();assert.equal(c.fest,null);
console.log('強化の緑表示、再生、重複、軽量表示、終了時の消去 OK');

const {timers,floatPickups,announce}=await import('../game/festivalHud.js');
const {EVENTS}=await import('../game/data/festival.js');
const ids=Object.keys(EVENTS);
const hud={t:0,active:Object.fromEntries(ids.map(k=>[k,k==='phoenix'?Infinity:.01]))};
for(const width of [320,390,768]){
  labels.length=0;timers(paint,hud,ids,width,90,false);
  assert.equal(labels.length,ids.length);
  assert.equal(labels.filter(([t])=>t==='1回').length,1);
  assert.equal(labels.filter(([t])=>t==='1秒').length,ids.length-1);
  const rows=new Map();
  for(const {x,row} of Object.values(hud.hudSlots)){
    assert(x>=16&&x<=width-16);
    if(rows.has(row))assert(x-rows.get(row)>=32);
    rows.set(row,x);
  }
}
timers(paint,hud,['rain','rapid','power'],390,70,false);
hud.t+=.04;timers(paint,hud,['rapid','power'],390,70,false);
assert(hud.hudSlots.rapid.x<195&&hud.hudSlots.rapid.x>177);
hud.t+=1;timers(paint,hud,['rapid','power'],390,70,false);
assert.equal(Math.round(hud.hudSlots.rapid.x),177);
for(let j=0;j<20;j++)announce(hud,'rain','再生');
assert.equal(hud.notices.reduce((n,o)=>n+o.n,0),20);
const ys=[];
paint.fillText=(_,x,y)=>ys.push(y);
for(const quiet of [true,false])for(let frame=0;frame<360;frame++){
  ys.length=0;hud.t=1.04+frame/60;
  floatPickups(paint,hud,160,400,320,640,90,quiet);
  assert(ys.length<=3);
  for(let i=1;i<ys.length;i++)assert(ys[i]-ys[i-1]>=19);
}
console.log('24種の秒数と加護、3画面幅、中央寄せ、連続20件の拾得表示 OK');
