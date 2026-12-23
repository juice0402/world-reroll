// ビルド：セーブ（素材・解放・つけている物・ツリー）と ステータスの 計算
//
// ■ 効果の 書き方（装備・カスタム・スキル・ツリー すべて 同じ 形）
//   { t:'add',  s:'atk', v:10 }               数を 足す
//   { t:'mul',  s:'atk', v:15 }               ％で 足す（足した あとに かける）
//   { t:'conv', from:'def', to:'atk', v:30, cap? }  from の 30％を to に 足す（変換で 増えた 分は もう 変換しない＝ぐるぐる しない・cap 足すのは ここまで）
//   { t:'vs',   st:'frz', s:'crit', v:35 }    こおった 敵へ だけ s を 足す
//   { t:'elem', v:'ice' }                     ふつうの 攻撃の 属性を かえる
//   { t:'flag', v:'solo' }                    とくべつな ルール
//   { t:'on', ev, every?, p?, cd?, need?, tags?, notTags?, perAtk?, gen?, act }  きっかけで 動く（game/proc.js・指南書 42 の 共通イベント）
//      ev：tick 時間（every 秒ごと）・move 歩いた（every マスごと）・attack 攻撃を はじめた（every 回ごと）・hit 当てた・crit 会心・sumHit 召喚獣が 当てた
//          kill たおした・hurt HP に ダメージ・blocked ガード／バリアで 受けた・barrierBreak バリアが 割れた・heal 実際に HP が 回復した
//          overheal 回復が あふれた・status 状態異常に した・lowhp HP 3割より 下の あいだ every 秒ごと・hpCross HP 3割を 下まわった しゅんかん・ultimate 必殺技
//      hit の タグ（d.tags）：direct 武器の 直接・secondary 効果や 斬撃・summon 召喚獣・none／ice／poison 属性・crit・projectile 弾・movement ソリの 体あたり
//      tags：この タグが ぜんぶ ある ときだけ（hit は 書かなければ direct）・notTags：この タグが あれば うごかない
//      p：確率（0〜1）・cd：同じ 効果は この 秒に 1回まで（内部CT）・perAtk：1回の 攻撃（攻撃ID）で 何回まで・gen：何段めまで（連鎖の 世代）
//      need：crit（会心で）／frz（こおった 敵）／psn（毒の 敵）
//      act：{ do, of?, pow?, r?, sec?, at? }  do：nova・freeze・poison・heal・barrier・boom・summon・wave・gale・pull・cdr
//           of：何の 値の pow％か（atk・def・hp・heal・amt＝きっかけの 量）・at：target（その 敵）／self（自分の まわり）
// ■ 計算の じゅん：もと → add → mul → conv（重ねがけ調整後の値から）→ 重ねがけ調整・上限
import { STATS, STAT_IDS } from './data/stats.js';
import { availableGear } from './guideRecord.js';
import { GEAR } from './data/gear.js';
import { CUSTOMS, SKILLS, SPECIALS } from './data/kit.js';
import { LINKS } from './data/synergy.js';
import { techniques } from './data/links/tune.js';
const recipes=[...LINKS,...techniques];
import { SYNERGY, BALANCE, TUNE } from './data/tune.js';
import { GROW } from "./data/tree/tune.js";
import { NODES, duet, prune } from './data/tree.js';
import { stocked } from './catalog.js';
import { BUILDS } from './data/builds.js';
import { WEAPONS } from './data/weapons.js';
import { STARTERS, STARTER_SKILLS } from './data/starter.js';
import { starEffects } from './legendLink.js';
import { stars } from './data/legendSets.js';
import { fixSave, protectRecord, readRecord, writeRecord } from './saveFix.js';

