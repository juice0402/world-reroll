import assert from 'node:assert/strict';
import {TREE,NODES,allowed,prune,duet,crowns} from '../game/data/tree.js';
import {ICON_OF} from '../game/data/iconmodels.js';
import {SAVE,calc,collect,expFor,expNext,pointsAll,pointCap,pointsUsed} from '../game/build.js';
import {snapshot,restorePreset} from '../game/preset.js';
import {fixSave} from '../game/saveFix.js';
const all=Object.values(NODES);
assert.deepEqual([all.length,all.filter(n=>n.special).length,all.filter(n=>n.crown).length],[120,36,12]);
assert.equal(pointCap(),50);
assert.equal(expFor(12),960);
for(let k=1;k<=pointCap();k++){
  SAVE.exp=expFor(k)-1;
  assert.equal(pointsAll(),k-1);
  assert.equal(expNext(),1);
  SAVE.exp++;
  assert.equal(pointsAll(),k);
}
assert.equal(expNext(),0);
const finals=[];
for(const p of TREE){
  assert.equal(p.nodes.length,20);
  const t={};
  for(const n of p.nodes){
    assert.ok(ICON_OF[n.icon]&&n.name,n.id);
    if(n.crown){
      const route={};
      for(let m=n;m;m=NODES[m.prev[0]])route[m.id]=1;
      assert.deepEqual(prune(route),route);
      finals.push(route);
      continue;
    }
    assert.ok(allowed(n,t));
    t[n.id]=1;
  }
  for(const start of [4,12]){
    const copy={...t};
    delete copy[p.nodes[start+1].id];
    assert.deepEqual(prune(copy),copy);
    delete copy[p.nodes[start+2].id];
    assert.ok(!prune(copy)[p.nodes[start+3].id]);
  }
  SAVE.tree=t;
  assert.ok(Object.values(calc().S).every(Number.isFinite));
}
let count=0;
const combos=new Set();
for(const [i,f] of finals.entries())for(const g of finals.slice(i+1)){
  SAVE.tree={...f,...g};
  if(crowns(f)[0]===crowns(g)[0]){
    assert.equal(crowns(prune(SAVE.tree)).length,1);
    continue;
  }
  assert.equal(pointsUsed(),26);
  assert.deepEqual(prune(SAVE.tree),SAVE.tree);
  const [bonus]=collect().filter(q=>q.src==='treeDuet');
  assert.deepEqual(bonus.fx,duet(SAVE.tree).fx[0]);
  combos.add(duet(SAVE.tree).name);
  SAVE.presets=[snapshot(SAVE),snapshot(SAVE),snapshot(SAVE)];
  const fixed=fixSave(SAVE,structuredClone(SAVE));
  for(let index=0;index<3;index++){
    fixed.tree={};
    assert.equal(restorePreset(fixed,index,25),'pPts');
    assert.equal(restorePreset(fixed,index,26),undefined);
    assert.deepEqual(fixed.tree,SAVE.tree);
  }
  count++;
}
assert.deepEqual([count,combos.size],[60,15]);
assert.equal(crowns(prune({...finals[0],...finals[2],...finals[4]})).length,2);
assert.deepEqual(prune({a2:1,broken:1}),{});
console.log('120点・全60組と共鳴15種・保存3枠・全50段階 OK');
