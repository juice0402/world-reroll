import assert from 'node:assert/strict';
import { FEST } from '../game/data/tune.js';
import { EVENTS,plan } from '../game/data/festival.js';

assert.equal(Object.keys(EVENTS).length,24);
const seen=new Set();
for(let seed=1;seed<=30000;seed++) {
  let n=seed;
  const rnd=()=> (n=n*16807%2147483647)/2147483647;
  assert.deepEqual(plan(1,[],rnd),[]);
  assert.deepEqual(plan(2,[],rnd),['rush']);
  let last=['rush'];
  for(const roll of [3,6,11,21,31,51,99]) {
    rnd();rnd();
    const ids=plan(roll,last,rnd);
    assert.equal(new Set(ids).size,ids.length);
    assert(ids.length<=2 && (roll<51 || ids.length>0));
    for(const id of ids) {
      assert(EVENTS[id]&&!last.includes(id));
      seen.add(id);
    }
    if(ids.length) last=ids;
  }
}
assert.equal(seen.size,24);
let rate=0,extra=0,rare=0;
for(const [max,r,e,x] of FEST.odds) {
  assert(r>=rate&&e>=extra&&x>=rare && Math.max(r,e,x)<=1);
  console.log(max,r,e,x);
  rate=r;extra=e;rare=x;
}
console.log('24種・序盤保証・同時抽選・連続回避・後半の確率 OK');
