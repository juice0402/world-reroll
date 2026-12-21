// storage通知が来る前・バックグラウンド復帰直後にも、2つの保存先を検証する。
import assert from 'node:assert/strict';
import { KEY, SAVE, loadSave, save, unlock, saveRescue, dataOf } from '../game/build.js';
import { key, loadGuide, reachRoll, notSaved } from '../game/guideRecord.js';

const disk=new Map(), initial=structuredClone(SAVE);
let failedRead, failedWrite;
globalThis.localStorage={
  getItem(k) {
    if(k===failedRead) throw Error('読込不可');
    return disk.get(k)??null;
  },
  setItem(k,v) {
    if(k===failedWrite) throw Error('保存不可');
    disk.set(k,v);
  },
};
const cost=dataOf('ironSpear').cost;
function boot(){
  loadSave();
  loadGuide(SAVE);
}
function reset(){
  disk.clear();
  disk.set(KEY,JSON.stringify({...initial,mats:cost}));
  disk.set(key,JSON.stringify({roll:0}));
  boot();
}
function buy(){
  assert(!unlock('ironSpear'));
  assert(!SAVE.own.ironSpear);
  assert.deepEqual(SAVE.mats,cost);
}
function keep(){
  SAVE.pend={bag:{leaf:7},slots:1};
  assert(!saveRescue(['leaf']));
  assert.equal(SAVE.pend.bag.leaf,7);
  assert.deepEqual(SAVE.mats,cost);
}
let cases=0;
for(const k of [KEY,key]) for(const update of ['changed','removed','readFailed']){
  for(const action of [buy,keep,()=>assert.equal(save(),false),()=>{reachRoll(30);assert(notSaved());}]){
    reset();
    if(update==='readFailed'){
      failedRead=k; boot(); failedRead=null;
    } else if(update==='removed') disk.delete(k);
    else disk.set(k,JSON.stringify({...JSON.parse(disk.get(k)),[k===KEY?'unlock':'roll']:10}));
    const before=new Map(disk);
    action();
    assert.deepEqual(disk,before,k+' '+update);
    cases++;
  }
}
// 容量不足は別画面による更新とは違い、その場で再試行できる。
reset();
failedWrite=KEY; buy(); failedWrite=null;
assert(unlock('ironSpear') && !unlock('ironSpear'));
failedWrite=key; reachRoll(11); assert(notSaved());
failedWrite=null; reachRoll(12); assert(!notSaved());
boot();
assert(SAVE.own.ironSpear && Object.keys(cost).every(k=>SAVE.mats[k]===0));
assert.equal(JSON.parse(disk.get(key)).roll,12);
console.log('保存直前の再照合',cases,'条件・購入と図鑑の再試行 OK');
