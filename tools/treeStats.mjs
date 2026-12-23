// 初期装備で単独の差分と、合法な経路での合計の両方を固定値と比べる。
import assert from 'node:assert/strict';
import {SAVE,calc,pointsUsed,pointCap} from '../game/build.js';
import {TREE,NODES,prune} from '../game/data/tree.js';
const base=calc().S;
const nodes=Object.values(NODES).filter(n=>!['flag','on'].includes(n.fx[0].t));
for(const n of nodes){
  const expect={...base};
  for(const f of n.fx){
    if(f.t==='add')expect[f.s]=Math.round((expect[f.s]+f.v)*10)/10;
    else if(n.id==='a4')expect.atk=14;
    else if(n.id!=='d4')assert.fail(n.id);
  }
  const s=calc({...SAVE,tree:{[n.id]:1}}).S;
  assert.deepEqual(s,expect,n.name);
}
assert.equal(nodes.length,70);
const tree=ids=>Object.fromEntries(ids.map(id=>[id,1]));
const root=p=>p.nodes.slice(0,4).map(n=>n.id);
const [atk,def,heal,odd,spd,seek]=TREE;
const stats=(...ps)=>calc({...SAVE,tree:tree(ps.flatMap(root))}).S;
assert.equal(stats(atk).atk,18);
assert.equal(stats(def).atk,12); // 防御8の5%は0.4なので整数化で差はゼロ
assert.equal(stats(def).def,8);
assert.equal(stats(heal).barrier,25);
assert.equal(stats(odd).split,1);
assert.equal(stats(spd).cdr,15);
assert.equal(stats(seek).magnet,.6);
SAVE.gear.armor='ironMail';
assert.equal(stats(def).atk,13);
assert.equal(stats(def,atk).atk,19);
SAVE.gear.armor='cloth';
const pairs=[
  ['atk',2],['crit',4],['sumPow',18],['aspd',7],['critDmg',18],
  ['barrier',15],['hp',20],['guard',4],['def',6],['dur',15],
  ['haste',6],['cdr',7],['mspd',6],['summon',1],['area',12]
];
function route(p,lane){
  return [...root(p),...[0,1,3,4,5,7].map(j=>p.nodes[4+8*lane+j].id)];
}
let count=0;
for(const [i,p] of TREE.entries())for(const q of TREE.slice(i+1)){
  const [k,d]=pairs.shift();
  for(const l of [0,1])for(const r of [0,1]){
    const ids=[...route(p,l),...route(q,r)];
    SAVE.tree=tree(ids.slice(0,-1));
    const expected=calc().S;
    if(k==='atk')expected.atk=Math.round((base.atk+3+d)*1.2+.4);
    else expected[k]+=d;
    SAVE.tree=tree(ids);
    assert.deepEqual(calc().S,expected,ids.join(','));
    SAVE.tree=tree(ids.reverse());
    assert.deepEqual(calc().S,expected);
    count++;
  }
}
const full=tree(Object.keys(NODES));
for(let limit=0;limit<=pointCap();limit++){
  SAVE.tree=prune(full,limit);
  assert.ok(pointsUsed()<=limit);
  assert.deepEqual(prune(SAVE.tree),SAVE.tree);
}
console.log('常時70点、装備と変換、共鳴の実効値'+count+'組と逆順、0〜50pt OK');
