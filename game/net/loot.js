// ペアの 落とし物を 共通に する（#114・仕様 6.1「どちらかが 回収した 時点で 双方に 同じ 報酬・取り合いなし・二重回収なし」）
// ・落とし物は 計算する 側だけが 決める（写しの 側の spawnDrop／spawnItem は 何も 出さない＝game/drops.js）。番号 d.id を つけ、
//   たおした 知らせ（k と 控え）に のせて 写しへ（made・around → foes.js の rec の dp）。たおした 以外で 出た 物は 知らせ d で（looseOut）
// ・どちらかが 拾いはじめたら 番号を 相手へ（picked → takeOut の 知らせ p）。受けた 側は その 落とし物が 相手へ 飛んで いき、同じ 物が 入る（matePicked）
// ・同じ 番号は 1人 1回だけ（took＝入った 番号の 控え）。知らせが 届かなかった 分は、そろえ直しで 控えを 見せ合う（syncOut／syncIn・写しからは p で 控えを 送り直す）
// ・計算する 側の 地面に もう ない 落とし物（くずれて 落ちた）は、そろえ直しで 写しの 地面からも 落とす
import { ctx } from '../state.js';
import { DIMS, SPECIAL_MATS } from '../data/dims.js';
import { BOSS_MATS } from '../data/bosses.js';
import { drops, addDrop, grab } from '../drops.js';

const KEEP = 300, took = [], tookSet = new Set(), early = new Set(), out = [], loose = [], ITEMS = Object.create(null), LIM = 40;   // LIM：届いた 位置を フィールドの 中に おさえる
for (const D of Object.values(DIMS)) for (const it of [D.drop, D.rare]) if (it && it.id) ITEMS[it.id] = it;
for (const it of Object.values(SPECIAL_MATS)) ITEMS[it.id] = it;
for (const id of Object.keys(BOSS_MATS)) ITEMS[id] = { id, c: BOSS_MATS[id] };
const r2 = v => Math.round(v * 100) / 100;
let seq = 0, gen = 0, own = -1, cur = null, M = null;   // own：自分が 計算した ときの 世代（まだなら -1）

export function resetLoot(mate) { M = mate; took.length = out.length = loose.length = 0; tookSet.clear(); early.clear(); seq = gen = 0; own = -1; cur = null; }
export const lootGen = g => { gen = own = g & 255; };   // 番号は「世代 × 100万 ＋ 通し番号」：計算する 人が かわっても かぶらない
const remember = id => { if (tookSet.has(id)) return false; took.push(id); tookSet.add(id); if (took.length > KEEP) tookSet.delete(took.shift()); return true; };

// ---- 計算する 側 ----
const recOf = d => [d.id, d.it.id, d.it.c, d.rare ? 1 : 0, d.amount, r2(d.x), r2(d.z), r2(d.vx), r2(d.vz)];
// 落とし物が 出た（game/drops.js から・ctx.onDrop）：番号を つけ、いま たおして いる 敵が いれば その 敵の 控えへ
export function made(d) {
  d.id = gen * 1e6 + (seq = seq % 999999 + 1);
  const r = recOf(d); if (cur) (cur.dp = cur.dp || []).push(r); else loose.push(r);
}
export const looseOut = () => loose.length ? ['d', loose.splice(0, 60)] : null;

// たおした ときの 処理（main.js の ctx.onKill）を つつむ：計算する 側は 出た 落とし物を 敵に つける・写しの 側は 敵に ついて 来た 落とし物を 出す
export function around(e, auth, fn) {
  if (!auth) { fn(); if (e.dp) { land(e.dp); e.dp = null; } return; }
  cur = e; try { fn(); } finally { cur = null; }
}

// ---- 写しの 側 ----
// 計算する 側が 決めた 落とし物を 出す（もう 入った 番号・もう 地面に ある 番号は 出さない）
export function land(list) {
  if (!Array.isArray(list)) return;
  const here = new Set(); for (const d of drops) if (d.id) here.add(d.id);
  for (const r of list) {
    const it = Array.isArray(r) && ITEMS[String(r[1])];   // 表に ない 物・こわれた 行は 出さない（届いた 物は そのまま 信じない）
    if (!it || !Number.isInteger(r[0]) || r[0] <= 0 || tookSet.has(r[0]) || here.has(r[0])) continue;
    const n = v => Number.isFinite(+v) ? Math.max(-LIM, Math.min(LIM, +v)) : 0;
    here.add(r[0]);
    const on = addDrop({ id: r[0], it, rare: !!r[3], amount: Math.max(1, Math.min(999, r[4] | 0)), x: n(r[5]), z: n(r[6]), vx: n(r[7]), vz: n(r[8]) });
    if (!on) picked({ id: r[0] });   // 地面が いっぱいで そのまま 持ち物へ 入った：拾った ことに して 相手へ
    else if (early.delete(r[0])) { remember(r[0]); grab(r[0], M); }   // 相手が 先に 拾って いた 物（知らせが 先に 届いた）：出して すぐ 相手へ 飛ぶ
  }
}

// ---- どちらも ----
// 自分が 拾いはじめた（game/drops.js から・ctx.onGrab）
export function picked(d) { if (d.id && remember(d.id)) out.push(d.id); }
export const takeOut = () => out.length ? ['p', ...out.splice(0, 400)] : null;
// 相手が 拾った：自分の 地面の 同じ 番号が 相手へ 飛んで いき、同じ 物が 入る。番号は 控えて、あとから 届いても 出さない
export function matePicked(ids) {
  if (!Array.isArray(ids)) return;
  for (const id of ids) {
    if (!Number.isInteger(id) || id <= 0 || tookSet.has(id)) continue;
    if (drops.some(d => d.id === id)) { remember(id); grab(id, M); }
    else { early.add(id); if (early.size > KEEP) early.delete(early.values().next().value); }   // まだ 出て いない 物：出た ときに 入れる（land）
  }
}
// そろえ直し：計算する 側の「地面に ある 番号」と「入った 番号の 控え」
export const syncOut = () => ({ g: drops.filter(d => d.id && !d.fall).map(d => d.id), t: took.slice() });
export function syncIn(o) {
  if (!o) return;
  matePicked(o.t);
  if (!Array.isArray(o.g)) return;
  const G = new Set(o.g);
  for (const d of drops) {
    if (!d.id || d.mag || d.fall || G.has(d.id)) continue;
    if ((d.id / 1e6 | 0) === own) d.id = 0;   // 自分が 計算して いた 間に 出した 物で、相手は 知らない：番号を 外して 自分だけの 物に（拾えば 自分に 入る）
    else { d.fall = true; d.vy = 0; }         // 計算する 側では もう 落ちた
  }
}
export const mine = () => took.slice();
// 計算 → 写し（もどって 来た）：まだ 送って いない 知らせは すてる（手元の 落とし物は、次の そろえ直し syncIn で 合わせる）
export function yielded() { out.length = loose.length = 0; }
