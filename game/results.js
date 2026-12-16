// 今回だけの旅の記録。中断後の救済では保存済みの数値だけを表示する。
import { DIMS } from './data/dims.js';
import { BOSS_MATS } from './data/bosses.js';
import { iconImg } from './icons.js';

import { SAVE, dataOf, canPay } from './build.js';
import { availableGear,reachRoll,catalogRoll } from './guideRecord.js';
import { GEAR_IDS } from './data/gear.js';
import { SKILL_IDS, CUSTOM_IDS, SPECIAL_IDS } from './data/kit.js';
import { ctx } from './state.js';

// 出発時の品ぞろえと支払い可否だけを覚える。界主の初討伐による入荷も含む。
const goods=[...GEAR_IDS,...SKILL_IDS,...CUSTOM_IDS,...SPECIAL_IDS];
function shelves() {
  const items=new Map();
  for (const id of goods) {
    const item=dataOf(id);
    if (item && !SAVE.own[id] && availableGear(id,SAVE)) items.set(id,canPay(item.cost));
  }
  return items;
}
export const recordOf=r=>runs.get(r);
export function deliveries(r) {
  const before=runs.get(r)?.before;
  if (!before || SAVE.pend) return [];
  const items=[];
  for (const [id,ready] of shelves()) {
    const fresh=!before.has(id);
    if (fresh || (ready && !before.get(id))) items.push({id,ready,fresh});
  }
  return items.sort((a,b)=>Number(b.ready)-Number(a.ready));
}

const runs=new WeakMap();
let diary;
export function startDiary(roll,left,right) {
  diary={roll,before:shelves(),previousRoll:catalogRoll(),path:[left,right],boss:0,mid:0,rare:0};
}
export function visit(roll,id) {
  if (diary) reachRoll(roll);
  if (!diary || diary.roll===roll || !DIMS[id]) return;
  diary.roll=roll;diary.path.push(id);
  if (diary.path.length>5) diary.path.shift();
}
export function trophy(e) {
  if(!diary)return;
  if(e.big?.boss) {
    diary.boss++;
    diary.victory={name:e.d.name,time:ctx.t-e.arrived};
  }
  else if(e.big?.reso || e.prize) diary.mid++;
  else if(e.d.rareRank) diary.rare++;
}
export function bindDiary(report,R) {
  if (diary) {
    reachRoll(report.roll);
    diary.hits=Object.entries(R?.dmg||{}).sort((a,b)=>b[1]-a[1]);
    diary.total=diary.hits.reduce((n,[,v])=>n+v,0);
    diary.best=R?.best||0;
    diary.loss=R?.loss;
    diary.end=R?.end;
    diary.high=report.roll>diary.previousRoll;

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
  const subtitle=record?.high ? `最高到達記録 更新　ROLL ${r.roll}` : highlights.length ? highlights.join('　') : r.went ? '今回の冒険　＋'+r.went+' ロール' : '';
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
