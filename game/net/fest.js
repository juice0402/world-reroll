// 突発イベントを ペアで そろえる（p16）。拾い物（強化の しるし・時間の オーブ）は 計算する 側だけが 出して 番号を つけ、写しへ 送る
//   強化の しるし：1個を 2人で 見る・拾った 人だけに 効果（早い者勝ち・12/22 しょーくん）。大磁石と 次元の 核も 拾った 人の 所へ 集まる（素材は もともと 共通）
//   オーブと 次元の 核の 秒：どちらが 拾っても、計算する 側の ゲージに 1回だけ（写しは 見た目だけ 飛ばして、拾った 番号を 送る）
//   イベントの はじまり：中身と「世界の祝福」の 3つを 計算する 側が 決めて 送る（写しは 自分では 始めない）
// 便り：計算 → 写し fg [ロール, 行…]（出た）・fx [ロール, 番号…]（なくなった）・fe [ロール, ids, 祝福]／写し → 計算 fp [ロール, 番号…]（拾った）
// そろえ直し：落とし物の 列に 'F'（頭）と 'f'（地面の 1個）の 行を まぜる（頭の 文字で 見分ける・game/net/world.js の sendSync・applySync）
// ゲームの 口は game/festival.js だけ（made・taken・began・join）。ソロと 相手が ぬけた あとは 何も しない
import { ctx } from '../state.js';
import { FEST as F, TUNE } from '../data/tune.js';
import { EVENTS, TOKENS } from '../data/festival.js';
import { ring } from '../fx3d.js';

const LIM = 40, r2 = v => Math.round(v * 100) / 100, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const queue = [], claims = [];   // queue：計算する 側が 送る 知らせ［種類, ロール, 中身］／claims：写しが 拾った［番号, ロール, 秒］
let M = null, gen = 0, seq = 0, early = null;   // early：自分の イベントが まだ 始まって いない ロールに 届いた 分
export function resetFest(mate) { M = mate || null; gen = seq = 0; queue.length = claims.length = 0; early = null; }
// 計算する 側に なった・写しに もどった（world.js の setAuth）。引きついだ ときは、まだ 送って いない 自分の 拾得を 自分の ゲージへ
export function festRole(auth, g) {
  queue.length = 0; early = null;
  if (!auth) return;
  gen = g & 255;
  let sec = 0; for (const c of claims) sec += c[2];
  claims.length = 0; addGauge(sec);
}
const sharing = auth => !!M && !ctx.puppet === auth;
const secOf = o => o.id ? (o.id === 'core' ? F.coreSeconds : 0) : o.sec;
const row = o => [o.n, o.id || o.rank, r2(o.x), r2(o.z), o.id ? 0 : r2(o.sec)];
function addGauge(sec) {
  const R = ctx.R;
  if (sec > 0 && R && R.phase === 'hunt') R.gauge = Math.min(1, R.gauge + sec / TUNE.gaugeSec);
}

// ── ゲームから（game/festival.js）
export function made(s, o) {
  if (!sharing(true)) return;
  o.n = gen * 1e6 + (seq = seq % 999999 + 1);
  queue.push(['g', s.roll, row(o)]);
}
// 自分が 拾った・あふれて 消した
export function taken(s, o) {
  if (!M || !o.n || o.to) return;
  if (ctx.puppet) claims.push([o.n, s.roll, secOf(o)]);
  else queue.push(['x', s.roll, o.n]);
}
export function began(s, ids, ex) {
  if (sharing(true)) queue.push(['e', s.roll, [ids, ex || []]]);
}
// 写し：この ロールの イベントが 始まる 前に 届いて いた 分を 入れる
export function join(s) {
  const e = early;
  if (!e || e.roll > s.roll) return;
  early = null;
  if (e.roll === s.roll && sharing(false)) for (const ev of e.list) apply(s, ev);
}

// ── 送る（game/net/world.js）
export function out() {
  if (!queue.length) return queue;
  const ev = []; let last = null;
  for (const [k, roll, v] of queue) {
    if (k === 'e') { ev.push(['fe', roll, v[0], v[1]]); last = null; continue; }
    if (!last || last[0] !== 'f' + k || last[1] !== roll || last.length > 40) ev.push(last = ['f' + k, roll]);
    last.push(v);
  }
  queue.length = 0; return ev;
}
export function claimsOut() {
  if (!claims.length) return claims;
  const ev = []; let last = null;
  for (const [n, roll] of claims) {
    if (!last || last[1] !== roll || last.length > 60) ev.push(last = ['fp', roll]);
    last.push(n);
  }
  claims.length = 0; return ev;
}
export function syncOut() {
  const s = ctx.fest;
  if (!sharing(true) || !s) return [];
  const on = s.started != null;
  return [['F', s.roll, on ? [s.ids, s.bless || []] : null, on ? r2(s.t - s.started) : 0], ...s.ground.filter(o => o.n && !o.to).map(o => ['f', ...row(o), 1])];
}

