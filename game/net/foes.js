import { BOXES,GIFTS } from '../data/battle/chests.js';
import { announce } from '../festivalHud.js';
import { BATTLE } from '../data/battle/tune.js';
// ペアの 敵を そろえる（#106）。計算する 側（ホスト）は 敵に 通し番号 id を つけて 知らせ、写しの 側は 同じ 形の e を 持って 届いた 動きに 寄せる
// ここは 敵の 出し入れだけ。だれが 計算するか・知らせの 送り受け・ロールは game/net/world.js／詰め方は game/net/pack.js
//   ホスト：hostScan（新しい 敵に id・人数の 補正・生まれた／たおした 知らせ）・hostSnap（まとめ）・hostHits（相手の ダメージ）・hostStatus（相手が かけた 状態）・aim（近い ほうを ねらう）
//   写し：guestSpawn・guestSnap・guestKill・guestStep（毎こま）・guestHit（当てた ぶんを ためる）・guestFlush（送る）・guestStatus
//   入れかわり：adopt（写し → 計算）・release（計算 → 写し：手元の 敵は 落として そろえ直す）
import { ctx } from '../state.js';
import { NET } from '../data/net.js';
import { TUNE, BALANCE } from '../data/tune.js';
import { FOES } from '../data/foes.js';
import { foes, spawnFoe, hitFoe, dismiss } from '../enemies.js';
import { difficulty } from '../difficulty.js';
import { showEncounter } from '../rare.js';
import { packFoes, packHits, MODES, FLAG, POS, ahead } from './pack.js';

const byId = new Map(), acc = new Map(), pend = [], stat = new Map(), gone = new Map();
let urgent = false;
export const pendingKill = () => urgent;
export const serial = () => snapN ? (snapN - 1) % 255 + 1 : 0;
const missing = new Map(), rows = [], batch = [];
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
let seq = 0, ack = 0, hitSeq = 0, snapN = 0, T = 0, lastSnap = 0, quiet = false, M = null;

export function resetFoes(mate) { frozen = null; urgent = false; M = mate; byId.clear(); acc.clear(); gone.clear(); missing.clear(); pend.length = 0; stat.clear(); seq = ack = hitSeq = snapN = 0; T = lastSnap = 0; quiet = false; }
export function index() { byId.clear(); for (const e of foes) if (e.id) byId.set(e.id, e); }
export const foeOf = id => byId.get(id);
export const tickFoes = dt => { T += dt; };

// ---- 計算する 側 ----
// 近い ほうの 人を ねらう（少しの 差では かえない）。相手が いない・たおれた ときは 自分
export function aim(e) {
  const P = ctx.P; if (!M || !M.on || M.down) return e.tg = P;
  if (P.down) return e.tg = M;
  const a = (P.pos.x - e.x) ** 2 + (P.pos.z - e.z) ** 2, b = (M.pos.x - e.x) ** 2 + (M.pos.z - e.z) ** 2;
  return e.tg = e.tg === M ? (a * 1.3 < b ? P : M) : (b * 1.3 < a ? M : P);
}
export const farOf = (x, z) => { const P = ctx.P.pos, a = Math.hypot(x - P.x, z - P.z); return M && M.on ? Math.min(a, Math.hypot(x - M.pos.x, z - M.pos.z)) : a; };

