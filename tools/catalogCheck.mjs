// 実際の表示用リスト・購入・図鑑の保存を通す。実セーブは使わない。
import assert from 'node:assert/strict';
import { STOCK } from '../game/data/catalog.js';
import { CATALOG_ROLLS } from '../game/data/tune.js';
import { GEAR } from '../game/data/gear.js';
import { SKILLS,CUSTOMS,SPECIALS } from '../game/data/kit.js';
import { SAVE,unlock,dataOf } from '../game/build.js';
import { loadGuide,catalogRoll,reachRoll,resetGuide } from '../game/guideRecord.js';
import { newStock } from '../game/catalog.js';
globalThis.window={};
globalThis.addEventListener=()=>{};
globalThis.document={addEventListener};
const mem=new Map();
globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
const {shopStock,listFor,canBuy,nextDelivery}=await import('../game/base.js');
const {startDiary,visit,bindDiary,ceremony,deliveries}=await import('../game/results.js');
const all={...GEAR,...SKILLS,...CUSTOMS,...SPECIALS};
const shops=['smith','scholar','jeweler','master'];
const tabs=()=>shops.flatMap(shopStock);
const ids=()=>tabs().flatMap(([,items])=>items).filter(id=>STOCK.has(id));
loadGuide(SAVE);
assert.deepEqual(Object.keys(all).filter(k=>!STOCK.has(k)&&!all[k].cost?.starHeart&&!all[k].crown),[]);
assert.deepEqual([...new Set(STOCK.values())].sort((a,b)=>a-b),CATALOG_ROLLS);
assert.equal(ids().length,25);
assert.equal(listFor('weapon').length,8);   // はじめの 6本＋買える 槍と 斧
assert.equal(listFor('skill0').length,4);
assert.equal(listFor('hole0').length,7);   // 持って 始まる 4つ＋宝石屋の 3つ
assert.equal(listFor('special').length,2);
assert.equal(nextDelivery('smith'),1);
assert(canBuy('woodAxe')===false&&!!dataOf('woodAxe')&&!!dataOf('ironSpear'));   // はじめから 並ぶ（素材が たまれば 買える）
Object.assign(SAVE.mats,GEAR.windCape.cost);
const before=JSON.stringify(SAVE);
assert(!dataOf('windCape')&&!canBuy('windCape')&&!unlock('windCape'));
assert.equal(JSON.stringify(SAVE),before);
startDiary(0,'grass','desert');visit(1,'grass');
const report={roll:1,ok:false};
bindDiary(report);
assert(ceremony(report,'','').includes('最高到達記録'));
assert.equal(deliveries(report).filter(i=>i.fresh).length,newStock(0,1,SAVE));
assert(deliveries(report).some(i=>i.id==='windCape' && i.ready));
assert.equal(STOCK.get(shopStock('smith')[1][1][0]),1);
assert(canBuy('windCape')&&unlock('windCape')&&!unlock('windCape'));
assert.equal(SAVE.mats.leaf,0);
for(let n=1;n<=CATALOG_ROLLS.at(-1);n++){
  reachRoll(n);loadGuide(SAVE);
  assert.equal(catalogRoll(),n);
  for(const [type,items] of tabs()){
    assert(items.length>0,type);
    const owned=items.findIndex(id=>SAVE.own[id]);
    if(owned>=0) assert(items.slice(owned).every(id=>SAVE.own[id]),type);
    assert.deepEqual([...items].sort(),listFor(type).sort(),type);
  }
  assert.deepEqual(ids().sort(),[...STOCK].filter(([,at])=>at<=n).map(([k])=>k).sort());
}
for(const shop of shops) assert.equal(nextDelivery(shop),null);
reachRoll(1);loadGuide(SAVE);assert.equal(catalogRoll(),CATALOG_ROLLS.at(-1));
resetGuide();loadGuide({mats:{},last:{roll:13,went:3},unlock:10});
assert.equal(catalogRoll(),13);
loadGuide({mats:{},last:{roll:1}});assert.equal(catalogRoll(),13);
resetGuide();loadGuide({mats:{},unlock:20});assert.equal(catalogRoll(),20);
resetGuide();loadGuide(SAVE);SAVE.own.starfall=1;
assert(listFor('special').includes('starfall'));
assert(!listFor('special').includes('starBless'));
console.log('段階入荷 OK',STOCK.size,'品',CATALOG_ROLLS.length,'段階');