// はじめから 持つ 物：武器 6本と カスタム 4つ（12/18 しょーくん「カスタムも 最初から もう少しだけ 選択肢」＝攻め・速さ・守り・足）
const starterOwn = Object.fromEntries([...STARTERS.map(w => w.id), 'sharp', 'quick', 'wall', 'swift'].map(id => [id, 1]));
export let firstVisit = true;
export const KEY = 'world-reroll.save.v1';
const fresh = () => ({
  v: 1, sp: 2, mats: {}, exp: 0,
  own: { ...starterOwn, cloth: 1, luckyCharm: 1, shock: 1, blast: 1 },
  gear: { weapon: STARTERS[0].id, armor: 'cloth', acc: ['luckyCharm', null] },
  custom: [null, null, null, null, null, null, null, null], skills: ['shock', null, null], special: 'blast', tree: {},
  last: null, body: 'kuro', opt: { snd: 1, orb: 1 },
});
export let SAVE = fresh();
// はじめての 画面で えらんだ スキルだけを 持って 始める（のこりは スキル屋で 買う）
export function firstSkill(id) {
  for (const s of STARTER_SKILLS) delete SAVE.own[s.id];
  SAVE.own[id] = 1; SAVE.skills = [id, null, null];
}
// ?scene=… の 見本は 本当の セーブを 読まず 書かない（見本の 準備で ふだんの セーブを こわさない）
const MEMO = typeof location !== 'undefined' && new URLSearchParams(location.search).has('scene');
export function loadSave() {
  if (MEMO) return SAVE;
  try {
    const raw=readRecord(KEY);
    if (raw===null) return SAVE;
    const s=JSON.parse(raw);
    if (!s || s.v!==1) protectRecord(KEY);
    else {
      firstVisit = false;
      SAVE = fixSave(s, fresh());   // 形の こわれ・いまは ない 物の id を 手当て（game/saveFix.js）。はじめの 武器は いつも 持って いる
      const fixed = JSON.stringify(SAVE) !== JSON.stringify(s);
      if (fixPts() || fixed) save();
    }
  } catch { protectRecord(KEY); }
  return SAVE;
}
// 取った 点が 総数を こえて いたら（12/16 ツリーの 点の 数え方が かわる 前の セーブなど）、こえない 所まで 経験を おぎなう。ただで 点は ふやさない
// 印 sp：点の 数え方の 版（2＝はじめの spEasy 点は spExp ずつ・そのあと spExp2 ずつ）。これから 数え方を かえる ときは 印で 分ける
function fixPts() {
  let ch = SAVE.sp !== 2; SAVE.sp = 2;
  const used = Math.min(TUNE.spMax, pointsUsed()); if (pointsAll() < used) { SAVE.exp = expFor(used); ch = true; }
  if(pointsUsed()>pointsAll()){ SAVE.tree=prune(SAVE.tree,pointsAll());ch=true; }
  return ch;
}
function writeSave(data) { if (MEMO) return; try { if (!writeRecord(KEY,data,data===SAVE ? save : undefined)) return false; } catch (_) { return false; } }
export function save() { return writeSave(SAVE); }

// どの 表の 物か
export const kitOf = id => GEAR[id] ? 'gear' : CUSTOMS[id] ? 'custom' : SKILLS[id] ? 'skill' : SPECIALS[id] ? 'special' : null;
// 解放処理と連携の候補には、いま手に入る品だけを渡す。
export const dataOf = id => stocked(id,SAVE) ? GEAR[id] || CUSTOMS[id] || SKILLS[id] || SPECIALS[id] || NODES[id] : undefined;

// 素材
export const canPay = cost => !cost || Object.keys(cost).every(k => (SAVE.mats[k] || 0) >= cost[k]);
// 棚の表示と、仕上げの瞬間の再確認で同じ解放条件を使う。
export function canUnlock(id) {
  return !!(typeof id==='string' && !SAVE.own[id] && kitOf(id) && stocked(id,SAVE)
    && availableGear(id,SAVE) && canPay(dataOf(id).cost));
}
export function unlock(id,onSaveError) {
  if (!canUnlock(id)) return false;
  const mats={...SAVE.mats}, cost=dataOf(id).cost;
  for (const k in cost) mats[k]-=cost[k];
  if (writeSave({...SAVE,mats,own:{...SAVE.own,[id]:1}})===false) {
    onSaveError?.(); return false;
  }
  Object.assign(SAVE.mats,mats); SAVE.own[id]=1;
  return true;
}

