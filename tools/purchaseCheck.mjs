// 各品の入荷境界・不足・ちょうど・保存失敗・再起動を実際のセーブ経路で調べる。
import assert from 'node:assert/strict';
import { SAVE, loadSave, save, firstSkill, unlock, saveRescue, setCustom, calc } from '../game/build.js';
import { STOCK } from '../game/data/catalog.js';
import { STARTERS, STARTER_SKILLS } from '../game/data/starter.js';
import { GEAR } from '../game/data/gear.js';
import { SKILLS, CUSTOMS, SPECIALS } from '../game/data/kit.js';
import { trophies } from '../game/data/crown.js';
import { KING, relics } from '../game/data/legend.js';
import { loadGuide, reachRoll, recordFoe, beginGuideRun, finishGuideRun } from '../game/guideRecord.js';

const mem=new Map(), key='world-reroll.save.v1';
let fail=false,writes=0;
globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem(k,v){
  if(k===key && fail)throw new Error('書き込み不可');
  mem.set(k,v);writes++;
}};
globalThis.window={};globalThis.document={addEventListener(){}};
globalThis.addEventListener=()=>{};
const {canBuy,shopOf,shopStock}=await import('../game/base.js');
const all={...GEAR,...SKILLS,...CUSTOMS,...SPECIALS};
const initial=structuredClone(SAVE);
function reset(){
  mem.clear();mem.set(key,JSON.stringify(initial));loadSave();loadGuide(SAVE);beginGuideRun();
}
function onShelf(id){
  return shopStock(shopOf(id)).flatMap(([,ids])=>ids).filter(k=>k===id).length;
}
function refused(id){
  const before=structuredClone(SAVE), n=writes;
  assert.equal(unlock(id),false,id);
  assert.deepEqual(SAVE,before,id);assert.equal(writes,n,id);
}
let pairs=0,short=0,paid=0,limited=0;
for(const weapon of STARTERS) for(const skill of STARTER_SKILLS){
  reset();firstSkill(skill.id);SAVE.gear.weapon=weapon.id;save();
  for(let i=0;i<2;i++){
    loadSave();loadGuide(SAVE);calc();
    assert.equal(SAVE.gear.weapon,weapon.id);
    assert.deepEqual(SAVE.skills,[skill.id,null,null]);
    for(const {id} of STARTER_SKILLS){
      assert.equal(!!SAVE.own[id],skill.id===id);
      assert.equal(onShelf(id),1);
    }
    for(const id of ['sharp','quick','wall','swift'])assert(SAVE.own[id]);
  }
  pairs++;
}
for(const [id,d] of Object.entries(all)){
  reset();
  if(id==='shock')firstSkill('trail');
  if(SAVE.own[id]){refused(id);continue;}
  const cost=d.cost,roll=STOCK.get(id);
  assert(Object.keys(cost).length,id);
  if(roll>0){
    reachRoll(roll-1);
    SAVE.mats={...cost};
    assert.equal(onShelf(id),0,id);refused(id);
    reachRoll(roll);
  }else if(roll===undefined){
    reachRoll(999);
    assert.equal(onShelf(id),0,id);
    assert(relics.includes(id)||trophies.has(id),id);
    const boss=trophies.get(id)?.boss??KING;
    recordFoe(boss===KING?trophies.values().next().value.boss:KING);
    finishGuideRun({},true,0);
    assert.equal(onShelf(id),0,id);refused(id);
    recordFoe(boss);
    finishGuideRun({},true,0);
    limited++;
  }
  assert.equal(onShelf(id),1,id);
  for(const k of Object.keys(cost)){
    SAVE.mats={...cost,[k]:cost[k]-1};
    assert(!canBuy(id),id);refused(id);short++;
  }
  SAVE.mats={...cost,legacy:31};save();
  assert(canBuy(id),id);
  fail=true;refused(id);fail=false;
  assert(unlock(id),id);paid++;
  assert(!canBuy(id),id);refused(id);
  loadSave();loadGuide(SAVE);
  assert(SAVE.own[id],id);
  assert.equal(onShelf(id),1,id);
  assert.equal(SAVE.mats.legacy,31);
  for(const k in cost)assert.equal(SAVE.mats[k],0,id);
  SAVE.mats={...cost};refused(id);
}
reset();
for(const id of ['a1','unknown',null]){refused(id);assert(!canBuy(id));}
setCustom(1,'keen');setCustom(3,'shock');setCustom(-1,'sharp');setCustom(8,'sharp');
assert.deepEqual(SAVE.custom,Array(8).fill(null));
setCustom(0,'sharp');setCustom(3,'sharp');
assert.deepEqual(SAVE.custom,[null,null,null,'sharp',null,null,null,null]);
setCustom(3,null);assert.deepEqual(SAVE.custom,Array(8).fill(null));
SAVE.mats={leaf:5};
SAVE.pend={slots:1,bag:{leaf:7,prism:2}};
SAVE.last={bag:{},lost:{...SAVE.pend.bag},got:0};
save();
const report=SAVE.last, before=structuredClone(SAVE);
for(const ids of [[],['leaf','leaf'],['leaf','prism'],['other']])assert(!saveRescue(ids));
fail=true;assert(!saveRescue(['leaf']));fail=false;
assert.deepEqual(SAVE,before);
assert(saveRescue(['prism']));
assert.equal(SAVE.last,report);
assert(!saveRescue(['leaf']));
loadSave();
assert.equal(SAVE.pend,null);
assert.deepEqual(SAVE.mats,{leaf:5,prism:2});
assert.deepEqual(SAVE.last.lost,{leaf:7});
assert.deepEqual(SAVE.last.bag,{prism:2});
assert.equal(SAVE.last.got,2);
console.log({items:Object.keys(all).length,pairs,paid,limited,short});
