// 共有素材（p10）。拾い始めに袋へ1回だけ。通常は番号を通知し、相手が受け取るまで控えを残す。
// 再取得では地面に残る実物と未受領の拾得を分割して送る。撃破以外で出た素材も同じ扱い。
import { NET } from '../data/net.js';
import { DIMS, SPECIAL_MATS } from '../data/dims.js';
import { BOSS_MATS } from '../data/bosses.js';
import { drops, addDrop, grab, credit } from '../drops.js';
import { chunks } from './ledger.js';

const ITEMS = Object.create(null), LIM = 40;
for (const D of Object.values(DIMS)) for (const it of [D.drop, D.rare]) if (it && it.id) ITEMS[it.id] = it;
for (const it of Object.values(SPECIAL_MATS)) ITEMS[it.id] = it;
for (const id of Object.keys(BOSS_MATS)) ITEMS[id] = { id, c: BOSS_MATS[id] };
const r2 = v => Math.round(v * 100) / 100;
const valid = id => Number.isInteger(id) && id > 0 && id < 256e6 && id % 1e6 !== 0;
// タイル境界の整数へ丸めて隣の床になってしまう箇所だけ、元の精度で渡す。
const coord = v => { const n = r2(v); return Number.isInteger(n) ? v : n; };
const record = d => [d.id, d.it.id, d.amount];
const recOf = d => [d.id, d.it.id, d.it.c, d.rare ? 1 : 0, d.amount, coord(d.x), coord(d.z), r2(d.vx), r2(d.vz)];
const amount = v => Math.max(1, Math.min(999, v | 0));
const pos = v => Number.isFinite(+v) ? Math.max(-LIM, Math.min(LIM, +v)) : 0;

// 番号の有効範囲は冒険内。床が落ちたあとに届く拾得のため、品目と数量だけは残す。
// took は二重加算防止、pending は未受領の自分の拾得。受領後は再送しない。
const known = new Map(), took = new Set(), pending = new Map(), early = new Set();
const out = new Set(), receipts = new Set(), loose = [], previousOwners = new Set();
let seq = 0, gen = 0, own = -1, cur = null, M = null, retry = 0;
export function resetLoot(mate) {
  M = mate; cur = null; own = -1; seq = gen = retry = loose.length = 0;
  clearRecords();
}
function clearRecords() {
  for (const cache of [known, took, pending, early, out, receipts, previousOwners]) cache.clear();
}
// 終了済みの相手に未受領分をため続けない。番号はこの冒険の続きから。
export function endSharing() { M = null; loose.length = 0; clearRecords(); }
export function lootGen(g, previous) {
  gen = own = g & 255;
  if (previous != null) previousOwners.add(previous);
  previousOwners.delete(gen);
}
export const mine = () => [...took];
export const pickedCount = () => took.size;

// 計算側の新しい落とし物。撃破に伴う分は敵の知らせ、ほかは d で送る。
export function made(d) {
  d.id = gen * 1e6 + (seq = seq % 999999 + 1);
  // 相手が終了しても、吸い寄せ開始で確定する印として番号は付ける。
  if (!M) return;
  known.set(d.id, record(d));
  const r = recOf(d);
  if (cur) (cur.dp = cur.dp || []).push(r);
  else loose.push(r);
}
export const looseOut = () => loose.length ? ['d', loose.splice(0, 60)] : null;
export function around(e, auth, fn) {
  if (!auth) { fn(); if (e.dp) { land(e.dp); e.dp = null; } return; }
  const previous = cur;
  cur = e; try { fn(); } finally { cur = previous; }
}

// 写しの地面へ。受信内容は素材表と照合し、色も手元の表を使う。
export function land(list, restoring = false) {
  if (!Array.isArray(list)) return;
  const here = list.length > 1 ? new Map(drops.map(d => [d.id, d])) : null;
  for (const r of list) {
    if (!Array.isArray(r) || !valid(r[0]) || took.has(r[0])) continue;
    const id = r[0], it = ITEMS[r[1]], existing = here ? here.get(id) : drops.find(d => d.id === id);
    if (!it || (existing && (!restoring || existing.mag))) continue;
    const d = { id, it, rare: !!r[3], amount: amount(r[4]), x: pos(r[5]), z: pos(r[6]), vx: pos(r[7]), vz: pos(r[8]) };
    // 着地済みの素材を再び跳ねさせず、空中の素材は同じ位置・速度から再開する。
    if (restoring) Object.assign(d, { y: pos(r[9]), vy: pos(r[10]), t: Math.max(0, pos(r[11])) });
    if (existing) {
      Object.assign(existing, d, { fall: false });
      continue;
    }
    known.set(id, record(d));
    if (!addDrop(d)) { picked(d); continue; }
    here?.set(id, drops[drops.length - 1]);
    if (early.delete(id)) matePicked([id]);
  }
}

