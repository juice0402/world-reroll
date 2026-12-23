// セーブの 手当て：形が こわれて いても、いまは ない 物の id が のこって いても、かならず 開ける ように 直す
// 知らない 物は 外す（はじめの 物に もどす）・数は 0 以上・足りない 項目は はじめの 形で おぎなう。知らない 素材の 数は 消さない（古い 版に もどしても なくならない）
import { GEAR } from './data/gear.js';
import { CUSTOMS, SKILLS, SPECIALS } from './data/kit.js';
import { prune } from './data/tree.js';
import { STARTER_SKILLS } from './data/starter.js';

// 同じ保存先を開いた別の画面が進めたら、古い所持品や図鑑で上書きしない。
// 2つのキーの読込時・書込成功時の文字列を照合。保存形式に版や端末IDは足さない。
const loaded = new Map();
// 読めない原本は保護。再試行するのは確定済みの現在値だけ（購入案や報酬処理は再実行しない）。
const protectedKeys=new Set(), unreadable=new Set(), pending=new Map();
let conflict, status, pair;
// 戦闘前に一度だけ確保する使い捨ての余白。セーブ本体にも書き出しにも含めない。
const reserve='world-reroll.reserve';
export function prepareReturn(main) {
  if (!loaded.has(main) || protectedKeys.size || pending.size) return;
  try {
    if (localStorage.getItem(reserve)==null) localStorage.setItem(reserve,' '.repeat(16384));
  } catch { /* 空きがなければ通常の書込と再試行に任せる */ }
}
export function stageGuide(main,key,book,onSaved) {
  if (!loaded.has(main) || protectedKeys.has(key)) return false;
  pair={main,key,book,onSaved};
  pending.delete(key); // 図鑑単独の再試行も次の本体保存にまとめる
  return true;
}
function put(key,text) {
  try { localStorage.setItem(key,text); }
  catch (e) {
    if (e.name!=='QuotaExceededError' || localStorage.getItem(reserve)==null) throw e;
    localStorage.removeItem(reserve);
    localStorage.setItem(key,text);
  }
}
function writePair(key,text) {
  const old=loaded.get(key), guide=JSON.stringify(pair.book);
  if (old!==text) put(key,text);
  try {
    if (loaded.get(pair.key)!==guide) put(pair.key,guide);
  } catch (err) {
    // 後半が失敗したら、他画面の更新を巻き戻さず直前の記録に戻す。
    if (old!==text && localStorage.getItem(key)===text) {
      if (old==null) localStorage.removeItem(key);
      else localStorage.setItem(key,old);
    }
    throw err;
  }
  loaded.set(key,text);
  loaded.set(pair.key,guide);
  pair.onSaved();
  pair=null;
}
function report() { status?.([...protectedKeys],pending.size,unreadable.size); }
export function protectRecord(key) {
  protectedKeys.add(key);
  pending.delete(key);
  report();
}
export function retryRecords() {
  if (!pending.size) return true;
  for (const retry of [...pending.values()]) retry();
  return !pending.size;
}
export function readRecord(key) {
  if (pair && (key===pair.main || key===pair.key)) pair=null;
  let text;
  try { text=localStorage.getItem(key) ?? null; }
  catch (e) { unreadable.add(key); protectRecord(key); throw e; }
  unreadable.delete(key);
  protectedKeys.delete(key);
  pending.delete(key);
  loaded.set(key,text);
  return text;
}
function current() {
  for (const [key,text] of loaded) if ((localStorage.getItem(key) ?? null)!==text) {
    conflict?.();
    return false;
  }
  return true;
}
export function watchRecords(notify,onStatus) {
  status=onStatus;
  report();
  window.addEventListener('pagehide',retryRecords);
  window.addEventListener('visibilitychange',()=>{ if (document.hidden) retryRecords(); });
  conflict=notify;
  const check=()=>{try { current(); } catch { /* 保存不可は各操作で案内 */ }};
  window.addEventListener('storage',e=>{ if (!e.key || loaded.has(e.key)) check(); });
  window.addEventListener('pageshow',check);
}
export function writeRecord(key,data,retry) {
  // 読み取り拒否の間は別タブとの照合ができないため、両方の書き込みを止める。
  if (unreadable.size || protectedKeys.has(key) || key===pair?.key) return false;
  try {
    const text=JSON.stringify(data);
    if (!current()) return false;
    // 同じ内容でも別画面との照合は省かない。未保存の変更を取り消した場合も下で通知を消す。
    if (key===pair?.main) writePair(key,text);
    else if (loaded.get(key)!==text) {
      put(key,text);
      loaded.set(key,text);
    }
  } catch {
    if (retry && !pending.has(key)) { pending.set(key,retry); report(); }
    return false;
  }
  if (pending.delete(key)) report();
  return true;
}

