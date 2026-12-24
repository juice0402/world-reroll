// node tools/dropView.mjs — 同じ素材を全件描画と実際の視野で比べる。
import assert from 'node:assert/strict';
globalThis.window={};
globalThis.addEventListener=()=>{};
globalThis.document={addEventListener};
const {T}=await import('../engine/core.js');
const {LOOT}=await import('../game/data/battleLoot.js');
for(const [key,parts] of Object.entries(LOOT))for(const b of parts){
  assert.ok(b.length>=7 && b.slice(0,6).every(Number.isFinite),key);
  assert.ok(typeof b[6]==='string' || Number.isInteger(b[6]),key);
}
const {ctx}=await import('../game/state.js');
const {makeDrops,addDrop,clearDrops,drawDrops,updDrops,drops}=await import('../game/drops.js');
const cam=new T.OrthographicCamera(-8,8,13,-13,.1,200);
cam.position.set(0,40,30);cam.lookAt(0,0,0);cam.updateMatrixWorld();
Object.assign(ctx,{P:{down:true},scene:new T.Scene(),B:{S:{magnet:0}}});
makeDrops();
function place(x,z,rare=false){
  assert.ok(addDrop({it:{id:'leaf',c:0x44aa33},amount:1,rare,x,z,y:.3,vy:0,vx:0,vz:0}));
}
const boxes=()=>ctx.scene.children.reduce((n,o)=>n+o.count,0);
for(let i=0;i<360;i++)place((i%20-9.5)*1.6,(Math.floor(i/20)-8.5)*3,i%3===0);
updDrops(.05);
const before=JSON.stringify(drops);
const wide=cam.clone();wide.left=wide.bottom=-100;wide.right=wide.top=100;
drawDrops(wide);
const total=boxes();
assert.equal(total,1800);
drawDrops(cam);
assert.ok(boxes()>0 && boxes()<total);
console.log('360個、描画する箱',total,'→',boxes());
assert.equal(JSON.stringify(drops),before);
drawDrops(wide);
assert.equal(boxes(),total);
clearDrops();
// 本体の中心が横の端から外れても箱・光の一部が残る。上下と落下中も検査。
cam.position.set(0,0,60);cam.lookAt(0,0,0);cam.updateMatrixWorld();
for(const [x,y] of [[8.05,0],[-8.05,0],[0,13.01],[0,-13.65]]){
  place(x,0,true);drops[0].y=y;
  drawDrops(cam);assert.equal(boxes(),7);
  clearDrops();
}
place(30,0);drawDrops(cam);assert.equal(boxes(),0);
const d=drops[0];d.fall=true;
for(let i=0;i<40;i++)updDrops(.05);
assert.equal(drops.length,0);
place(30,0);ctx.P={down:false,pos:{x:30,z:0}};
const mate={on:true,pos:ctx.P.pos};
Object.assign(drops[0],{mag:true,to:mate});
updDrops(.05);updDrops(.05);
assert.equal(ctx.bag.leaf,1);
assert.equal(drops.length,0);
drawDrops(cam);assert.equal(boxes(),0);
console.log('OK 画面端・再表示・画面外の落下と回収')
