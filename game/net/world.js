// ペアの 世界を そろえる（#106）：計算は 1人（はじめは 部屋の ホスト）・もう 1人は 写し（ctx.puppet）
// ここ：だれが 計算するか・知らせの 送り受け・ロール（ゲージ・3択の 投票・くずれる 時刻）・そろえ直し・引きつぎ。敵の 出し入れは game/net/foes.js・詰め方は pack.js
// 便り：世界の 知らせ（文字・{ r 冒険の 番号・g 世代・n 通し番号・ev [[種類, …]] }）／敵の まとめ（文字で ない・毎秒 NET.foeHz）／当てた ダメージ（文字で ない・写し → 計算）
//   計算 → 写し：s 生まれた・k たおした・x 消えた・h 当たった・b 弾・w 予告・r 輪・rw 警告（3択）・rp えらんだ 札・rf くずれる／sy そろえ直し（ロールと 敵 ぜんぶ）
//   写し → 計算：q そろえ直しを たのむ・v 札に 投票・st かけた 状態
// 引きつぎ：計算する 側が 冒険を 終えた・NET.takeover 秒 何も 届かない → 写しが 世代を 1つ 上げて 計算を 引きつぐ。世代が 上の 便りを 受けた 計算は 写しに もどる（もどって 来ても 引きついだ 人が つづける）
import { ctx } from '../state.js';
import { NET } from '../data/net.js';
import { DIMS } from '../data/dims.js';
import { KING } from '../data/legend.js';
import { link } from './link.js';
import { unpackFoes, unpackHits, SNAP, HITS } from './pack.js';
import * as FO from './foes.js';
import { openWarn, collapse } from '../roll.js';
import { hurt } from '../player.js';
import { addShot } from '../enemies.js';
import { warnFx, ring } from '../fx3d.js';
import { snd } from '../foeact.js';
import { F, rebuildSide, sideState, sideDim, sideOf, free } from '../field.js';
import { placePortal, portalAt, removePortal } from '../adventure.js';

const W = { on: false, auth: false, gen: 0, run: 0, evN: 0, got: 0, out: [], evT: 0, snapT: 0, quiet: 0, synced: false, askT: 0, part: 0, roll: -1, wasOn: true, dot: null, burn: null, fix: -1, portal: -1, slips: 0 };
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
let M = null, MARKS = null;
export const worldStat = () => !W.on ? '' : (W.auth ? '計算' : W.synced ? '写し' : 'そろえ中') + W.gen + '・ずれ ' + W.slips;   // ずれ＝そろえ直しを たのんだ 回数

