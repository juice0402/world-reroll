// node tools/guideCheck.mjs
import assert from 'node:assert/strict';
import { GUIDE, TITLES } from '../game/data/guide.js';
import { FOE_IDS } from '../game/data/foes.js';
import { BOSSES, RESO } from '../game/data/bosses.js';
import { RARITIES } from '../game/data/rare.js';
import { DIMS } from '../game/data/dims.js';
import * as g from '../game/guideRecord.js';

const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const save={mats:{leaf:4},last:{lost:{amber:1}}};
store.set('world-reroll.save.v1',JSON.stringify(save));
g.loadGuide(save);
assert.equal(g.progress('mats'),2);
assert.equal(g.progress('foes'),0);
assert.equal(GUIDE.foes.length,FOE_IDS.length);
assert.equal(GUIDE.mats.length,26);
const sources=new Map(Object.entries(BOSSES).map(([id,b])=>[b.mat,id]));
for (const b of Object.values(RESO)) sources.set(b.mat,b.foe);
const hidden=new Set([...sources.values(),...Object.keys(RARITIES)]);
assert.deepEqual(new Set(GUIDE.foes.filter(e=>e.mystery).map(e=>e.id)),hidden);
for (const e of GUIDE.mats) {
  assert(!e.mystery);
  assert.equal(e.source,sources.get(e.id),e.id);
}
for (const list of Object.values(GUIDE)) {
  assert.equal(new Set(list.map(e=>e.id)).size,list.length);
  for (const e of list) {
    assert(e.name && e.text && e.how && e.where.length,e.id);
    assert(!e.where.includes(DIMS.home.name));
  }
}
assert.equal(new Set(TITLES.map(t=>t.id)).size,TITLES.length);
assert(!g.wear('horn') && !g.wear('<script>'));
assert(g.wear('rookie'));
g.beginGuideRun(); g.recordFoe('chest'); g.finishGuideRun({prism:1},false,0);
assert.equal(g.recorded('foes','prism'),0);
assert.equal(g.recorded('mats','prism'),1);
assert(!g.wear('first'));
g.beginGuideRun(); g.recordFoe('bossBoar'); g.finishGuideRun({},false,1);
assert(g.wear('horn')); g.loadGuide(save);
assert.equal(g.equipped(),'horn');
assert(g.newTitles().includes('horn'));
g.markRead();
assert(!g.newTitles().length);
for (let n=0;n<5;n++) {
  g.beginGuideRun();
  for (const id of FOE_IDS) for (let i=0;i<10;i++) g.recordFoe(id);
  g.finishGuideRun(Object.fromEntries(GUIDE.mats.map(m=>[m.id,1])),true,20);
}
assert(g.titles().every(t=>t.open));
assert(g.wear(''));
assert.equal(store.get('world-reroll.save.v1'),JSON.stringify(save));
g.resetGuide(); assert.equal(store.size,1);
console.log('OK',GUIDE.foes.length,GUIDE.mats.length,TITLES.length);
