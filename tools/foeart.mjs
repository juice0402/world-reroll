// node tools/foeart.mjs：世界ごとの色、全7こま、ボスの姿を確認
import assert from 'node:assert/strict';
import { FOES, foeFrames } from '../game/data/foes.js';
import { DIMS } from '../game/data/dims.js';
import { BOSSES, RESO } from '../game/data/bosses.js';

const big = [...Object.keys(BOSSES), ...Object.values(RESO).map(o => o.foe)];
assert.equal(new Set(big).size, 13);
for (const [key,d] of Object.entries(FOES)) {
  for (const frame of foeFrames(d)) {
    assert(frame.length, key);
    for (const box of frame) {
      assert(box.slice(0,6).every(Number.isFinite) && box.slice(0,3).every(n=>n>0), key);
      const c = box[6];
      for (const dim of Object.values(DIMS)) {
        const pal = dim.foe?.[key] || d.pal;
        assert(Number.isInteger(typeof c==='string' ? pal?.[c] : c), key+' '+c);
      }
    }
  }
}
for (const k of big) {
  const d = FOES[k];
  assert(d.boss && d.artScale > 1, k);
  assert(foeFrames(d).every(parts => parts.length >= 15), k);
}
for (const k of ['shooter','slime','bee','owlMage','fireSpirit','crystalSprite']) {
  const [a,b] = foeFrames(FOES[k]);
  assert.notDeepEqual(a,b,k);
}
console.log('通常敵の動き・裏ボスを含む大型13体・全こまの形と色 OK');