// 出現・復帰と定期便で丸め方をそろえ、止まった敵が次の便で微動しないようにする。
const coord = v => Math.round(v * POS) / POS;
const rec = e => {
  const o = { i: e.id, k: e.k, d: e.dim, x: coord(e.x), z: coord(e.z), h: Math.max(.001, r1(e.hp)), m: r1(e.max), p: r3(e.pow), l: e.lv, dr: r2(Math.max(0, e.drop)) };
  if(e.box){o.box=e.box;o.run=e.run||0;}
  if (e.receipt) o.hit = e.receipt;
  if (e.big) o.b = e.big; if (e.enc) o.e = 1; if (e.festival) { o.f = e.festival; o.pl = e.pal; } if (e.prize) o.pz = e.prize;
  if (e.by && e.by.id) o.by = e.by.id; if (e.master && e.master.id) o.ms = e.master.id;
  // 落とし物は通常の k にだけ添える。再取得では拾得・崩壊を反映した現在の床を送る。
  return o;
};
// 毎こま：新しい 敵に 番号を つけ（2人ぶんの HP に）、生まれた・たおした・消えた を out へ
export function hostScan(out, crowd, book) {
  let killed = false;
  for (const e of foes) {
    if (!e.id) {
      e.id = seq = seq % 65000 + 1; e.lv = ctx.R.roll;
      if (crowd !== 1 && !e.d.loot && e.hp > 0) { e.hp *= crowd; e.max *= crowd; e.pow *= BATTLE.pair; }
      out?.push(['s', rec(e)]);e.boxChanged=false;
    }else if(e.boxChanged){
      out?.push(['s',rec(e)]);e.boxChanged=false;
    }
    if (out && e.hp <= 0 && !e.told) {
      e.told = 1;
      const by = e.ko === 'mate' ? 1 : 0;
      if (!e.ko) { out.push(['x', e.id]); continue; }
      killed = true;
      const notice = ['k', e.id, by, r1(e.kx), r1(e.kz), book?.record(rec(e), by)];
      if (e.receipt || e.dp) notice.push(e.receipt || null); if (e.dp) notice.push(e.dp);
      out.push(notice);
    }
  }
  return killed;
}
// 崩壊時は位置の定期便が送信待ちでも、落下が決まった敵を同じ知らせで伝える。
export const fallingIds = () => foes.filter(e => e.id && e.hp > 0 && e.fall).map(e => e.id);
export const allRecs = () => foes.filter(e => e.id && e.hp > 0 && !e.fall).map(rec);
export const living = () => { let n = 0; for (const e of foes) if (e.hp > 0 && !e.fall && !e.d.loot) n++; return n; };   // 生きて いる 敵（宝箱は 数えない）
// 敵の まとめ（気づいて いない 敵と 宝箱は NET.idleEvery 回に 1回）
// 3択の停止中だけ前回と照合。先頭2回と終了直前、通知や攻撃確認が進んだ時は省かない。
// 位置だけでなくHP・向き・動作・状態も同じ敵を対象にし、待機敵と同じ周期で絶対値を再掲。
let frozen = null;
function lockedRows(h, full) {
  const r = ctx.R;
  if (r?.phase !== 'warn') { frozen = null; return null; }
  if (full || !frozen || frozen.cards !== r.cands || frozen.gen !== h.gen ||
      frozen.run !== h.run || frozen.ev !== h.ev || frozen.ack !== ack) {
    frozen = { cards:r.cands, gen:h.gen, run:h.run, ev:h.ev, ack, first:snapN, rows:new WeakMap() };
  }
  return frozen;
}
function unchanged(cache, e, row) {
  const prev = cache.rows.get(e);
  if (!prev || prev.id !== row.id || prev.x !== row.x || prev.z !== row.z || prev.ry !== row.ry ||
      prev.hp !== row.hp || prev.mode !== row.mode || prev.k !== row.k || prev.flags !== row.flags) {
    cache.rows.set(e, { ...row });
    return false;
  }
  return snapN > cache.first + 1 && ctx.R.warn - ctx.R.t > 1 / NET.idleHz &&
    (e.id + snapN) % NET.idleEvery !== 0;
}
export function hostSnap(h, full = false) {
  // 数値だけの作業行は使い回す。送信する ArrayBuffer は毎回独立
  batch.length = 0; let n = 0; snapN++;
  const lock = lockedRows(h, full);
  for (const e of foes) {
    if (!e.id || e.hp <= 0) continue; n++;
    const d = e.d, calm = !e.run && e.drop <= 0 && !e.fall && (d.act === 'idle' || (e.pk && !e.pk.aggro));
    if (!full && calm && (e.id + snapN) % NET.idleEvery) continue;
    const aimed = d.act === 'shoot' && e.cd < .4 && e.mode === 'walk' && !!e.pk && e.pk.aggro, mode = Math.max(0, MODES.indexOf(e.mode));
    const row = rows[batch.length] ||= {};
    row.id = e.id; row.x = e.x; row.z = e.z; row.ry = e.ry; row.hp = e.hp / e.max; row.mode = mode;
    row.k = aimed ? 1 - Math.max(0, e.cd) / .4 : mode ? 1 - e.mt / (e.mw || 1) : 0;
    row.flags = (!e.pk || e.pk.aggro ? FLAG.aggro : 0) | (e.alt ? FLAG.alt : 0) | (e.frz > 0 ? FLAG.frz : 0) | (e.psn > 0 ? FLAG.psn : 0) | (e.brn > 0 ? FLAG.brn : 0) | (e.fall ? FLAG.fall : 0) | (aimed ? FLAG.aim : 0) | (e.tell ? FLAG.tell : 0);
    if (lock && unchanged(lock, e, row)) continue;
    batch.push(row);
  }
  h.serial = serial(); h.count = n; h.ack = ack; return packFoes(h, batch);
}
// 相手が 当てた ぶん（u＝unpackHits の 結果）
export function hostHits(u) {
  if (!ahead(u.h.seq, ack)) return;   // 同じ便を二度当てない（65535 の次は 0）
  index(); let killed = false;
  for (const q of u.list) {
    const e = byId.get(q.id);
    if (!e || e.hp <= 0 || e.fall || !(q.dmg > 0) || !Number.isFinite(q.dmg)) continue;
    const before = e.hp;
    if (hitFoe(e, q.dmg, q.kx, q.kz, 'mate', null)) {
      // どの便の何点目で倒れたかだけ返し、技の情報は攻撃側に残す。
      e.receipt = [u.h.seq, before];
      killed = true;
    }
  }
  ack = u.h.seq;
  return killed;
}
// 相手が かけた 状態（毒と 燃焼の ダメージは かけた 人の 数 val で 数える）
export function hostStatus(id, kind, sec, val) {
  const e = byId.get(id); if (!e || e.hp <= 0 || !(sec > 0)) return; sec = Math.min(sec, 30);
  if (kind === 'frz') { if (e.thawUntil > ctx.t) return; e.frz = Math.max(e.frz || 0, sec); if (e.d.boss) e.thawUntil = ctx.t + e.frz + BALANCE.thaw; }
  else if (kind === 'psn' || kind === 'brn') { if (!(val > 0)) return; e[kind] = Math.max(e[kind] || 0, sec); e[kind + 'D'] = val; e[kind + 'N'] = 1; e[kind + 'T'] = e[kind + 'T'] || .5; }
  else if (kind === 'stg') { if (!e.d.boss && !e.big) e.stg = Math.max(e.stg || 0, ctx.t + sec); }
  else if (kind === 'slw') e.slw = ctx.t + sec;
}
export const ownStatus = (e, kind) => { e[kind + 'N'] = 0; };   // 自分が かけ直した：自分の 数で 数える
export const mateDot = (e, kind) => { if (!e[kind + 'N']) return false; hitFoe(e, e[kind + 'D'], 0, 0, 'mate', null); return true; };

