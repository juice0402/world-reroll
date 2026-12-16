// node tools/rareCheck.mjs
import assert from 'node:assert/strict';
import { DIMS, DIM_IDS } from '../game/data/dims.js';
import { FOES, foeFrames } from '../game/data/foes.js';
import { RARE } from '../game/data/tune.js';
import { RARITIES, rarePick, tier } from '../game/data/rare.js';
import { GUIDE } from '../game/data/guide.js';
import * as g from '../game/guideRecord.js';

const zero=()=>0;
assert.equal(Object.keys(RARITIES).length,10);
for (const d of DIM_IDS) {
  assert.equal(rarePick(d,d,2,zero),null);
  assert.equal(rarePick(d,'star',1,zero),null);
  assert.equal(rarePick(d,'star',2,()=>RARE.native),null);
  assert.equal(tier(rarePick(d,'star',2,zero)),1);
}
for (const [id,[,ds]] of Object.entries(RARITIES)) {
  const def=FOES[id];
  assert.equal(def.rareRank,tier(id));
  assert(def.hp>0 && def.spd>0);
  for (const frame of foeFrames(def)) {
    assert(frame.length<=32,id);
    assert(frame.every(b=>b.slice(0,6).every(Number.isFinite)));
  }
  for (const d of ds) {
    const other=ds.find(x=>x!==d) || 'star';
    assert.equal(rarePick(d,other,2,zero),id);
    assert(GUIDE.foes.find(x=>x.id===id).where.includes(DIMS[d].name));
    if (ds.length===2) assert.notEqual(rarePick(d,'star',2,zero),id);
  }
}
assert.equal(rarePick('garden','star',2,()=>.99),'lantern');
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
g.loadGuide({mats:{}});
g.beginGuideRun();
for (const row of GUIDE.foes) if (!tier(row.id)) g.recordFoe(row.id);
g.finishGuideRun(Object.fromEntries(GUIDE.mats.map(m=>[m.id,1])),true,5);
assert(g.wear('archive'));
assert(!g.wear('rareHunter'));
g.beginGuideRun();
for (const id of ['lantern','kilnFox','dawnBoar']) g.recordFoe(id);
g.finishGuideRun({},true,6);
assert(g.wear('rareHunter') && g.wear('keeper') && g.wear('archive'));
console.log('希少種10体・組み合わせ・模型・称号の引き継ぎ OK');