// 救済も、書き込めたときだけ反映。戦績に結びついた今回の記録はそのまま使う。
export function saveRescue(ids) {
  const P=SAVE.pend;
  if (!P || (!ids.length && Object.values(P.bag).some(n=>n>0)) || ids.length>P.slots || new Set(ids).size!==ids.length) return false;
  const mats={...SAVE.mats}, bag={}, lost={...P.bag};
  let got=0;
  for (const id of ids) {
    if (!Object.hasOwn(lost,id) || !lost[id]) return false;
    bag[id]=lost[id]; got+=bag[id]; mats[id]=(mats[id]||0)+bag[id]; delete lost[id];
  }
  const last=SAVE.last && {...SAVE.last,bag,lost,got};
  if (writeSave({...SAVE,mats,last,pend:null})===false) return false;
  Object.assign(SAVE.mats,mats); SAVE.pend=null;
  if (last) Object.assign(SAVE.last,last);
  return true;
}

// ツリーの ポイント（レベルは 出さない。たまった 経験から 直接）
// はじめの spEasy 点は spExp ずつ・そのあとは spExp2 ずつ（expFor：n 点に いる 数・expNext：次の 1点まで あと いくつ）
export const pointCap=()=>TUNE.spMax+GROW.extra;
export function expFor(n){
  const extra=Math.max(0,n-TUNE.spMax);
  return Math.min(n,TUNE.spEasy)*TUNE.spExp + Math.max(0,n-TUNE.spEasy)*TUNE.spExp2
    + GROW.step*extra*(extra+1)/2;
}
export function pointsAll(){
  let lo=0, hi=pointCap();
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2);
    if(expFor(mid)<=SAVE.exp)lo=mid;
    else hi=mid-1;
  }
  return lo;
}
export const expNext=()=>pointsAll()>=pointCap()?0:expFor(pointsAll()+1)-SAVE.exp;
export const pointsUsed = () => Object.keys(SAVE.tree).reduce((a, id) => a + (NODES[id] ? NODES[id].pt : 0), 0);
export const pointsLeft = () => pointsAll() - pointsUsed();

// カスタムの 穴（8つ）：0・1 武器 2・3 防具 4・5 装飾品1 6・7 装飾品2
export const HOLE_OWNER = ['weapon', 'weapon', 'armor', 'armor', 'acc0', 'acc0', 'acc1', 'acc1'];
export function setCustom(hole, id) {
  if (!Number.isInteger(hole) || !HOLE_OWNER[hole] || (id!==null && !(CUSTOMS[id] && SAVE.own[id]))) return;
  if (id) { const at = SAVE.custom.indexOf(id); if (at >= 0) SAVE.custom[at] = null; }   // 同じ 物は 1か所だけ（うつす）
  SAVE.custom[hole] = id; save();
}

// 試しの ビルド（足りない 物は 解放）
export function applyBuild(name) {
  const b = BUILDS[name]; if (!b) return;
  for (const id of [b.weapon, b.armor, ...b.acc, ...b.custom, ...b.skills, b.special]) if (id) SAVE.own[id] = 1;
  SAVE.gear = { weapon: b.weapon, armor: b.armor, acc: b.acc.slice() };
  SAVE.custom = b.custom.slice(); SAVE.skills = b.skills.slice(); SAVE.special = b.special;
  SAVE.tree = {}; for (const id of b.tree) SAVE.tree[id] = 1;
  SAVE.exp = Math.max(SAVE.exp, expFor(pointCap())); save();
}

// 空の装備枠に残したカスタムは連携にも数えない。
function activeCustoms(s) {
  const g=s.gear, slots={weapon:g.weapon,armor:g.armor,acc0:g.acc[0],acc1:g.acc[1]};
  return s.custom.filter((id,h)=>CUSTOMS[id] && GEAR[slots[HOLE_OWNER[h]]]);
}
export function combinations(s=SAVE, customs=activeCustoms(s)) {
  const kind=GEAR[s.gear.weapon]?.kind;
  return recipes.map(link=>{
    const matches=[link.special ? link.special===s.special : link.skills.some(id=>s.skills.includes(id)),link.customs.some(id=>customs.includes(id)),
      link.acc.some(id=>s.gear.acc.includes(id))];
    if(link.group==='一枠') matches.push(s.gear.acc.filter(Boolean).length===1);
    const count=matches.filter(Boolean).length;
    const bonus=link.kinds.includes(kind)||s.gear.armor===link.armor;
    return {link,matches,count,active:count===matches.length,bonus};
  });
}

