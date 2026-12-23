// 帰還の前半・後半を個別に止める。容量以外の書込拒否と他画面の更新も確認。
import assert from 'node:assert/strict';
import { KEY, SAVE, loadSave, save } from '../game/build.js';
import { key, beginGuideRun, loadGuide, finishGuideRun, notSaved, markRead } from '../game/guideRecord.js';
import { retryRecords } from '../game/saveFix.js';

const disk=new Map();
let denied;
globalThis.localStorage={
  getItem:k=>disk.get(k)??null,
  setItem(k,v){ if(k===denied) throw Error('denied'); disk.set(k,v); },
  removeItem:k=>disk.delete(k)
};
loadSave();loadGuide(SAVE);
SAVE.mats.leaf=50000;
save();
const read=k=>JSON.parse(disk.get(k));
for(let i=0;i<1000;i++) {
  beginGuideRun();
  const old=[disk.get(KEY),disk.get(key)];
  SAVE.mats.leaf+=7;
  finishGuideRun({leaf:7},true,3);
  SAVE.last={ok:true,bag:{leaf:7},went:3};
  denied=i%2?key:KEY;
  assert.equal(save(),false);
  markRead();
  assert.equal(retryRecords(),false);
  assert.deepEqual([disk.get(KEY),disk.get(key)],old);
  denied=null;
  assert.ok(retryRecords() && retryRecords() && !notSaved());
  assert.equal(read(KEY).mats.leaf,50000+7*(i+1));
  assert.equal(read(key).returns,i+1);
}
beginGuideRun();finishGuideRun({leaf:7},true,3);SAVE.mats.leaf+=7;
denied=KEY;assert.equal(save(),false);denied=null;
const foreign=JSON.stringify({...read(key),returns:1234});
disk.set(key,foreign);
assert.equal(retryRecords(),false);
assert.equal(disk.get(key),foreign);
assert.equal(read(KEY).mats.leaf,57000);
console.log('OK 本体と図鑑の失敗を交互に1000回、再試行・別タブの更新');