const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = v => typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(v, 1e9) : 0;
const counts = o => { const r = {}; if (obj(o)) for (const k in o) r[k] = Math.floor(num(o[k])); return r; };
// 一部の行だけが欠けた戦績でも、開ける行と持ち帰り素材を残す。
const rows = a => Array.isArray(a) ? a.filter(r => Array.isArray(r) && r.length===2 &&
  typeof r[0]==='string' && r[0] && Number.isFinite(r[1]) && r[1]>=0) : [];
// 表に ある id だけを n こ（同じ 物は 1か所だけ・足りない 所は null）
const slots = (a, n, table) => { const r = [], seen = new Set(); for (let i = 0; i < n; i++) { const id = Array.isArray(a) ? a[i] : null, ok = typeof id === 'string' && table(id) && !seen.has(id); if (ok) seen.add(id); r.push(ok ? id : null); } return r; };
const gearIn = slot => id => GEAR[id] && GEAR[id].slot === slot;
const build = (s, f) => {   // つけて いる 物（プリセットも 同じ 形）
  const g = obj(s.gear) ? s.gear : {};
  return {
    gear: { weapon: gearIn('weapon')(g.weapon) ? g.weapon : f.gear.weapon, armor: g.armor===null || gearIn('armor')(g.armor) ? g.armor : f.gear.armor, acc: slots(g.acc, 2, gearIn('acc')) },
    custom: slots(s.custom, 8, id => CUSTOMS[id]), skills: slots(s.skills, 3, id => SKILLS[id]),
    special: SPECIALS[s.special] ? s.special : f.special,
    tree: prune(obj(s.tree) ? s.tree : {}),
  };
};

// s：読んだ セーブ（v が 合って いる 物）・f：はじめの セーブ。直した 物を 返す
export function fixSave(s, f) {
  const out = Object.assign({}, f, s, build(s, f));
  out.mats = counts(s.mats); out.exp = num(s.exp);
  out.own = Object.assign({}, f.own); if (obj(s.own)) for (const k in s.own) if (s.own[k]) out.own[k] = 1;
  // はじめの スキルは えらんだ 1つだけ（ただで 足さない）。4つとも ない こわれた セーブだけ 衝撃波を 持たせる
  if (obj(s.own) && STARTER_SKILLS.some(o => s.own[o.id])) for (const o of STARTER_SKILLS) if (!s.own[o.id]) delete out.own[o.id];
  out.last = obj(s.last) ? Object.assign({}, s.last, { bag: counts(s.last.bag), lost: counts(s.last.lost), dmg: rows(s.last.dmg), fires: rows(s.last.fires) }) : null;
  const P = s.pend, bag = obj(P) ? counts(P.bag) : {}; for (const k in bag) if (!bag[k]) delete bag[k];
  if (obj(P) && Object.keys(bag).length && num(P.slots) >= 1) out.pend = { bag, slots: Math.floor(num(P.slots)) }; else if ('pend' in s) out.pend = null;   // 救済を えらぶ とちゅう
  if (typeof s.body !== 'string') out.body = f.body;
  out.opt = Object.assign({}, f.opt, obj(s.opt) ? Object.fromEntries(Object.entries(s.opt).filter(([, v]) => typeof v === 'number' && isFinite(v))) : null);
  if (Array.isArray(s.presets)) out.presets = [0,1,2].map(i => obj(s.presets[i]) ? build(s.presets[i], f) : null); else if ('presets' in s) out.presets = [null, null, null];
  out.sp = s.sp;   // 点の 数え方の 印は 読んだ まま（build.js の fixPts が 見る）
  return out;
}
