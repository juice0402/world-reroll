// 出撃時の一括生成とリロール時の分割生成は同じ形。途中帰還でも地形を残さない。
import assert from 'node:assert/strict';
import { T } from '../engine/core.js';
import { ctx } from '../game/state.js';
import { DIMS } from '../game/data/dims.js';
import { TUNE } from '../game/data/tune.js';
import { F, initField, warnSide, collapseSide, rebuildSide, updField, clearField } from '../game/field.js';

ctx.scene = new T.Scene();
function verify(s) {
  assert.equal(s.state,'ok');
  assert.equal(s.G,null);
  assert.ok(s.st.visible && !s.im.visible);
  for (const mesh of s.st.children) {
    const geo = mesh.geometry, count = geo.attributes.position.count;
    assert.equal(count,geo.attributes.normal.count);
    assert.equal(count,geo.attributes.color.count);
    assert.equal(geo.index.count,count/4*6);
    assert.ok(geo.index.array.every(i=>i<count));
  }
}
let sides=0;
for (const lite of [true,false]) {
  ctx.lite=lite;
  for (const dim in DIMS) {
    initField(dim,dim,19+sides);
    const [left,right]=F.sides;
    verify(left);verify(right);sides+=2;
    const shape=left.st.children.map(m=>m.geometry);
    warnSide(0,TUNE.warnSec);
    updField(TUNE.warnSec-.3);
    assert.ok(left.im.visible&&!left.st.visible);
    collapseSide(0);updField(.2);
    rebuildSide(0,dim,left.seed);
    for(let n=0;n<100 && F.sides[0].state==='build';n++)updField(TUNE.buildSec/80);
    const next=F.sides[0];
    verify(next);
    assert.equal(right,F.sides[1]);
    assert.equal(shape.length,next.st.children.length);
    next.st.children.forEach(({geometry:g},i)=>{
      const prev=shape[i];
      for(const key of ['position','normal','color'])
        assert.deepEqual(g.attributes[key].array,prev.attributes[key].array);
      assert.deepEqual(g.index.array,prev.index.array);
    });
  }
}
// 出撃時の 分割生成（lazy）：はじめは 箱の まま 見せ、こまを またいで 同じ 形に なる
initField('grass','desert',23);
const want=F.sides.map(s=>s.st.children.map(m=>[m.geometry.attributes.position.array.slice(),m.geometry.index.array.slice()]));
initField('grass','desert',23,true);
assert.ok(F.sides.every(s=>s.im.visible&&!s.st&&s.G));
for(let n=0;n<5000&&F.sides.some(s=>!s.st);n++)updField(1/60);
F.sides.forEach((s,i)=>{
  verify(s);
  assert.equal(s.st.children.length,want[i].length);
  s.st.children.forEach((m,k)=>{
    assert.deepEqual(m.geometry.attributes.position.array,want[i][k][0]);
    assert.deepEqual(m.geometry.index.array,want[i][k][1]);
  });
});
initField('grass','desert',23,true);warnSide(0,TUNE.warnSec);updField(.1);   // 作る とちゅうで 警告：箱の まま 動く
assert.ok(F.sides[0].im.visible&&!F.sides[0].lazy);
rebuildSide(1,'snow',17);
clearField();clearField();
assert.ok(F.sides.every(s=>s===null));
assert.equal(ctx.scene.children.length,0);
console.log('地形',sides,'面・分割生成・途中帰還 OK');
