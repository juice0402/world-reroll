// 帰還の各書込直後の保存内容だけを引き継ぎ、毎回新しいモジュールで起動する。
import assert from 'node:assert/strict';
import { KEY, SAVE, loadSave, save } from '../game/build.js';
import { key, loadGuide, beginGuideRun, finishGuideRun, resetGuide } from '../game/guideRecord.js';

let disk=new Map(), cuts=[], denied, seq=0;
const backup='world-reroll.backup.v1', journal='world-reroll.return.v1';
globalThis.localStorage={
  getItem:k=>disk.get(k)??null,
  setItem(k,v) {
    if (k===denied) throw Error('denied');
    disk.set(k,v);
    cuts.push([k,new Map(disk)]);
  },
  removeItem(k){ disk.delete(k); cuts.push([k,new Map(disk)]); }
};
loadSave(); loadGuide(SAVE);
SAVE.mats.leaf=10; save();
beginGuideRun();
cuts=[];
SAVE.mats.leaf+=7;
finishGuideRun({leaf:7},true,3);
save();
const complete=new Map(disk), stages=cuts;
cuts=[];
assert.ok(complete.has(backup));
assert.equal(complete.has(journal),false);
async function boot(state) {
  disk=new Map(state);
  const fresh=await import('../game/saveFix.js?reload='+ ++seq);
  return [JSON.parse(fresh.readRecord(KEY))?.mats?.leaf,JSON.parse(fresh.readRecord(key))?.returns];
}
assert.deepEqual(stages.slice(0,3).map(s=>s[0]),[journal,KEY,key]);
for (const [k,state] of stages) {
  const expected=k===journal && state.has(k) ? [10,0] : [17,1];
  assert.deepEqual(await boot(state),expected);
  assert.deepEqual(await boot(disk),expected);
}
const half=stages[1][1];
denied=key;
await assert.rejects(boot(half),/denied/);
assert.ok(disk.has(journal));
denied=null;
assert.deepEqual(await boot(disk),[17,1]);
const other=new Map(half);
other.set(key,JSON.stringify({...JSON.parse(other.get(key)),returns:9}));
assert.deepEqual(await boot(other),[17,9]);
for (const k of [KEY,key]) {
  for (const bad of [null,'{"truncated":']) {
    const state=new Map(complete);
    if (bad===null) state.delete(k); else state.set(k,bad);
    assert.deepEqual(await boot(state),[17,1]);
    if (bad!==null) assert.equal(JSON.parse(disk.get('world-reroll.damaged.v1')).bad,bad);
  }
}
const future=new Map(complete);
future.set(KEY,'{"v":2}');
assert.deepEqual(await boot(future),[undefined,1]);
assert.equal(disk.get(KEY),'{"v":2}');
const broken=new Map(complete);
broken.set(backup,'{');
broken.delete(KEY);
assert.deepEqual(await boot(broken),[undefined,1]);
disk=new Map(complete);
disk.delete(KEY); resetGuide();
assert.deepEqual(await boot(disk),[undefined,undefined]);
assert.ok(!disk.has(backup));
console.log('OK 帰還中断・再起動2回・復旧拒否・別タブ・片方欠落と破損・未知版・初期化');
// 補助領域が本体の保存を邪魔しないこと。容量が戻れば次の保存で予備も作り直す。
disk=new Map(complete);
const store=localStorage.setItem;
localStorage.setItem=(k,v)=>{
  if (k===backup || (k===KEY && disk.has(backup))) throw new DOMException('full','QuotaExceededError');
  store(k,v);
};
SAVE.mats.leaf++;
assert.notEqual(save(),false);
assert.equal(JSON.parse(disk.get(KEY)).mats.leaf,18);
localStorage.setItem=store;
SAVE.mats.leaf++;
save();
assert.ok(disk.has(backup));
disk.delete(KEY);
assert.deepEqual(await boot(disk),[19,1]);
console.log('OK 容量不足で本体を優先・空きが戻った後の予備再作成');
