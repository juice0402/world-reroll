// node tools/releaseSoak.mjs — 実データを使わない大口所持・振り直し・救済の反復。
import assert from 'node:assert/strict';
import { SAVE, KEY, calc, save, loadSave, pointsLeft, pointCap, pointsAll, saveRescue, unlock } from '../game/build.js';
import { snapshot, restorePreset } from '../game/preset.js';
import { GUIDE } from '../game/data/guide.js';
import { key, loadGuide, titles, progress, beginGuideRun, finishGuideRun } from '../game/guideRecord.js';
import { GEAR } from '../game/data/gear.js';
import { CUSTOMS, SKILLS, SPECIALS } from '../game/data/kit.js';
import { NODES, prune } from '../game/data/tree.js';
const all=Object.keys({...GEAR,...CUSTOMS,...SKILLS,...SPECIALS});
const book=group=>Object.fromEntries(GUIDE[group].map(({id})=>[id,50000]));
let fail;
const store=new Map();
globalThis.localStorage={
  getItem:k=>store.get(k)??null,
  setItem(k,v){if(fail===k)throw Error('full');store.set(k,v)}
};
const seed={...SAVE,exp:1e8,unlock:500,mats:book('mats'),own:Object.fromEntries(all.map(id=>[id,1]))};
store.set(KEY,JSON.stringify(seed));
store.set(key,JSON.stringify({foes:book('foes'),mats:book('mats'),distance:500,roll:500,returns:10000,best:50000}));
loadSave();loadGuide(SAVE);
assert.equal(pointsAll(),pointCap());
for(const g of ['foes','mats'])assert.equal(progress(g),GUIDE[g].length);
assert(titles().every(t=>t.open));
for(const id of all)assert.equal(unlock(id),false);
const weapons=Object.keys(GEAR).filter(k=>GEAR[k].slot==='weapon');
const presets=[0,1,2].map(i=>{
  const tree=prune(Object.fromEntries(Object.keys(NODES).filter(k=>i===0||!k.startsWith(i===1?'a':'d')).map(k=>[k,1])),pointsAll());
  return snapshot({...SAVE,tree,gear:{...SAVE.gear,weapon:weapons[i]}});
});
SAVE.presets=structuredClone(presets);
const mats={...seed.mats};
for(let i=0;i<1000;i++){
  const slot=i%3;
  SAVE.tree={};
  assert.equal(restorePreset(SAVE,slot,0),'pPts');
  assert.deepEqual(SAVE.tree,{});
  assert.equal(restorePreset(SAVE,slot,pointsAll()),undefined);
  assert.deepEqual(snapshot(SAVE),presets[slot]);
  assert(pointsLeft()>=0);
  const stats=calc().S;
  assert(Object.values(stats).every(v=>typeof v!=='number'||Number.isFinite(v)));
  SAVE.pend={bag:{leaf:7,gleaf:9},slots:1};
  SAVE.last={ok:false,bag:{},lost:{...SAVE.pend.bag},went:3};
  beginGuideRun();finishGuideRun(SAVE.pend.bag,false,3);
  save();
  const before=store.get(KEY);
  const id=i%2?'leaf':'gleaf';
  fail=KEY;
  assert.equal(saveRescue([id]),false);
  assert.equal(store.get(KEY),before);
  fail=null;
  loadSave();
  assert.equal(saveRescue([]),false);
  assert.equal(saveRescue([id,id]),false);
  assert(saveRescue([id]));
  assert.equal(saveRescue([id]),false);
  mats[id]=(mats[id]||0)+(id==='leaf'?7:9);
  loadSave();
  assert.deepEqual(SAVE.mats,mats);
  assert.deepEqual(SAVE.presets,presets);
  assert.deepEqual(SAVE.own,seed.own);
  assert.equal(SAVE.exp,seed.exp);
}
console.log('OK',all.length,'items',titles().length,'titles',progress('foes'),'foes',progress('mats'),'materials; 1000 reloads + reassign + quota + retry + duplicate');
