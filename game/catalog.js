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

// 店の各タブで購入済みを右へ。各組の中では限定品、新着順、元の順を保つ。
export function displayStock(ids,save) {
  const tier=id=>STOCK.get(id)??Infinity;
  return ids.filter(id=>stocked(id,save)).sort((a,b)=>Number(!!save.own[a])-Number(!!save.own[b]) || tier(b)-tier(a));
}