// ── 受ける
const pos = v => Number.isFinite(+v) ? Math.max(-LIM, Math.min(LIM, +v)) : 0;
const names = v => Array.isArray(v) ? v.filter(id => typeof id === 'string' && own(EVENTS, id)).slice(0, 6) : [];
function read(r) {
  if (!Array.isArray(r) || !Number.isInteger(r[0]) || r[0] <= 0) return null;
  const o = { n: r[0], x: pos(r[2]), z: pos(r[3]), t: r[5] ? 1 : 0 };
  if (typeof r[1] === 'string') return own(TOKENS, r[1]) ? Object.assign(o, { id: r[1] }) : null;
  if (!Number.isInteger(r[1]) || r[1] < 0 || r[1] > 3) return null;
  return Object.assign(o, { rank: r[1], sec: Math.max(0, Math.min(60, +r[4] || 0)) });
}
// 相手が 拾った：しるしは その 場で 消える・オーブは 相手へ 飛ぶ（festival.js の collect が 動かして 消す）
function leave(s, n) {
  const i = s.ground.findIndex(o => o.n === n && !o.to);
  if (i < 0) return null;
  const o = s.ground[i];
  if (o.id) { s.ground.splice(i, 1); ring(o.x, o.z, .3, 2.6, .45, 0xffea96, .8); }
  else { o.to = M; o.mag = true; }
  return o;
}
function begin(s, v, age) {
  const ids = Array.isArray(v) ? names(v[0]) : [];
  if (ids.length && s.started == null) s.begin = { ids, ex: names(v[1]), age: Math.max(0, +age || 0) };
}
function apply(s, e) {
  if (e[0] === 'fg') {
    for (const r of e.slice(2)) {
      const o = read(r);
      if (!o || s.ground.length >= F.orbMax + 8 || s.ground.some(q => q.n === o.n)) continue;
      s.ground.push(o);
      if (o.id) ring(o.x, o.z, .1, 1.4, .6, 0xffdc72, .9);
    }
  } else if (e[0] === 'fx') for (const n of e.slice(2)) leave(s, n);
  else if (e[0] === 'fe') begin(s, [e[2], e[3]], 0);
  else if (e[0] === 'fs') {
    // そろえ直し：地面は 計算する 側の 物に 入れかえる（手元で 飛んで いる 物は そのまま・自分が 拾って まだ 送って いない 物は もどさない）
    const old = new Map(s.ground.map(o => [o.n, o])), mine = new Set(claims.map(c => c[0])), next = [];
    for (const r of e[3]) { const o = old.get(r[0]) || (mine.has(r[0]) ? null : read(r)); if (o) next.push(o); }
    s.ground = next;
    begin(s, e[2][2], e[2][3]);
  }
}
// auth＝計算する 側が 写しから 受けた（fp だけ）。写しは ロールが 合わなければ 取って おく
export function take(e, auth) {
  if (!M || !Array.isArray(e) || typeof e[0] !== 'string' || e[0][0] !== 'f' || !Number.isInteger(e[1])) return;
  const s = ctx.fest && ctx.fest.roll === e[1] ? ctx.fest : null;
  if (auth) {
    if (e[0] !== 'fp' || ctx.puppet || !s) return;
    let sec = 0;
    for (const n of e.slice(2)) { const o = leave(s, n); if (o) sec += secOf(o); }
    return addGauge(sec);
  }
  if (!ctx.puppet) return;
  if (s) return apply(s, e);
  if (!early || early.roll !== e[1]) early = { roll: e[1], list: [] };
  if (early.list.length < 200) early.list.push(e);
}
export function syncIn(rows) {
  if (!M || !Array.isArray(rows)) return;
  const head = rows.find(r => Array.isArray(r) && r[0] === 'F' && Number.isInteger(r[1]));
  if (!head) return;
  early = null;
  take(['fs', head[1], head, rows.filter(r => Array.isArray(r) && r[0] === 'f').map(r => r.slice(1))], false);
}
