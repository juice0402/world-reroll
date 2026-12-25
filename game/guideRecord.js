// 既存セーブとは独立。見本は本番の図鑑を読み書きしない。
import { RARITIES } from './data/rare.js';
import { GUIDE, TITLES } from './data/guide.js';
import { trophies } from './data/crown.js';
import { KING, relics } from './data/legend.js';
import { BOSS_IDS, RESO } from './data/bosses.js';
import { KEY } from './build.js';
import { clearRecovery, prepareReturn, stageGuide, protectRecord, readRecord, writeRecord } from './saveFix.js';

export const key = 'world-reroll.guide.v1';
const demo = typeof location !== 'undefined' && new URLSearchParams(location.search).has('scene');
const count = n => Number.isSafeInteger(n) && n>0 ? n : 0;
const book = {foes:{},mats:{},returns:0,distance:0,best:0,equipped:'',fresh:[]};
let run = {}, recent = [], transient = false, paired = false;
function write() {
  if (demo) return;
  try { transient=!writeRecord(key,book,write); }
  catch { transient=true; }
}
export const notSaved = () => transient;
export function resetGuide() { if (!demo) { clearRecovery(); localStorage.removeItem(key); } }
// 戦闘セーブの形式を変えず、図鑑の最長距離とは別に絶対ロールを記録する。
export const catalogRoll = () => demo ? Infinity : count(book.roll);
export function reachRoll(roll) {
  if (count(roll)<=catalogRoll()) return;
  book.roll=roll;
  write();
}
export function loadGuide(save) {
  let data;
  if (!demo) try {
    const raw=readRecord(key);
    data=JSON.parse(raw);
    if (raw!==null && (!data || typeof data!=='object' || Array.isArray(data))) {
      protectRecord(key); transient=true; data=null;
    }
  } catch { protectRecord(key); transient=true; }
  for (const group of ['foes','mats']) for (const {id} of GUIDE[group]) {
    book[group][id] = count(data?.[group]?.[id]);
    // 以前に集めた分は所持品・直近の冒険から分かる下限だけ引き継ぐ。
    if (group==='mats') book.mats[id] = Math.max(book.mats[id],count(save.mats[id]),
      count(save.last?.bag?.[id]),count(save.last?.lost?.[id]));
  }
  book.returns = Math.max(count(data?.returns),save.last?.ok ? 1 : 0);
  book.distance = Math.max(count(data?.distance),count(save.last?.went));
  book.best = count(data?.best);
  book.pairs = count(data?.pairs);
  book.roll = Math.max(count(data?.roll),book.distance,count(save.unlock),count(save.last?.roll));
  const ready = titles().filter(t=>t.open);
  book.equipped = ready.find(t=>t.id===data?.equipped)?.id || '';
  book.fresh = ready.filter(t=>Array.isArray(data?.fresh) && data.fresh.includes(t.id)).map(t=>t.id);
  if ((!data || data.roll!==book.roll) && !transient) write();
}
export const recorded = (group,id) => book[group][id] || 0;
export const progress = group => GUIDE[group].filter(e=>recorded(group,e.id)).length;
export function titles() {
  const f = book.foes, goods = progress('mats');
  const rareKinds = Object.keys(RARITIES).filter(id=>f[id]).length;
  const stats = {...f, start:1, goods, starShard:book.mats.starShard, returns:book.returns, distance:book.distance,
    best:book.best, kills:Object.keys(f).reduce((n,k)=>n+(k==='chest' ? 0 : f[k]),0),
    echoes:Object.values(RESO).filter(b=>f[b.foe]).length, lords:BOSS_IDS.filter(k=>f[k]).length,
    rareKinds, all:goods+progress('foes')-rareKinds-Number(!!f[KING])-Number(!!book.mats.starHeart)};
  return TITLES.map(t=>({...t,value:stats[t.key]||0,open:stats[t.key]>=t.need}));
}
export function availableGear(id,save) {
  const set=trophies.get(id);
  if(set)return !!(book.foes[set.boss]||save.mats[set.mat]||book.mats[set.mat]||save.own[set.armor]||save.own[set.acc]);
  return !relics.includes(id) || !!book.foes[KING] || !!save.mats.starHeart || relics.some(k=>save.own[k]);
}
export function recordFoe(id) {
  // 初討伐直後に閉じても鍛冶屋に残る。終了時との二重計上を防ぐ。
  if (id===KING) { book.foes[id]=(book.foes[id]||0)+1; write(); }
  run[id]=(run[id]||0)+1;
}
// ふたりで 出撃した 冒険か（mate.js の openWorld から・帰還できたら book.pairs を 1つ ふやす＝Game Center の 実績）
export const notePair = on => { paired = !!on; };
export const pairReturns = () => count(book.pairs);
export function beginGuideRun() { run={}; recent=[]; if (!demo) prepareReturn(KEY); }
export function finishGuideRun(bag,ok,went) {
  const before = titles().filter(t=>!t.open);
  let kills = 0;
  for (const {id} of GUIDE.foes) {
    const n = count(run[id]);
    if (id!==KING) book.foes[id] += n;
    if (id!=='chest') kills+=n;
  }
  for (const {id} of GUIDE.mats) book.mats[id]+=count(bag[id]);
  if (ok) book.returns++;
  if (ok && paired) book.pairs = count(book.pairs)+1;
  paired = false;
  book.best=Math.max(book.best,kills);
  book.distance=Math.max(book.distance,count(went));
  recent=titles().filter(t=>t.open && before.some(b=>b.id===t.id));
  book.fresh.push(...recent.map(t=>t.id));
  run={};
  // finishRun が直後に戦績を確定して save() する。図鑑だけ先に確定させない。
  if (!demo && stageGuide(KEY,key,book,()=>{ transient=false; })) transient=true;
  else write();
}
export const unlockedNow = () => recent.map(t=>t.name);
export const recentTitleIds = () => recent.map(t=>t.id);
export const newTitles = () => book.fresh;
export function markRead() { if (book.fresh.length) { book.fresh=[]; write(); } }
export const equipped = () => book.equipped;
export function wear(id) {
  if (id && !titles().some(t=>t.id===id && t.open)) return false;
  book.equipped = id; write(); return true;
}

// 表示には端末側の辞書だけを使う。ペア時は相手の称号IDと投影座標を渡せる。
export const titleName = id => TITLES.find(t=>t.id===id)?.name || '';
export function placeTitle(el,id,x,y,hide) {
  el.hidden = hide || !id;
  if (el.hidden) return;
  if (el.dataset.title !== id) {
    el.dataset.title=id;
    el.textContent=titleName(id);
  }
  if (!el.textContent) { el.hidden=true; return; }
  el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)';
}
