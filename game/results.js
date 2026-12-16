// 今回だけの旅の記録。中断後の救済では保存済みの数値だけを表示する。
import { DIMS } from './data/dims.js';
import { BOSS_MATS } from './data/bosses.js';
import { iconImg } from './icons.js';

import { SAVE } from './build.js';
import { catalogRoll,reachRoll } from './guideRecord.js';
import { newStock } from './catalog.js';

const runs=new WeakMap();
let diary;
export function startDiary(roll,left,right) {
  diary={roll,previous:catalogRoll(),path:[left,right],boss:0,mid:0,rare:0};
}
export function visit(roll,id) {
  if (diary) reachRoll(roll);
  if (!diary || diary.roll===roll || !DIMS[id]) return;
  diary.roll=roll;diary.path.push(id);
  if (diary.path.length>5) diary.path.shift();
}
export function trophy(e) {
  if(!diary)return;
  if(e.big?.boss) diary.boss++;
  else if(e.big?.reso || e.prize) diary.mid++;
  else if(e.d.rareRank) diary.rare++;
}
export function bindDiary(report) {
  if (diary) {
    reachRoll(report.roll);
    diary.stock=newStock(diary.previous,catalogRoll(),SAVE);
    runs.set(report,diary);
  }
  diary=null;
}
const rare=new Set([...Object.keys(BOSS_MATS),'starShard',...Object.values(DIMS).map(d=>d.rare.id)]);
export const specialMat=id=>rare.has(id);
const wing=Array.from({length:6},(_,i)=>'<i style="--j:'+i+'"></i>').join('');
export function ceremony(r,title,logo) {
  const record=runs.get(r);
  const sparks=Array.from({length:r.ok?14:6},(_,i)=>'<i style="--x:'+((i*37+8)%94+3)+'%;--y:'+((i*21+12)%80)+'%;--n:'+i+'"></i>').join('');
  const highlights=record?[[record.boss,'ボス'],[record.mid,'中ボス'],[record.rare,'希少種']]
    .filter(([n])=>n).map(([n,k])=>k+' × '+n):[];
  const subtitle=record?.stock ? `お店に新しく ${record.stock} 品が入荷！` : highlights.length ? highlights.join('　') : r.went ? '今回の冒険　＋'+r.went+' ロール' : '';
  return `<div class="rtop${r.ok?' ok':''}">
    <div class="rsKicker">${logo} WORLD REROLL</div>
    <div class="rsHeadline"><div aria-hidden="true">${wing}</div><b>${title}</b><div aria-hidden="true">${wing}</div></div>
    <i class="dl"></i>${subtitle?'<div class="rsFeat">'+subtitle+'</div>':''}
    </div><div id="st3d" data-m="pen" class="rst"><div class="rsSparks" aria-hidden="true">${sparks}</div></div>`;
}
export function itinerary(r) {
  const route=runs.get(r)?.path;
  if (!route) return '';
  return `<div class="rsPath" aria-label="直近の世界">${route.map((id,i)=>
    `<div style="--i:${i};--hue:#${DIMS[id].card[0].toString(16).padStart(6,'0')}">${iconImg('world:'+id,null,'rsWorld')}<small>${DIMS[id].name}</small></div>`).join('')}</div>`;
}