// 出撃の しゅんかん（game/main.js の startRun・ctx.pair が 決まった すぐ あと＝はじめの 敵を わかせる 前）
export function openWorld(mate) {
  closeWorld(); M = mate;
  if (!ctx.pair) return;
  Object.assign(W, { on: true, gen: 0, run: link.cur(), evN: 0, got: 0, evT: 0, snapT: 0, askT: .2, part: 0, roll: -1, wasOn: true, fix: -1, portal: -1, slips: 0, dot: ctx.onDot, burn: ctx.onBurn });
  W.out.length = 0; MARKS = [ctx.P, M]; FO.resetFoes(M); ctx.crowd = 1;
  setAuth(link.isHost());
}
export function closeWorld() {
  if (!W.on) return; W.on = false;
  ctx.onDot = W.dot; ctx.onBurn = W.burn;
  ctx.puppet = ctx.onHit = ctx.aim = ctx.marks = ctx.farOf = ctx.harm = ctx.fxTap = ctx.onShots = ctx.onRoll = ctx.onPick = ctx.onStatus = null; ctx.crowd = 1;
}
// 計算する 側か 写しの 側かで、ゲームの 通り道（ctx の 口）を 入れかえる
function setAuth(v) {
  W.auth = v; W.synced = v; W.quiet = 0;
  ctx.puppet = v ? null : FO.guestStep; ctx.onHit = v ? null : FO.guestHit;
  ctx.aim = v ? FO.aim : null; ctx.farOf = v ? FO.farOf : null; ctx.marks = null;
  ctx.harm = v ? (d, name, move, x, z, r) => { W.out.push(r == null ? ['h', r1(d), name, move] : ['h', r1(d), name, move, r2(x), r2(z), r2(r)]); } : null;
  ctx.fxTap = v ? (k, ...a) => { W.out.push(k === 'w' ? ['w', r2(a[0]), r2(a[1]), r2(a[2]), r2(a[3]), (a[4] && a[4].id) || 0] : ['r', r2(a[0]), r2(a[1]), r2(a[2]), r2(a[3]), r2(a[4]), a[5], a[6]]); } : null;
  ctx.onShots = v ? (SH, from) => { for (let i = from; i < SH.length; i++) { const s = SH[i]; W.out.push(['b', r2(s.x), r2(s.z), r2(s.vx), r2(s.vz), r1(s.dmg), s.shooter]); } } : null;
  ctx.onRoll = v ? what => { const R = ctx.R; W.out.push(what === 'warn' ? ['rw', R.side, R.warn, R.cands, R.rares, R.post ? 1 : 0, R.bossKills] : ['rf', R.pick, R.seed + 1]); } : null;
  ctx.onPick = id => { if (W.auth) W.out.push(['rp', id]); else say([['v', id]]); };
  ctx.onStatus = v ? FO.ownStatus : FO.guestStatus;
  ctx.onDot = v ? e => FO.mateDot(e, 'psn') || W.dot(e) : W.dot; ctx.onBurn = v ? e => FO.mateDot(e, 'brn') || W.burn(e) : W.burn;
}
const say = ev => link.world({ r: W.run, ev });
const desync = () => { if (W.synced) W.slips++; W.synced = false; W.askT = 0; };

// 毎こま（game/mate.js の updMate から）
export function tickWorld(dt) {
  if (!W.on) return;
  const R = ctx.R, mate = link.mate(), there = !!mate && mate.run === W.run;   // there：相手が この 冒険に いる
  FO.tickFoes(dt);
  if (W.fix >= 0 && sideState(W.fix) === 'ok') stand();
  if (W.portal >= 0 && sideState(W.portal) === 'ok') { if (!portalAt()) placePortal(W.portal); W.portal = -1; }
  if (W.auth) {
    ctx.marks = M.on && !M.down ? MARKS : null;
    if (R.roll !== W.roll) { W.roll = R.roll; ctx.crowd = there ? NET.pairHp : 1; }   // 人数の 補正は ロールごとに 決める
    FO.hostScan(W.out, ctx.crowd);
    if (!there || !link.s.on) { if (W.out.length) { W.out.length = 0; W.evN = (W.evN + 1) & 65535; } return; }   // 送れなかった 知らせ：番号だけ 進める（相手は ぬけに 気づいて そろえ直す）
    if ((W.evT -= dt) <= 0) { W.evT = 1 / NET.evHz; flush(); }
    if ((W.snapT -= dt) <= 0) { W.snapT = 1 / NET.foeHz; link.bin(FO.hostSnap({ gen: W.gen, run: W.run, ev: W.evN, gauge: R.gauge })); }
    return;
  }
  W.quiet += dt;
  if ((W.evT -= dt) <= 0) { W.evT = 1 / NET.evHz; const bins = [], st = FO.guestFlush(W.run, bins); for (const b of bins) link.bin(b); if (st) say(st); }
  if (link.s.on && !W.wasOn) desync();   // つなぎ直した：受けそこねた 物が あるかも
  W.wasOn = link.s.on;
  if ((link.s.on && !there) || W.quiet > NET.takeover) takeover();
  else if (!W.synced && link.s.on && (W.askT -= dt) <= 0) { W.askT = NET.syncGap; W.part = 0; say([['q']]); }
}
function flush() {
  for (let i = 0; i < W.out.length; i += 40) { W.evN = (W.evN + 1) & 65535; link.world({ r: W.run, g: W.gen, n: W.evN, ev: W.out.slice(i, i + 40) }); }
  W.out.length = 0;
}
function takeover() { W.gen = (W.gen + 1) & 255; FO.adopt(); setAuth(true); W.evN = 0; W.out.length = 0; W.roll = ctx.R.roll; ctx.crowd = NET.pairHp; }   // 人数の 補正は 次の ロールで 決め直す
function yieldTo(g) { W.gen = g; FO.release(); setAuth(false); W.got = 0; desync(); }
// 計算する 側から 届いた 便りの 世代を 見る：自分が 計算して いて 相手の 世代が 上なら 写しに もどる。使って よい 便りなら true
function rank(g) {
  if (W.auth) { if (g > W.gen) yieldTo(g); return false; }
  if (g < W.gen) return false;
  if (g > W.gen) { W.gen = g; W.got = 0; desync(); }
  W.quiet = 0; return true;
}