// ---- 写しの 側 ----
export function resetPrediction() {
  urgent = false;
  acc.clear(); pend.length = 0; stat.clear();
  gone.clear();
  for (const e of foes) {
    if (e.fall || e.hp <= 0) e.id = 0;
    e.finHit = null;
  }
}
// 実測の往復時間ぶん待つ。確認番号が来る前の一時的な遅れだけで取り直さない。
export const stalled = (rtt = 0) => pend.length && T - pend[0].at > NET.syncGap + rtt;
export function countDiff(n) {
  for (const e of byId.values()) if (e.hp > 0) n--;
  return n !== 0;
}
// 通信が切れている間に生まれて倒された敵も、同じ撃破処理を通す。
export function confirm(id, by, kx, kz, o, hit = o?.hit, dp = null) {
  let e = byId.get(id);
  if (!e || e.hp <= 0 || e.fall) {
    if (!o) return false;
    byId.delete(id); gone.delete(id);
    guestSpawn({ ...o, h: 1, dr: 0, e: 0 });
    e = byId.get(id);
    if (!e) return false;
  }
  if (o) { e.x = o.x; e.z = o.z; if(o.box)readBox(e,o); }
  if (by && Array.isArray(hit)) {
    const [seq, hp] = hit;
    const q = pend.find(p => p.seq === seq)?.list.find(item => item.id === id);
    if (q) e.finHit = q.chain?.find(item => item.end >= hp) || q;
  }
  if (dp) e.dp = dp;
  const roll = ctx.R.roll;
  if (e.big?.boss) ctx.R.roll = e.lv;
  try { guestKill(id, by, kx, kz); } finally { ctx.R.roll = roll; }
  return true;
}

