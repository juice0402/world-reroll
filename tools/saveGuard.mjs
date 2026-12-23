// node tools/saveGuard.mjs
import assert from 'node:assert/strict';
import { KEY, SAVE, loadSave, save, saveRescue } from '../game/build.js';
import { key, loadGuide, reachRoll } from '../game/guideRecord.js';
import { retryRecords } from '../game/saveFix.js';

const store=new Map();
let full=false, denied=false;
globalThis.localStorage={
  getItem(k) { if (denied) throw Error('denied'); return store.get(k)??null; },
  setItem(k,v) { if (full) throw Error('full'); store.set(k,v); }
};
for (const raw of ['{','null','','{"v":2,"exp":9000}']) {
  store.set(KEY,raw);
  loadSave();
  assert.equal(save(),false);
  retryRecords();
  assert.equal(store.get(KEY),raw);
}
denied=true;
loadSave();
denied=false;
assert.equal(save(),false);
store.clear();
loadSave();
save();
store.set(key,'{');
loadGuide(SAVE);
reachRoll(100);
assert.equal(store.get(key),'{');
SAVE.pend={bag:{leaf:7},slots:1};
save();
full=true;
assert.equal(saveRescue(['leaf']),false);
full=false;
retryRecords();
assert.equal(JSON.parse(store.get(KEY)).pend.bag.leaf,7);
assert.equal(saveRescue(['leaf']),true);
assert.equal(saveRescue(['leaf']),false);
assert.equal(SAVE.mats.leaf,7);
full=true;
SAVE.mats.leaf+=4;
assert.equal(save(),false);
SAVE.mats.leaf+=2;
assert.equal(retryRecords(),false);
full=false;
assert.ok(retryRecords() && retryRecords());
assert.equal(JSON.parse(store.get(KEY)).mats.leaf,13);
full=true;
SAVE.exp+=100;
save();
full=false;
const before=store.get(KEY);
store.set(key,'{}'); // 別タブが更新した図鑑も照合
assert.equal(retryRecords(),false);
assert.equal(store.get(KEY),before);
console.log('OK 原本保護・保存拒否・持ち帰り・再試行・別タブ');
