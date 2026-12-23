// お気に入りは端末の表示設定。冒険のセーブ・プリセットとは独立。
import {SAVE,canUnlock,combinations,save,HOLE_OWNER} from './build.js';
import {TUNE} from './data/tune.js';
import {GEAR} from './data/gear.js';
import {SKILLS,SPECIALS,CUSTOMS} from './data/kit.js';
import {nameOf} from './data/words.js';
import {recordOf} from './results.js';
import {iconImg} from './icons.js';
import {linkChange} from './synergy.js';
import {sfx} from './sound.js';
import {UI,cur,slotWord,holesOf,render,toast,dataOf,diffOf,diffHtml,shopOf,listFor,U} from './base.js';

const key='world-reroll.favorites.v1';
const demo=typeof location==='undefined'||new URLSearchParams(location.search).has('scene');
function read(){
  const text=localStorage.getItem(key);
  try{
    const a=JSON.parse(text);
    if(Array.isArray(a))return new Set(a.filter(id=>typeof id==='string'&&[GEAR,SKILLS,SPECIALS,CUSTOMS].some(t=>Object.hasOwn(t,id))));
  }catch{}
  return new Set();
}
let stars;
function fav(){
  if(!stars)try{stars=demo?new Set():read();}catch{stars=new Set();}
  return stars;
}
if(!demo && typeof window!=='undefined')window.addEventListener('storage',e=>{
  if(e.key!==key && e.key!==null)return;
  stars=null;
  if(!['shop','gear','chg','cus'].includes(UI.page)||document.getElementById('base')?.hidden!==false)return;
  render();
  const list=document.getElementById('sList');
  if(list?.querySelector('.kitLine,.kitNoStar'))list.innerHTML=shelf();
});
export const starred=id=>fav().has(id);
export const readyStar=id=>starred(id)&&canUnlock(id);
export const mark=id=>starred(id)?'<i class="kitMark">★</i>':'';
export const isNew=id=>{
  const prev=recordOf(SAVE.last)?.before;
  return prev && !prev.has(id) && !SAVE.own[id];
};
export function materials(){
  const wanted=new Set();
  for(const id of fav())if(!SAVE.own[id]&&listFor(family(id)).includes(id)){
    for(const [m,n] of Object.entries(dataOf(id).cost||{}))if((SAVE.mats[m]||0)<n)wanted.add(m);
  }
  return wanted;
}
export function starButton(id,busy=false){
  return `<button type="button" class="glass kitStar" data-a="star" data-id="${id}" aria-label="お気に入り" aria-pressed="${starred(id)}" ${busy?'disabled':''}>${starred(id)?'★':'☆'}</button>`;
}
export function kitTools(p){
  if(!['chg','cus','shop'].includes(p))return '';
  const shop=p==='shop',on=shop?UI.buyOnly:UI.ownedOnly;
  const ready=[...fav()].filter(readyStar).length;
  return `<button class="mini kitFilter" data-a="filter" aria-pressed="${!!on}">${shop?'解放可能':'所持のみ'}</button><button class="mini kitShelf" data-a="shelf" aria-label="お気に入り一覧">★${ready?`<b>${ready}</b>`:''}</button>`;
}
export const ownedList=ids=>UI.ownedOnly?ids.filter(id=>SAVE.own[id]):ids;
export const emptyKit='<div class="kitEmpty">該当なし<button class="mini" data-a="filter">すべて表示</button></div>';
function shelf(){
  const ids=[...fav()].filter(id=>listFor(family(id)).includes(id)).sort((a,b)=>Number(canUnlock(b))-Number(canUnlock(a))||Number(!!SAVE.own[a])-Number(!!SAVE.own[b]));
  return ids.map(id=>{
    const lack=Object.entries(dataOf(id).cost||{}).filter(([m,n])=>(SAVE.mats[m]||0)<n);
    const detail=SAVE.own[id]?U.unlocked:canUnlock(id)?'解放可能':lack.map(([m,n])=>`<span>${iconImg(m)}${(SAVE.mats[m]||0)}/${n}</span>`).join('');
    return `<button class="glass kitLine" data-a="toshop" data-id="${id}">${iconImg(id)}<b>${nameOf(id)}</b><small>${detail}</small>›</button>`;
  }).join('')||'<p class="st c kitNoStar">☆ でお気に入りに追加</p>';
}
function family(id){return GEAR[id]?.slot||(SKILLS[id]?'skill':SPECIALS[id]?'special':'custom');}
function targets(id){
  const f=family(id);
  if(f==='custom')return HOLE_OWNER.flatMap((k,i)=>cur(k)?['hole'+i]:[]);
  if(f==='skill'||f==='acc')return (f==='skill'?SAVE.skills:SAVE.gear.acc).map((_,i)=>f+i);
  return [f];
}
function preferred(id,from){
  const keys=targets(id);
  if(from?.page==='cus' && CUSTOMS[id]){
    const h='hole'+holesOf(from.slot)[from.hole];
    if(keys.includes(h))return h;
  }
  if(['chg','det'].includes(from?.page)&&keys.includes(from.slot))return from.slot;
  return keys.find(k=>cur(k)===id)||keys.find(k=>!cur(k))||(keys.length===1?keys[0]:null);
}
const label=k=>k.startsWith('hole')?slotWord(HOLE_OWNER[+k.slice(4)])+' '+(1+(+k.slice(4)%2)):slotWord(k);
export function equippedPreview(id,from){
  const k=preferred(id,from);
  if(!k||cur(k)===id)return '';
  const old=cur(k);
  return `<div class="kitPreview"><div>${old?iconImg(old)+nameOf(old):label(k)+' ・ 空き'}　→　${nameOf(id)}</div>${comparison(k,id)}</div>`;
}
export function wearButton(id,from){
  const k=preferred(id,from),on=k&&cur(k)===id;
  return `<button class="glass awear" data-a="wear" data-id="${id}" ${on?'disabled':''}>${on?U.equipped:k?'そのまま装備':'枠を選ぶ'}${k&&!on&&targets(id).length>1?`<small>${label(k)}</small>`:''}</button>`;
}
// 装着とプレビューが同じ規則で、既存の同一品を移す。
export function trial(k,id){
  const g=SAVE.gear,s={...SAVE,gear:{...g,acc:g.acc.slice()},skills:SAVE.skills.slice(),custom:SAVE.custom.slice()};
  if(k==='weapon'||k==='armor')s.gear[k]=id;
  else if(k==='special')s.special=id;
  else {
    const arr=k.startsWith('skill')?s.skills:k.startsWith('acc')?s.gear.acc:s.custom;
    const j=arr.indexOf(id);
    if(j>=0)arr[j]=null;
    arr[Number(k.match(/\d+$/)[0])]=id;
  }
  return s;
}
function changes(s){
  const before=combinations(),out=[];
  combinations(s).forEach((c,i)=>{
    const b=before[i],delta=Number(c.active)*(1+Number(c.bonus))-Number(b.active)*(1+Number(b.bonus));
    if(delta)out.push({name:c.link.name,up:delta>0,verb:c.active&&b.active?(delta>0?'強化':'弱化'):c.active?'成立':'解除'});
  });
  return out;
}
export function comparison(k,id,full=false){
  if(!id||cur(k)===id)return '';
  const trialSave=trial(k,id),list=changes(trialSave),d=diffOf(k,id,trialSave);
  if(!list.length&&!d.length)return '';
  const stats=diffHtml(full?d:d.slice(0,2));
  const links=list.map(x=>`<span class="${x.up?'kitPlus':'dn'}">${x.up?'＋':'−'}${x.name} ${x.verb}</span>`);
  if(full)return `<div class="diff kitAll">${d.length?stats:''}${links.join('')}</div>`;
  const gain=list.filter(x=>x.up).length,loss=list.length-gain;
  const signs=list.length===1?links[0]:list.length?`連携 ${gain?`<span class="kitPlus">＋${gain}</span>`:''} ${loss?`<span class="dn">−${loss}</span>`:''}`:'';
  return `<button aria-label="装備の変化を詳しく見る" class="diff kitCompare" data-a="compare" data-k="${k}" data-id="${id}">${d.length?stats:''}${signs?`<span>${signs}</span>`:''} ›</button>`;
}
function choices(id){
  return targets(id).map(k=>`<button class="glass kitSlot" data-a="swap" data-k="${k}" data-id="${id}"><b>${label(k)}</b>${cur(k)?iconImg(cur(k)):''}${cur(k)?nameOf(cur(k)):U.empty}${comparison(k,id,true)}</button>`).join('');
}
export function kitTap(a,id,k,from,close,show){
  if(a==='star'){
    let next;
    try{
      next=new Set(demo?fav():read());
      if(next.has(id))next.delete(id);else next.add(id);
      if(!demo)localStorage.setItem(key,JSON.stringify([...next]));
    }
    catch{toast(U.saveRetry);return;}
    stars=next;sfx('tap');render();
  }else if(a==='shelf')show('お気に入り',shelf());
  else if(a==='compare')show(nameOf(id),comparison(k,id,true));
  else if(a==='filter'){
    if(UI.page==='shop'){UI.buyOnly=!UI.buyOnly;UI.spick=null;}
    else UI.ownedOnly=!UI.ownedOnly;
    sfx('tap');render();
  }else if(a==='wear'||a==='swap'){
    if(UI.page!=='shop'||!SAVE.own[id]||shopOf(id)!==UI.shop)return;
    const slot=a==='swap'?k:preferred(id,from);
    if(!slot){show(nameOf(id)+'　装備先',choices(id));protectNext('swap',id);return;}
    if(!targets(id).includes(slot)||cur(slot)===id)return;
    if(applySlot(slot,id)) {close();render();}
  }
}
export function shopBadge(shop){
  return [...fav()].some(id=>shopOf(id)===shop&&canUnlock(id))?'<i class="kitMark" aria-label="お気に入りを解放可能">★</i>':'';
}

// 同じ場所のボタンが別の操作に切り替わる瞬間だけ、連打を引き継がない。
let guard;
export function protectNext(action,id){
  const pending=guard={action,id,time:Infinity};
  requestAnimationFrame(()=>{if(guard===pending)pending.time=performance.now();});
}
export function repeated(action,id){
  if(!guard || action!==guard.action || id!==guard.id)return false;
  const now=performance.now(), rapid=now-guard.time<TUNE.mashGap*1000;
  if(!rapid)guard=null;else if(Number.isFinite(guard.time))guard.time=now;
  return rapid;
}

// 店頭と装備一覧の両方で保存成功後にだけ表示を切り替える。
export function applySlot(slot,id){
  const old={gear:SAVE.gear,skills:SAVE.skills,custom:SAVE.custom,special:SAVE.special};
  let failed=false;
  const msg=linkChange(()=>{
    const t=trial(slot,id);
    Object.assign(SAVE,{gear:t.gear,skills:t.skills,custom:t.custom,special:t.special});
    if(save()===false){Object.assign(SAVE,old);failed=true;}
  });
  if(failed){toast(U.saveRetry);return false;}
  sfx(id?'equip':'back');
  if(msg||id)toast(msg||nameOf(id)+' を装備');
  return true;
}
