// 通常入荷と素材の支払いを分離。表外の限定品は固有の入手条件に任せる。
import { STOCK } from './data/catalog.js';
import { catalogRoll } from './guideRecord.js';

export function stocked(id,save) {
  return !!save.own[id] || !STOCK.has(id) || STOCK.get(id)<=catalogRoll();
}
export function nextStock(tabs,save) {
  let next=Infinity;
  for(const [,ids] of tabs) for(const id of ids) {
    if(!stocked(id,save)) next=Math.min(next,STOCK.get(id));
  }
  return Number.isFinite(next)?next:null;
}
export function newStock(from,to,save) {
  let total=0;
  for(const [id,roll] of STOCK) if(roll>from && roll<=to && !save.own[id]) total++;
  return total;
}

// 入荷直後の品を横スクロールの奥に埋めない。固有条件の限定品は先頭のまま。
export function displayStock(ids,save) {
  const tier=id=>STOCK.get(id)??Infinity;
  return ids.filter(id=>stocked(id,save)).sort((a,b)=>tier(b)-tier(a));
}