function readBox(e,o){
  const b=o.box;
  if(e.d.loot && b && Number.isInteger(b.tier) && BOXES[b.tier] && Array.isArray(b.gifts) && b.gifts.length<=4 && b.gifts.every(k=>Object.hasOwn(GIFTS,k))){
    if(o.run && !e.run && ctx.fest)announce(ctx.fest,'core','逃げる宝箱！ 追いつけ！');
    e.box=b;e.run=Number.isFinite(o.run)?o.run:0;e.pal=BOXES[b.tier][2];
  }
}
export function guestSpawn(o) {
  if (!o || !FOES[o.k] || !(o.i > 0)) return;
  if (gone.get(o.i) > T) return;   // たおした ばかりの 敵は 出し直さない
  let e = byId.get(o.i);
  if (!e) { e = spawnFoe(o.k, o.d, o.x, o.z, null, 0, 2); if (!e) return; byId.set(o.i, e); } else if (e.hp <= 0) return;
  missing.delete(o.i);
  Object.assign(e, { id: o.i, x: o.x, z: o.z, lv: o.l, level: difficulty(o.l || 0), hp: o.h, confirmedHp: o.h, max: o.m, pow: o.p, drop: o.dr, pk: { aggro: false }, gap: 0, netSpan: 0, netTail: 0, nvx: 0, nvz: 0, nry: e.ry, kr: 2, sk: 0, snapAt: T, seenT: T, pend: 0, mark: 1 });
  if (!(o.dr > 0)) e.y = 0;
  if (o.f) { e.festival = o.f; if (o.pl) e.pal = o.pl; } if (o.pz) e.prize = o.pz;
  if (o.by) e.by = byId.get(o.by) || null; if (o.ms) e.master = byId.get(o.ms) || null;
  if(o.box)readBox(e,o);
  if (o.b && !e.big) { e.big = o.b; ctx.bigs.push(e); if (o.b.boss) e.arrived = ctx.t; }
  if (o.e && !e.enc) { e.enc = 1; showEncounter(e); }
}
// そろえ直し：はじめに しるしを 消し、届いた 敵に しるし → さいごに しるしの ない 写しを 消す
export function syncBegin() { index(); for (const e of foes) e.mark = 0; }
export function syncEnd() { for (const e of foes) if (!e.mark && e.hp > 0) { e.hp = 0; e.dead = -1; } missing.clear(); lastSnap = T; }

