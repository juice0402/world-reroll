// 実際の島を作り、抽選率と到達性を検査。node tools/treasureCheck.mjs
import assert from 'node:assert/strict';
import { T,makeRnd } from '../engine/core.js';
import { ctx } from '../game/state.js';
import { TREASURE as cfg } from '../game/data/tune.js';
import { DIMS } from '../game/data/dims.js';
import { initField,clearField,F,walkCell,free,sideOf,sideDim,splitX,cellOf } from '../game/field.js';
import { treasurePicker } from '../game/outerTreasure.js';

ctx.scene=new T.Scene();
ctx.P={pos:new T.Vector3()};
ctx.R={gauge:0};
const rnd=makeRnd(1489), dims=Object.keys(DIMS);
const rates={rainbow:1,chest:.85,rapid:.75,power:.75,thunder:.75,rain:.6,magnet:.8};
assert.deepEqual(cfg.outer,rates);
const stats=Object.fromEntries(Object.keys(rates).map(k=>[k,[0,0]]));
let courses=0, samples=0, gold=0;
function accessible() {
  const [cx,cz]=cellOf(ctx.P.pos.x,ctx.P.pos.z);
  const tiles=new Set([cx+cz*F.W]);
  for (const id of tiles) {
    const x=id%F.W,z=Math.floor(id/F.W);
    for (const [u,v] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]) {
      if (walkCell(u,v)) tiles.add(u+v*F.W);
    }
  }
  return tiles;
}
function check(p,reach) {
  assert(p,'置き場所なし');
  const {x,z,dim}=p,[i,j]=cellOf(x,z);
  assert(reach.has(i+j*F.W) && free(x,z,.4),'歩けない '+[dim,x,z]);
  assert.equal(dim,sideDim(sideOf(x,z)));
  assert(!DIMS[dim].peace);
  samples++;
  const seam=splitX(z),dir=x<seam?-1:1;
  let span=0;
  for(let d=.5;d<F.W;d++) {
    const col=seam+dir*d-.5+F.W/2;
    if (col<0||col>=F.W) break;
    if (reach.has(col+j*F.W)) span=d+.5;
  }
  return Math.abs(x-seam)>=Math.max(cfg.seam,span*cfg.fraction);
}

for (const [i,dim] of dims.entries()) for (let k=0;k<8;k++) {
  const other=dims[(i+1+k) % dims.length], left=k%2?dim:other, right=k%2?other:dim;
  ctx.lite=k%4<2;
  initField(left,right,100*i+k+1,true);
  courses++;
  const near=[];
  for(let z=-3.5;z<=3.5;z++)for(let x=-3.5;x<=3.5;x++){
    if(free(x,z,.28)) near.push({x,z,r:x*x+z*z});
  }
  const start=near.sort((a,b)=>a.r-b.r)[0];
  ctx.P.pos.set(start.x,0,start.z);
  const reach=accessible();
  for (const [kind,rate] of Object.entries(rates)) {
    for (let j=0;j<20;j++) {
      const roll=(j+rnd())/20;
      const pick=treasurePicker([]), p=pick(kind,roll);
      const outer=check(p,reach);
      stats[kind][0]+=Number(outer);
      stats[kind][1]++;
      if(kind==='rainbow') assert(outer,'虹の宝箱 '+[left,right,p.x,p.z]);
      if(roll>=rate)assert(!outer);
    }
  }
  for (const side of [0,1]) if (sideDim(side)==='gold') {
    const pick=treasurePicker([],side), group=[];
    for(let j=0;j<DIMS.gold.chests;j++){
      const p=pick('chest',rnd());check(p,reach);
      assert.equal(sideOf(p.x,p.z),side);
      assert(Math.hypot(p.x-start.x,p.z-start.z)>3);
      assert(group.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>=cfg.gap));
      group.push(p);gold++;
    }
  }
  const group=[],pick=treasurePicker([]);
  for(let j=0;j<5;j++){
    const p=pick('rainbow',rnd());
    assert(check(p,reach));
    assert(group.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>=cfg.gap));
    group.push(p);
  }
  for(const p of group.slice(0,2)){
    ctx.P.pos.set(p.x,0,p.z);
    const held={x:p.x+2,z:p.z,id:'magnet'};
    ctx.fest={ground:[held]};
    const q=treasurePicker([{...p,d:{loot:8},hp:1}])('rain',rnd());
    check(q,reach);assert(Math.hypot(q.x-held.x,q.z-held.z)>=cfg.gap);
    ctx.fest=null;
  }
  clearField();
}
for(const [k,[outside,total]] of Object.entries(stats)) {
  const rate=outside/total;
  console.log(k,(100*rate).toFixed(2)+'%',total);
  assert(Math.abs(rate-rates[k])<.01);
}
// 一本道を岩で切り離す。島の左右が同じ名前でも、指定した側から出さない。
initField('grass','grass',75,true);
ctx.P.pos.set(0,0,0);
for (const s of F.sides) s.blocked.fill(0);
F.split.fill(F.hw);
ctx.R.gauge=.99;
assert(treasurePicker([])('power',.1).steps<=3);
ctx.R.gauge=.999;
assert(treasurePicker([])('power',.74).steps<=2);
assert(treasurePicker([])('rainbow',.74).steps>=cfg.seam);
ctx.R.gauge=0;
for (const s of F.sides) for(let j=0;j<F.H;j++){
  s.blocked[j*F.W+F.hw+4]=3;
  s.blocked[j*F.W+F.hw-4]=1;
}
const reach=accessible();
for(const side of [0,1]){
  const p=treasurePicker([],side)('chest',.1);
  assert.equal(sideOf(p.x,p.z),side);assert(!check(p,reach));
}
F.sides[0].state='fall';
assert.equal(treasurePicker([],0)('chest',.6),undefined);
clearField();
console.log({courses,samples,gold});