// 今の 効果を ぜんぶ 集める（src：どこから）
export function collect(S0 = SAVE) {
  const out = [], g = S0.gear, push = (src, list) => {
    const effects=stars[src] ? starEffects(src,S0) : list;
    for(const fx of effects || [])out.push({fx,src});
  };
  for (const id of [g.weapon, g.armor, ...g.acc]) if (id && GEAR[id]) push(id, GEAR[id].fx);
  const customs=activeCustoms(S0);
  for(const id of customs) push(id,CUSTOMS[id].fx);
  for (const id of S0.skills) if (id && SKILLS[id]) push(id, SKILLS[id].fx);
  for (const id in S0.tree) if (NODES[id]) push(id, NODES[id].fx);
  const resonance=duet(S0.tree);
  if(resonance)push('treeDuet',resonance.fx);
  for(const {link,active,bonus} of combinations(S0,customs)) {
    if(!active) continue;
    const {fx,normal,strong}=link.power || SYNERGY[link.id];
    out.push({src:'link_'+link.id,fx:{...fx,act:{...fx.act,pow:bonus?strong:normal}}});
  }
  return out;
}

// 変換元と表示・戦闘用の最終値を、それぞれ元の数値から一度だけ調整。
function soften(v, knee) {
  return v <= knee ? v : knee + (v - knee) * BALANCE.excessRate;
}
function softenStack(stats) {
  stats.heal = soften(stats.heal, BALANCE.healKnee);
  stats.barrier = soften(stats.barrier, BALANCE.barrierKnee);
}

// ステータスを 計算する（拠点の 表示と 戦いの 両方で 使う）
export function calc(S0 = SAVE) {
  const list = collect(S0), add = {}, mul = {}, convs = [], hooks = [], vs = [], flags = {};
  let elem = 'none';
  for (const { fx, src } of list) {
    if (fx.t === 'add') add[fx.s] = (add[fx.s] || 0) + fx.v;
    else if (fx.t === 'mul') mul[fx.s] = (mul[fx.s] || 0) + fx.v;
    else if (fx.t === 'conv') convs.push(fx);
    else if (fx.t === 'vs') vs.push(fx);
    else if (fx.t === 'elem') elem = fx.v;
    else if (fx.t === 'flag') flags[fx.v] = 1;
    else if (fx.t === 'on') hooks.push({ fx, src });
  }
  const pre = {}, S = {};
  for (const k of STAT_IDS) pre[k] = S[k] = (STATS[k].base + (add[k] || 0)) * (1 + (mul[k] || 0) / 100);
  softenStack(pre);
  for (const c of convs) S[c.to] += Math.min(c.cap ?? 1e9, pre[c.from] * c.v / 100);   // 変換の 前の 値から 1回だけ・上限つき
  softenStack(S);
  if (flags.solo && S.summon > 1) { S.sumPow += (S.summon - 1) * 110; S.summon = 1; }
  for (const k of STAT_IDS) {
    const m = STATS[k].max; if (m != null) S[k] = Math.min(m, S[k]);
    if (STATS[k].u === '.') S[k] = Math.round(S[k] * 10) / 10; else S[k] = Math.round(S[k]);
  }
  S.hp = Math.max(1, S.hp); S.aspd = Math.max(30, S.aspd); S.mspd = Math.max(40, S.mspd); S.summon = Math.max(0, S.summon);
  const wid = S0.gear.weapon || 'ironSword', sp = SPECIALS[S0.special] || SPECIALS.blast;
  return { S, pre, elem, vs, flags, hooks, gear: S0.gear, weapon: wid, W: WEAPONS[GEAR[wid].kind], special: S0.special || 'blast', spCd: sp.cd * (1 - S.cdr / 100) };
}
