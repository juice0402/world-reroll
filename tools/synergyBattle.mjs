// 描画・音声を起動せずに実際の命中、状態異常と再発動の制限を検査。
globalThis.window={};
globalThis.addEventListener=()=>{};
globalThis.document={addEventListener};
const {ctx:c}=await import('../game/state.js');
const {SAVE:s,calc}=await import('../game/build.js');
c.P={pos:{x:0,z:0},max:100,aim:0};
c.R={phase:'practice',roll:0};
const {LINKS}=await import('../game/data/synergy.js');
const {emit,updProc,dmgFoe,initProc}=await import('../game/proc.js');
const {clearFoes,spawnFoe,updFoes,makeFoes}=await import('../game/enemies.js');
const {T}=await import('../engine/core.js');
c.scene=new T.Scene();makeFoes();

const check=(ok,label)=>{if(!ok)throw Error(label)};

function setup(skills,custom,acc){
  s.gear={weapon:'ironSword',armor:'cloth',acc};s.skills=skills;s.custom=custom;
  clearFoes(); c.B=calc(); initProc(); c.P.hp=c.P.max;c.P.bar=0;
  const e=spawnFoe('boar','grass',c.P.pos.x+1,c.P.pos.z);
  e.max=e.hp=1e6;updFoes(.01);e.y=e.drop=0;updProc(.01);return e;
}
const {techniques}=await import('../game/data/links/tune.js');
const mate={pos:{x:0,z:0},down:false};
c.formationMate=()=>mate;
for(const l of [...LINKS,...techniques]){
  s.special=l.special||'blast';
  const e=setup(l.special?[]:[l.skills[0]],[l.customs[0]],[l.acc[0],null]);
  const key='link_'+l.id, h=c.B.hooks.find(h=>h.src===key);
  check(h,key);
  const f=h.fx,d={e,amt:10,aid:1,crit:true,tags:['direct','crit'],origin:'atk'};
  if(f.need==='still')c.P.stillT=1;
  else if(f.need)e[f.need]=1;
  if(f.formation){
    c.pair=false;
    const trigger=()=>{for(let i=0;i<(f.every||1);i++)emit(f.ev,d,['sumHit','ultimate'].includes(f.ev)?1:0)};
    trigger(); check(!c.REP.fires[key],key+' solo');
    c.pair=true;
    mate.down=f.formation==='rescue';
    mate.pos.x=c.P.pos.x+(f.formation==='apart'?5:10);
    trigger();check(!c.REP.fires[key],key+' range');
    mate.pos.x=c.P.pos.x+(f.formation==='apart'?6:f.formation==='cover'?6:5);
    mate.down=!mate.down;trigger();check(!c.REP.fires[key],key+' down');
    mate.down=!mate.down;
  }
  if(f.ev==='move'){
    for(let i=0;i<20;i++){c.P.pos.x+=i%2?.5:-.5;updProc(.05)}
  }else{
    for(let i=0;i<2*(f.every||1);i++)emit(f.ev,d,['sumHit','ultimate'].includes(f.ev)?1:0);
  }
  check(c.REP.fires[key]===1&&c.REP.capped===0,key+' '+JSON.stringify(c.REP));
}
s.special="blast";c.pair=false;
// 召喚命中で回復しつつ毒を撒き、続く通常攻撃で爆発。元の毒は毎回召喚獣が付ける。
const e=setup(['callPen','venomNeedle','spiritEcho'],['pack','plague','spiritUp'],['bellCharm','venomFang']);
c.P.hp=50;
dmgFoe(e,1,{src:'summonPen',depth:1,summon:1,origin:'atk'});
check(c.P.hp>50&&e.psn>0&&c.REP.fires.link_flock&&c.REP.fires.link_nest,'summon');
dmgFoe(e,1,{src:'ironSword',depth:0,origin:'atk'});
check(c.REP.dmg.link_spore>0&&!c.REP.capped,'spore');
c.t+=4;updProc(.01);
dmgFoe(e,1,{src:'summonPen',depth:1,summon:1,origin:'atk'});
check(c.REP.fires.link_flock===2 && c.REP.fires.link_nest===2,'cooldown');
console.log('連携の発動と再発動制限、召喚→毒→爆発 OK');
// 装飾1枠を空け、既存スキル・一枠・ペアを同じ召喚命中から成立させる。
s.special='march'; c.pair=true; mate.down=false;
mate.pos.x=c.P.pos.x;mate.pos.z=c.P.pos.z;
const target=setup(['callPen'],['pack','spiritUp'],['bellCharm',null]);
dmgFoe(target,1,{src:'summonPen',depth:1,summon:1,origin:'atk'});
for(const id of ['flock','packIce','chorus'])check(c.REP.fires['link_'+id]===1,id);
check(target.frz>0&&target.psn>0&&!c.REP.capped,'triple');
console.log('こぺんの三連携・毒と凍結の同時付与 OK');