function remember(id) {
  took.add(id); known.delete(id); early.delete(id);
}
export function picked(d) {
  if (!M || !d.id || took.has(d.id)) return;
  remember(d.id);
  if (!pending.size) retry = NET.syncGap;
  pending.set(d.id, record(d)); out.add(d.id);
}

// 計算側からの再送なら、知らない素材も復元。写しからは手元で発行した番号を使い、
// 引き継ぎ前の進行役が確定済みだった分だけ旧世代の明細を受け付ける。
export function matePicked(rows, auth = false) {
  if (!Array.isArray(rows)) return;
  const here = rows.length > 1 ? new Map(drops.map(d => [d.id, d])) : null;
  for (const row of rows) {
    const id = Array.isArray(row) ? row[0] : row;
    if (!valid(id)) continue;
    if (!took.has(id)) {
      const d = here ? here.get(id) : drops.find(v => v.id === id);
      const saved = known.get(id);
      const canRestore = !auth || previousOwners.has(Math.floor(id / 1e6));
      const rec = saved || (canRestore && Array.isArray(row) && row.length === 3 && row);
      if (d) grab(d, M);
      else if (rec && ITEMS[rec[1]]) credit({ it: ITEMS[rec[1]], amount: amount(rec[2]) });
      else {
        if (!auth) { early.add(id); if (early.size > 400) early.delete(early.values().next().value); }
        continue;
      }
      remember(id);
    }
    // 同時に拾ったときも、受領の返事だけが消えて再送されたときも返す。
    pending.delete(id); out.delete(id); receipts.add(id);
  }
}
export function acknowledge(ids) {
  for (const id of ids) { pending.delete(id); out.delete(id); }
}
export function advance(dt) {
  if (pending.size) retry -= dt;
}
export function messages(auth, force = false) {
  const events = [];
  const resend = force || retry <= 0;
  if (pending.size && (out.size || resend)) {
    const ids = resend ? [...pending.keys()] : [...out];
    // 普段は番号だけ。計算側の再送・帰還直前・進行役交代後には明細も添える。
    const rows = ids.map(id => (auth ? resend : Math.floor(id / 1e6) === own) ? pending.get(id) : id);
    for (const part of chunks(rows, 7000, 400)) events.push(['p', ...part]);
    out.clear();
    if (resend) retry = NET.syncGap;
  }
  if (receipts.size) {
    for (const part of chunks([...receipts], 7000, 400)) events.push(['pa', ...part]);
    receipts.clear();
  }
  return events;
}

// 地面は12要素、拾得済みで相手の受領待ちの明細は3要素。分割と組立は world / ledger。
export function syncOut() {
  return [...drops.filter(d => d.id && !d.mag && !d.fall).map(d => [...recOf(d), r2(d.y), r2(d.vy), r2(d.t)]), ...pending.values()];
}
// 崩壊時は座標を個別に判定し直すと、飛行中の1こまの差で床が分かれる。
export const floorIds = () => drops.filter(d => d.id && !d.mag && !d.fall && !d.credited).map(d => d.id);
export function alignFloor(keep) {
  if (!Array.isArray(keep)) return;
  const ids = new Set(keep);
  for (const d of drops) {
    if (!d.id || d.mag || d.credited) continue;
    if (ids.has(d.id)) d.fall = false;
    else if (!d.fall) { d.fall = true; d.vy = 0; }
  }
}
export function syncIn(rows) {
  const ground = rows.filter(r => Array.isArray(r) && r.length === 12);
  matePicked(rows.filter(r => Array.isArray(r) && r.length === 3));
  alignFloor(ground.map(r => r[0]));
  land(ground, true);
}
// 計算側を交代しても受領待ちの控えと二重加算防止は保つ。
export function yielded() { loose.length = 0; }
