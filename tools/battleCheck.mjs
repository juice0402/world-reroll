// node tools/battleCheck.mjs — 片側の全歩行マスから境界に戻れること
import assert from 'node:assert/strict';
import { DIMS } from '../game/data/dims.js';
import { COURSES } from '../game/data/battleCourse.js';
import { TUNE } from '../game/data/tune.js';
import { buildSide } from '../game/terrain.js';

assert.deepEqual(Object.keys(COURSES).sort(), Object.keys(DIMS).sort());
let total = 0;
for (const dim of Object.keys(DIMS)) for (const i of [0,1]) {
  for (const [W,H,seed,res] of [[20,24,3,1],[TUNE.fieldW,TUNE.fieldH,7,3],[48,72,55,1],[32,48,98,2]]) {
    const split = Array.from({length:H}, (_,z) => W/2 + Math.round(2*Math.sin(z*.4+seed)));
    const { blocked, B } = buildSide(i,dim,seed,W,H,split,res);
    assert.ok(B.every(Number.isFinite));
    if (seed===3) assert.deepEqual(buildSide(i,dim,seed,W,H,split,res).B,B);
    const q = [], seen = new Set();
    for (let z = 0; z < H; z++) for (const d of [0,1]) {
      const k = z*W + split[z] + (i ? d : -1-d);
      if (Math.abs(z-H/2) < H*.3) assert.equal(blocked[k],0,dim);
      if (!blocked[k] && Math.abs(z-H/2)<H*.3) { q.push(k); seen.add(k); }
    }
    for (const k of q) for (const d of [1,-1,W,-W]) {
      if (d===1 && k%W===W-1 || d===-1 && k%W===0) continue;
      if (blocked[k+d]===0 && !seen.has(k+d)) { seen.add(k+d); q.push(k+d); }
    }
    assert.equal(seen.size,blocked.filter(k=>!k).length,dim);
    total++;
  }
}
console.log('コース点検 OK',total);