link.onBin = b => {
  if (!W.on || !(b instanceof ArrayBuffer) || b.byteLength < 6) return;
  const t = new Uint8Array(b, 0, 1)[0];
  if (t === HITS) { const u = W.auth && unpackHits(b); if (u && u.h.run === (W.run & 65535)) FO.hostHits(u); return; }
  const u = t === SNAP && unpackFoes(b);
  if (!u || u.h.run !== (W.run & 65535) || !rank(u.h.gen) || !W.synced) return;   // そろえ直しを 待つ 間は 使わない
  if (u.h.ev !== W.got) return desync();   // 知らせを 受けそこねた
  if (ctx.R.phase === 'hunt') ctx.R.gauge = u.h.gauge;
  if (FO.guestSnap(u) >= 5) desync();   // 知らない 敵が つづく
};
link.onWorld = m => {
  if (!W.on || m.r !== W.run) return;
  if (m.n == null) {   // 写しの 側からの 便り
    if (!W.auth || !Array.isArray(m.ev)) return;
    FO.index();
    for (const e of m.ev) {
      if (e[0] === 'q') { flush(); sendSync(); }
      else if (e[0] === 'v') { const R = ctx.R; if (R.phase === 'warn' && R.cands.includes(e[1])) R.mate = e[1]; }
      else if (e[0] === 'st') FO.hostStatus(e[1], e[2], +e[3], +e[4]);
    }
    return;
  }
  if (!rank(m.g | 0)) return;
  if (m.sy) return applySync(m);
  if (!W.synced) return;
  if (m.n !== ((W.got + 1) & 65535)) return desync();
  W.got = m.n; FO.index();
  if (Array.isArray(m.ev)) for (const e of m.ev) event(e);
};

const near = (x, z) => Math.abs(ctx.P.pos.x - x) < 11 && Math.abs(ctx.P.pos.z - z) < 11;
function event(e) {
  const R = ctx.R, P = ctx.P;
  switch (e[0]) {
    case 's': FO.guestSpawn(e[1]); break;
    case 'k': FO.guestKill(e[1], e[2], e[3], e[4]); break;
    case 'x': FO.guestGone(e[1]); break;
    case 'h': if (e.length > 4 && Math.hypot(P.pos.x - e[4], P.pos.z - e[5]) >= e[6] + .3) break;   // 当たる 中心と とどく 距離が ついて いたら、いまの 位置で もう一度 見る（よけた 人に 甘く）
      hurt(+e[1] || 0, String(e[2]), String(e[3])); break;
    case 'b': addShot({ shooter: String(e[6]), x: +e[1], z: +e[2], vx: +e[3], vz: +e[4], t: 0, dmg: +e[5] || 0 }); break;
    case 'w': { const o = e[5] ? FO.foeOf(e[5]) : undefined; if (o) o.tell = o.tell || {}; warnFx(e[1], e[2], e[3], e[4], o); break; }
    case 'r': ring(e[1], e[2], e[3], e[4], e[5], e[6], e[7]); if (e[4] >= 1.5 && near(e[1], e[2])) { snd('slam', .2); ctx.shake = Math.max(ctx.shake || 0, .16); } break;
    case 'rw': if (R.phase === 'fall' || R.phase === 'build' || !Array.isArray(e[3])) { desync(); break; }
      openWarn(e[1] ? 1 : 0, Math.max(1, +e[2] || 3), e[3], e[4] || {}); R.post = !!e[5]; R.bossKills = e[6] | 0; if (e[3].includes(KING)) R.kingReady = false; break;
    case 'rp': R.mate = R.cands.includes(e[1]) ? e[1] : null; break;
    case 'rf': if (R.phase !== 'warn') { desync(); break; } R.seed = (e[2] | 0) - 1; collapse(e[1]); break;
  }
}

