// 装備の状態だけを複写。所持品・経験・設定は決して巻き戻さない。
import { TREE, NODES } from './data/tree.js';
import { WORDS, nameOf } from './data/words.js';
export const slots=[0,1,2];
export function snapshot({gear,custom,skills,special,tree}){
  return {gear:{weapon:gear.weapon,armor:gear.armor,acc:[...gear.acc]},
    custom:[...custom],skills:[...skills],special,tree:{...tree}};
}
export function restorePreset(s,i,points){
  const p=s.presets?.[i];
  if(!slots.includes(i)||!p)return 'pLocked';
  const ids=[p.gear.weapon,p.gear.armor,...p.gear.acc,...p.custom,...p.skills,p.special];
  if(ids.some(id=>id&&!s.own[id]))return 'pLocked';
  let cost=0;
  for(const id of Object.keys(p.tree)){
    const n=NODES[id];
    if(!n||n.i&&!p.tree[TREE.find(t=>t.id===n.path).nodes[n.i-1].id])return 'pLocked';
    cost+=n.pt;
  }
  if(cost>points)return 'pPts';
  Object.assign(s,snapshot(p));
}
export function preview(p,esc){
  const item=id=>id?esc(nameOf(id)):'―';
  const row=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
  const gear=[p.gear.weapon,p.gear.armor,...p.gear.acc].map((id,i)=>
    row(['武器','防具','装飾品 1','装飾品 2'][i],item(id)+'<small>'+p.custom.slice(i*2,i*2+2).map(item).join(' ／ ')+'</small>'));
  const tree=TREE.map(t=>{
    const n=t.nodes.filter(m=>p.tree[m.id]).length;
    return n?WORDS.path[t.id]+' '+n+'段':null;
  }).filter(Boolean);
  return '<dl class="setInfo">'+gear.join('')+row('スキル',p.skills.map(item).join(' ／ '))+
    row('必殺技',item(p.special))+row('ツリー',tree.join(' ・ ')||'未取得')+'</dl>';
}