const flag = (e, k, on) => { if (on) e[k] = Math.max(e[k] || 0, .35); else if (!(e[k + 'H'] > T)) e[k] = 0; };
// 確認済みでも上限超過でも、控えから外した攻撃は次のHPに二重に反映しない。
function retireHit() {
  for (const q of pend.shift().list) {
    const e = byId.get(q.id);
    if (e) e.pend = pend.length ? Math.max(0, (e.pend || 0) - q.dmg) : (acc.get(q.id)?.dmg || 0);
  }
}
// まとめが 届いた（u＝unpackFoes の 結果）。返す：知らない 敵が つづいて いる 回数（多ければ そろえ直しを たのむ）
export function guestSnap(u) {
  index();
  while (pend.length && !ahead(pend[0].seq, u.h.ack)) retireHit();
  const locked = ctx.R?.phase === 'warn';
  let span = 0; lastSnap = T; snapN++;
  // 待機中の敵は毎回は届かない。同じ番号を見失った期間だけ数え、単発の抜けは忘れる
  for (const [id, m] of missing) if (snapN - m.last > NET.idleEvery) missing.delete(id);
  if (gone.size > 300) for (const [id, t] of gone) if (t < T) gone.delete(id);
  for (const s of u.list) {
    const e = byId.get(s.id);
    if (!e) {
      if (gone.get(s.id) > T) continue;
      let m = missing.get(s.id);
      if (!m) missing.set(s.id, m = { first: snapN });
      m.last = snapN; span = Math.max(span, snapN - m.first + 1);
      continue;
    }
    e.seenT = T; if (e.hp <= 0) continue;
    e.confirmedHp = Math.max(e.max * 1e-6, s.hp * e.max);
    if (!e.pend) e.finHit = null;
    const hp = Math.max(e.max * 1e-6, e.confirmedHp - (e.pend || 0)), f = s.flags;   // まだ 返事の 来ない 自分の ぶんは 引いて 見せる（もどって 見えない）
    if (hp < e.hp - e.max / 20000 - .01) { e.fl = Math.max(e.fl, .7); e.st = Math.max(e.st, .6); }   // 相手が 当てた
    e.hp = hp;
    const gap = Math.max(.06, Math.min(.6, T - e.snapAt)), dx = s.x - e.x, dz = s.z - e.z; e.snapAt = T;
    const interval = 1 / NET.foeHz, active = !!(f & FLAG.aggro);
    const walking = active && e.pk.aggro && !s.mode && !(f & (FLAG.aim | FLAG.tell | FLAG.fall | FLAG.frz));
    // 停止中は次の歩行補間が来ない。最後の位置・向きを反映し、同じ便では描き直さない。
    if (locked) {
      if (dx || dz || e.ry !== s.ry) ctx.R.redraw = true;
      e.ry = s.ry;
    }
    if (locked || (e.d.act === 'idle' && !e.run) || (f & FLAG.fall) || dx * dx + dz * dz > 25 || e.drop > 0) {
      e.x = s.x; e.z = s.z; e.nvx = e.nvz = e.vx = e.vz = e.gap = e.netSpan = e.netTail = 0;
    } else {
      // 歩行中は直近の長い受信間隔を覚え、短い便の直後に止まるのを防ぐ。
      // 余裕は最大1便分。予兆や突進、気づいた瞬間には持ち越さず、届いた位置も越えない。
      const extra = Math.max(0, (e.netSpan || 0) - interval);
      e.netSpan = walking ? Math.min(2 * interval, Math.max(gap, interval + extra * (1 - gap / NET.foeJitter))) : 0;
      if (!walking) e.netTail = 0;
      else if (gap >= 2 * interval) e.netTail = T + NET.foeJitter;
      e.gap = active ? e.netSpan || interval : Math.max(gap, interval);
      e.vx = e.nvx = dx / e.gap; e.vz = e.nvz = dz / e.gap;
    }
    e.nry = s.ry; e.pk.aggro = !!(f & FLAG.aggro); e.alt = !!(f & FLAG.alt);
    flag(e, 'frz', f & FLAG.frz); flag(e, 'psn', f & FLAG.psn); flag(e, 'brn', f & FLAG.brn);
    if (f & FLAG.fall && !e.fall) { e.fall = true; e.vy = 0; }
    e.tell = f & FLAG.tell ? e.tell || {} : null;
    if (f & FLAG.aim) { e.mode = 'walk'; e.cd = (1 - s.k) * .4; }
    else {
      const md = MODES[s.mode] || 'walk'; e.cd = 1;
      if (md !== e.mode) { e.mode = md; e.mw = 1; e.mt = 1 - s.k; e.kr = 2; }
      else if (md !== 'walk') { if (s.k > e.sk) e.kr = (s.k - e.sk) / gap; if (Math.abs(1 - s.k - e.mt) > .2) e.mt = 1 - s.k; }
      e.sk = s.k;
    }
  }
  return span;
}
// 毎こま（game/enemies.js の updFoes から・ctx.puppet）：届いた 位置へ 寄せる・動きの 進み・状態の 時計
export function guestStep(e, dt) {
  if (lastSnap - e.seenT > NET.foeGone) { e.hp = 0; e.dead = -1; return; }   // ホストの 所から いなく なった
  if (e.frz > 0) e.frz -= dt; if (e.psn > 0) e.psn -= dt; if (e.brn > 0) e.brn -= dt;
  if (e.gap > 0) {
    // 2便以上空く歩行だけ、残り距離を徐々に詰める。届いた位置を越えて予測しない。
    const tail = e.netTail > T && e.gap > 1e-4;
    const k = Math.min(dt, tail ? e.gap * dt / (NET.foeTail + dt) : e.gap);
    e.x += e.nvx * k; e.z += e.nvz * k; e.gap -= k;
    // 描画の歩行判定はこのこまに進んだ速さ。到着したこまで足だけ止めない
    if (k < dt) { e.vx = e.nvx * (k / dt); e.vz = e.nvz * (k / dt); }
  } else e.vx = e.vz = 0;
  // 逃走の補間中もノックバックで箱の位置をずらさない。
  if(e.run)e.run=Math.max(.001,e.run-dt);
  if (e.d.act === 'idle') e.kx = e.kz = 0;
  e.x += e.kx * dt; e.z += e.kz * dt; e.kx *= Math.max(0, 1 - dt * 8); e.kz *= Math.max(0, 1 - dt * 8);   // 自分が はじいた ぶんは すぐ 見せる
  if (e.mode !== 'walk') e.mt = Math.max(0, e.mt - dt * e.kr);
  let a = e.nry - e.ry; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
  e.ry += a * Math.min(1, dt * 14); e.y = 0;
}
// 自分が 当てた（game/enemies.js の hitFoe から・ctx.onHit）：手元の HP は すぐ へる。ホストへは まとめて 送る
export function guestHit(e, dmg, kx, kz, src, meta, live) {
  if (quiet === e || !e.id || !(dmg > 0)) return;
  if (live === false) return 'offline';
  let q = acc.get(e.id); if (!q) acc.set(e.id, q = { id: e.id, dmg: 0, kx: 0, kz: 0 });
  // 1発なら追加配列なし。連撃の時だけ区切りを残し、最後の一撃を q に置く。
  if (q.dmg) (q.chain ||= []).push({ end: q.dmg, src: q.src, meta: q.meta });
  q.src = src; q.meta = meta;
  q.dmg += dmg; q.kx += kx; q.kz += kz; e.pend = (e.pend || 0) + dmg;
  if (dmg < e.hp) return false;
  if (!e.finHit) { e.finHit = { src, meta }; urgent = true; }
  return true;
}
// ホストが たおしたと 決めた（by 1＝自分・0＝相手）：まだ 手元で 生きて いれば たおす
export function guestKill(id, by, kx, kz) {
  missing.delete(id);
  const e = byId.get(id); gone.set(id, T + 3); if (!e || e.hp <= 0) return;
  quiet = e;   // 確認した一撃だけを送り返さない。撃破から連鎖した別の敵への攻撃は送る。
  try {
    hitFoe(e, e.hp + 1, kx || 0, kz || 0, by ? e.finHit?.src || 'atk' : 'mate', by ? e.finHit?.meta || { depth: 1 } : null);
    if (e.big?.boss && ctx.R.post) ctx.R.bossDown = false;
  } finally { quiet = false; }
}
export function guestGone(id) { missing.delete(id); const e = byId.get(id); if (e) dismiss(e); }
// かけた 状態（game/proc.js から・ctx.onStatus）
export function guestStatus(e, kind) {
  if (!e.id) return; const S = ctx.B.S; e[kind + 'H'] = T + .8;
  const val = kind === 'psn' ? e.psnD * .5 * (1 + (S.dmgPoison || 0) / 100) * TUNE.atkDmg : kind === 'brn' ? e.brnD * .5 * (1 + (S.dmgFire || 0) / 100) * TUNE.atkDmg : 0;
  // 同じ送信間隔に重なった同じ敵・同じ効果は、最後の残り時間と威力にまとめる。
  stat.set(e.id + kind, ['st', e.id, kind, r2(e[kind]), r1(val)]);
}
// ためた ぶんを 送る形に（bins：当てた ダメージ・返す：状態の 知らせ）。ひるみ・網は 当てた 敵から 見つける
export function guestFlush(run, bins, gen) {
  urgent = false;
  if (acc.size) {
    index(); const list = [...acc.values()]; acc.clear();
    for (const q of list) { const e = byId.get(q.id); if (!e) continue;
      if (e.stg > ctx.t && e.stg !== e.stgS) { e.stgS = e.stg; stat.set(e.id + 'stg', ['st', e.id, 'stg', r2(e.stg - ctx.t), 0]); }
      if (e.slw > ctx.t && e.slw !== e.slwS) { e.slwS = e.slw; stat.set(e.id + 'slw', ['st', e.id, 'slw', r2(e.slw - ctx.t), 0]); } }
    for (let i = 0; i < list.length; i += 255) { const part = list.slice(i, i + 255); hitSeq = (hitSeq + 1) & 65535; pend.push({ seq: hitSeq, list: part, at: T }); bins.push(packHits({ run, seq: hitSeq, gen }, part)); }
    while (pend.length > 80) retireHit();
  }
  if (!stat.size) return null;
  const batch = [...stat.values()]; stat.clear(); return batch;
}