// そろえ直し：ロールの 進み・左右の 世界（世界の 名前と シード）・敵 ぜんぶ。とちゅうから 入った 人・つなぎ直した 人・引きつぎの あとに
function sendSync() {
  const R = ctx.R, recs = FO.allRecs(), at = portalAt(), parts = Math.max(1, Math.ceil(recs.length / 50));
  const head = { roll: R.roll, gauge: r2(R.gauge), phase: R.phase, next: R.next, side: R.side, t: r2(R.t), warn: R.warn, cands: R.cands, rares: R.rares || {}, pick: R.pick, seed: R.seed, post: R.post ? 1 : 0, reso: R.resoOn ? 1 : 0, bk: R.bossKills,
    portal: at ? sideOf(at[0], at[1]) : -1, sides: [0, 1].map(i => ({ d: sideDim(i), s: F.sides[i] ? F.sides[i].seed : 0 })) };
  for (let i = 0; i < parts; i++) link.world({ r: W.run, g: W.gen, n: W.evN, sy: { i, of: parts, R: i ? null : head, foes: recs.slice(i * 50, i * 50 + 50) } });
}
function applySync(m) {
  const s = m.sy; if (s.i !== W.part) { W.part = 0; return; }   // とちゅうが ぬけた：もう一度 たのむ
  if (s.i === 0) { if (!s.R) return; syncRoll(s.R); FO.syncBegin(); }
  for (const o of s.foes || []) FO.guestSpawn(o);
  W.part++;
  if (s.i >= s.of - 1) { FO.syncEnd(); W.got = m.n; W.synced = true; W.part = 0; }
}
const same = (i, a) => !!F.sides[i] && sideDim(i) === a.d && F.sides[i].seed === a.s;
function syncRoll(h) {
  const R = ctx.R, falling = h.phase === 'fall';
  for (const i of [0, 1]) {
    const a = h.sides && h.sides[i], st = sideState(i); if (!a || !DIMS[a.d] || (falling && i === h.side)) continue;
    if (!same(i, a) || !(st === 'ok' || st === 'build' || (st === 'warn' && h.phase === 'warn' && i === h.side))) { rebuildSide(i, a.d, a.s); W.fix = i; }
  }
  Object.assign(R, { roll: h.roll, next: h.next, seed: h.seed, post: !!h.post, resoOn: !!h.reso, bossKills: h.bk | 0 });
  if (h.phase === 'warn') { if (R.phase !== 'warn' || R.side !== h.side || R.cands.join() !== h.cands.join()) openWarn(h.side, h.warn, h.cands, h.rares || {}, h.t); R.mate = h.pick || null; }
  else if (falling) { if (R.phase !== 'fall' || R.side !== h.side) { Object.assign(R, { side: h.side, cands: h.cands || [] }); collapse(h.pick); } }
  else if (h.phase === 'build') { if (R.phase !== 'build' || R.side !== h.side) Object.assign(R, { phase: 'build', side: h.side, pick: h.pick, t: 0 }); }
  else Object.assign(R, { phase: h.phase === 'boss' ? 'boss' : 'hunt', side: h.side, gauge: h.gauge, cands: [], pick: h.phase === 'boss' ? h.pick : null, t: 0 });
  W.portal = h.portal >= 0 ? h.portal : -1; if (W.portal < 0 && h.phase !== 'build' && !falling && portalAt()) removePortal();
}
// 作り直した 側に 立って いたら、近くの 歩ける 所へ
function stand() {
  W.fix = -1; const p = ctx.P.pos; if (free(p.x, p.z, .3)) return;
  for (let r = .5; r < 12; r += .5) for (let k = 0, n = Math.round(r * 8); k < n; k++) { const a = k / n * 6.283, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (free(x, z, .34)) { p.x = x; p.z = z; return; } }
}