// ---- 入れかわり ----
// 写し → 計算：手元の 写しを その まま 自分の 敵に する（番号は つづきから）
export function adopt() {
  let mx = 0; urgent = false;
  for (const e of foes) {
    // 返事を受けていない予測のHPを、交代後の確定値にしない。
    if (e.hp > 0 && e.pend > 0 && e.confirmedHp > 0) e.hp = e.confirmedHp;
    e.finHit = null;
    mx = Math.max(mx, e.id || 0); e.told = e.hp <= 0 ? 1 : 0; e.pend = 0; e.tell = null; e.tg = null;
    e.vx = e.vz = 0; e.dx = e.wx = e.x; e.dz = e.wz = e.z; e.mode = 'walk'; e.mt = 0; e.mw = 1; e.cd = 1 + Math.random() * 2;
    if (!(e.psnD > 0)) e.psn = 0; if (!(e.brnD > 0)) e.brn = 0; e.psnN = e.brnN = 0;
    if (e.big && e.big.boss) e.rest = 2;
  }
  missing.clear(); seq = mx; ack = 0; acc.clear(); pend.length = 0; stat.clear();
}
// 計算 → 写し：手元の 敵は 番号を 外して 落とす（新しい ホストの 敵が そろえ直しで 届く）
export function release() { urgent = false; for (const e of foes) { e.id = 0; if (e.hp > 0 && !e.fall) { e.fall = true; e.vy = 0; } } byId.clear(); acc.clear(); pend.length = 0; stat.clear(); missing.clear(); hitSeq = 0; }
