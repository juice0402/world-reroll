// ペアの 世界を そろえる（#106）：計算は 1人（はじめは 部屋の ホスト）・もう 1人は 写し（ctx.puppet）
// ここ：だれが 計算するか・知らせの 送り受け・ロール（ゲージ・3択の 投票・くずれる 時刻）・そろえ直し・引きつぎ。敵の 出し入れは game/net/foes.js・詰め方は pack.js
// 便り：世界の 知らせ（文字・{ r 冒険の 番号・g 世代・n 通し番号・ev [[種類, …]] }）／敵の まとめ（文字で ない・毎秒 NET.foeHz）／当てた ダメージ（文字で ない・写し → 計算）
//   計算 → 写し：s 生まれた・k たおした・x 消えた・h 当たった・b 弾・w 予告・r 輪・rw 3択・rp えらんだ 札・va 票の受領・re 決定と退避・rf 残る素材と落ちる敵の番号・rb 組み上げ・rn 完成／sy そろえ直し（ロールと 敵 ぜんぶ）
//   写し → 計算：q そろえ直しを たのむ・v 札に 投票・st かけた 状態
//   落とし物（p10・game/net/loot.js）：k 撃破時・d それ以外・p 拾得・pa 受領。そろえ直しは現在の床と未受領の拾得／突発イベント（p16・game/net/fest.js）：fg・fx・fe・fp
// 引きつぎ：計算する 側が 冒険を 終えた・NET.takeover 秒 何も 届かない → 写しが 世代を 1つ 上げて 計算を 引きつぐ。世代が 上の 便りを 受けた 計算は 写しに もどる（もどって 来ても 引きついだ 人が つづける）
// 守り（#113）：そろえ直しが NET.takeover 秒 終わらない → 写しが 引きつぐ（敵が 止まった ままに しない）／引きついだ とき 敵が ほとんど いなければ わかせ直す／知らせの 中で こけたら そろえ直す／便りは 大きさで 分ける
import { ctx } from '../state.js';
import { NET } from '../data/net.js';
import { DIMS } from '../data/dims.js';
import { KING } from '../data/legend.js';
import { ballot } from './vote.js';
import { link } from './link.js';
import { unpackFoes, unpackHits, SNAP, HITS, ahead } from './pack.js';
import { ledger, assemble, chunks } from './ledger.js';
import { settlement } from './settle.js';
import * as FO from './foes.js';
import * as LO from './loot.js';
import * as FE from './fest.js';
import { openWarn, startEscape, collapse, syncBuild } from '../roll.js';
import { hurt } from '../player.js';
import { addShot, wave } from '../enemies.js';
import { warnFx, ring } from '../fx3d.js';
import { snd } from '../foeact.js';
import { F, rebuildSide, restoreSide, sideState, sideDim, sideOf, free } from '../field.js';
import { placePortal, portalAt, removePortal } from '../adventure.js';
const W = { on: false, auth: false, gen: 0, run: 0, evN: 0, got: 0, out: [], evT: 0, snapT: 0, quiet: 0, synced: false, askT: 0, request: 0, roll: -1, session: -1, dot: null, burn: null, fix: -1, portal: -1, slips: 0 };
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
let M = null, MARKS = null;
export const worldStat = () => !W.on ? '' : (W.auth ? '計算' : W.synced ? '写し' : 'そろえ中') + W.gen + '・ずれ ' + W.slips;   // ずれ＝そろえ直しを たのんだ 回数
// 出撃の しゅんかん（game/main.js の startRun・ctx.pair が 決まった すぐ あと＝はじめの 敵を わかせる 前）
export function openWorld(mate) {
  closeWorld(); M = mate;
  if (!ctx.pair) return;
  Object.assign(W, { on: true, gen: 0, run: link.cur(), evN: 0, got: 0, evT: 0, snapT: 0, askT: .2, request: 0, roll: -1, session: link.session, fix: -1, portal: -1, slips: 0, dot: ctx.onDot, burn: ctx.onBurn });
  W.out.length = 0; MARKS = [ctx.P, M]; FO.resetFoes(M); LO.resetLoot(M); FE.resetFest(M); W.kill = ctx.onKill; ctx.crowd = 1;
  setAuth(link.isHost());
  // はじめての 便りは 長めに 待つ（相手の 端末が 出撃の 用意で 数秒 止まる ことが ある）
  if (!W.auth) { W.quiet = -NET.takeover; W.since = performance.now() + NET.takeover * 1000; }
}
export const exitSync = settlement(W, sendPending, sendSync, LO.pickedCount);
function sendPending() {
  if (W.auth) {
    collectDrops();
    W.out.push(...LO.messages(true, true)); flush();
  } else {
    if (W.synced) sendAttacks();
    sendPickups(true);
  }
}
export function closeWorld() {
  if (!W.on) return;
  exitSync.cancel();
  if (exitSync.connected()) {
    sendPending();
    if (W.auth) sendSync(-1);   // 相方が再取得を待っているときも最後の状態を渡す
  }
  W.on = false; LO.resetLoot(null); FE.resetFest(null);
  W.book = W.collect = W.final = W.ballot = null; W.out.length = 0;
  ctx.onDot = W.dot; ctx.onBurn = W.burn; ctx.onKill = W.kill; ctx.onDrop = ctx.onGrab = null;
  ctx.puppet = ctx.onHit = ctx.aim = ctx.marks = ctx.farOf = ctx.harm = ctx.fxTap = ctx.onShots = ctx.onRoll = ctx.onPick = ctx.onStatus = null; ctx.crowd = 1;
}
// 計算する 側か 写しの 側かで、ゲームの 通り道（ctx の 口）を 入れかえる
function setAuth(v, previous) {
  W.auth = v; W.synced = v; W.quiet = W.diff = W.ackT = W.sentAck = 0;
  W.alone = false; W.ballot = ballot(e => say([e])); W.heldSnap = false; W.final = null;
  W.book = ledger(); W.collect = null; W.fastT = W.lastFrame = W.rejected = 0;
  W.evLate = W.snapLate = 0; W.since = performance.now();   // since：そろって いない 時間の はじまり（実時間）
  ctx.puppet = v ? null : FO.guestStep; ctx.onHit = v ? null : (e, d, x, z, src, meta) => FO.guestHit(e, d, x, z, src, meta, W.synced && link.s.on);
  ctx.aim = v ? FO.aim : null; ctx.farOf = v ? FO.farOf : null; ctx.marks = null;
  ctx.harm = v ? (d, name, move, x, z, r) => { W.out.push(r == null ? ['h', r1(d), name, move] : ['h', r1(d), name, move, r2(x), r2(z), r2(r)]); } : null;
  ctx.fxTap = v ? (k, ...a) => { W.out.push(k === 'w' ? ['w', r2(a[0]), r2(a[1]), r2(a[2]), r2(a[3]), (a[4] && a[4].id) || 0] : ['r', r2(a[0]), r2(a[1]), r2(a[2]), r2(a[3]), r2(a[4]), a[5], a[6]]); } : null;
  ctx.onShots = v ? (SH, from) => { for (let i = from; i < SH.length; i++) { const s = SH[i]; W.out.push(['b', r2(s.x), r2(s.z), r2(s.vx), r2(s.vz), r1(s.dmg), s.shooter]); } } : null;
  ctx.onRoll = v ? what => {
    W.evT = W.snapT = 0;
    const R = ctx.R;
    if (what === 'warn') { W.heldSnap = true; W.out.push(['rw', R.side, R.warn, R.cands, R.rares, R.post ? 1 : 0, R.bossKills, R.roll, R.seed]); }   // 停止時は待機中の敵も最初の便で合わせる
    else if (what === 'escape') W.out.push(['re', R.pick, R.warn]);
    else if (what === 'build' || what === 'ready') W.out.push([what === 'build' ? 'rb' : 'rn', R.seed]);
    else {
      collectDrops();   // 直前の撃破と落とし物を先に伝えてから、床に残る番号を確定する
      W.out.push(['rf', R.pick, R.seed + 1, LO.floorIds(), FO.fallingIds()]);
    }
  } : null;
  let lastCards, lastPick;
  ctx.onPick = id => {
    const R = ctx.R;
    if (lastCards === R.cands && lastPick === id) return;
    lastCards = R.cands; lastPick = id;
    if (W.auth) { W.out.push(['rp', id]); W.evT = 0; }
    else if (W.synced) W.ballot.submit(R);
  };
  ctx.onStatus = v ? FO.ownStatus : (e, k) => { if (W.synced && link.s.on) FO.guestStatus(e, k); };
  ctx.onDot = v ? e => FO.mateDot(e, 'psn') || W.dot(e) : W.dot; ctx.onBurn = v ? e => FO.mateDot(e, 'brn') || W.burn(e) : W.burn;
  // 落とし物：計算する 側が 決めて 番号を つける・拾いはじめたら 相手へ
  if (v) LO.lootGen(W.gen, previous); FE.festRole(v, W.gen); ctx.onDrop = v ? LO.made : null; ctx.onGrab = LO.picked;
  ctx.onKill = (e, src, meta) => LO.around(e, v, () => W.kill(e, src, meta));
}
const say = ev => link.world({ r: W.run, g: W.gen, ev });
function sendPickups(force = false) {
  for (const ev of [...LO.messages(false, force), ...FE.claimsOut()]) say([ev]);
}
function sendAttacks() {
  const bins = [], st = FO.guestFlush(W.run, bins, W.gen);
  for (const b of bins) link.bin(b);
  if (st) for (const part of chunks(st, 8000, 255)) say(part);
}
// どちらの回線が戻ったときも、次の描画を待たず最後の投票を再送。
// 締切後・違う世代やロールの票は受け手で除外する。
link.onRejoin = () => {
  const R = ctx.R;
  if (W.on && !W.auth && link.mate()?.run === W.run && R?.phase === 'warn' && R.pick) W.ballot.submit(R);
};
// 画面停止中に切断通知がなくても、崩壊や界主討伐をまたいだ可能性がある。
export function resumeWorld() {
  if (W.on && !W.auth) { W.quiet = 0; desync(); }
}
function alignWarn(t) {
  const R = ctx.R;
  R.t = t;
  if (sideState(R.side) === 'warn') F.sides[R.side].t = t;
}
const scan = () => FO.hostScan(W.out, ctx.crowd, link.mate()?.run === W.run ? W.book : null);
function collectDrops() {
  scan();
  for (let d; (d = LO.looseOut());) W.out.push(d);
}
function desync() {
  if (W.synced) { W.slips++; W.since = performance.now(); }
  W.synced = false; W.askT = W.diff = 0; W.request++; W.collect = assemble();
}
// 定期便の締切を越えた端数は次回に使う。丸め誤差だけで1こま余計に待たない。
// 残り0は初回・前倒し。休止中の便をまとめて送り直すことはしない。
function prepareClock(timer, late, dt) {
  const left = W[timer] - W[late];
  W[late] = left > 0 ? Math.max(0, dt - left) : 0;
  W[timer] = left <= dt + 1e-9 ? 0 : left;
}
// 撃破だけは次の描画で先に送る。大量撃破は同じ便にまとめ、優先送信の連発を防ぐ。
function prepareEvents(dt, kill) {
  prepareClock('evT', 'evLate', dt);
  W.fastT -= dt;
  if (kill && W.evT > 0 && W.fastT <= 1e-9) {
    W.evT = 0;
    W.fastT = 1 / NET.evHz;
  }
}
// 毎こま（game/mate.js の updMate から）
export function tickWorld(dt) {
  if (!W.on) return;
  const R = ctx.R, mate = link.mate(), there = !!mate && mate.run === W.run;   // there：相手が この 冒険に いる
  FO.tickFoes(dt); LO.advance(dt);
  if (W.fix >= 0 && sideState(W.fix) === 'ok') stand();
  if (W.portal >= 0 && sideState(W.portal) === 'ok') { if (!portalAt()) placePortal(W.portal); W.portal = -1; }
  if (W.auth) {
    ctx.marks = M.on && !M.down ? MARKS : null;
    if (R.roll !== W.roll) { W.roll = R.roll; ctx.crowd = there ? NET.pairHp : 1; }   // 人数の 補正は ロールごとに 決める
    // 席の冒険番号が消えた時だけ終了。回線断で席が残っている間は引き続き控える。
    if (!W.alone && !there && (link.s.on || !link.inRoom())) {
      W.alone = true; W.out.length = 0; W.book = W.final = null;
      ctx.onKill = W.kill; ctx.onRoll = ctx.onPick = ctx.onShots = ctx.harm = ctx.fxTap = null;
      LO.endSharing(); FE.resetFest(null);
    }
    if (W.alone) { FO.hostScan(null, ctx.crowd); return; }
    const killed = scan();
    const loose = LO.looseOut(); if (loose) W.out.push(loose); W.out.push(...FE.out());
    if (!there || !link.s.on || !mate.on) { if (W.out.length) { W.out.length = 0; W.evN = (W.evN + 1) & 65535; } return; }   // 送れなかった 知らせ：番号だけ 進める（相手は ぬけに 気づいて そろえ直す）
    prepareEvents(dt, killed);
    prepareClock('snapT', 'snapLate', dt);
    if ((W.evT -= dt) <= 0) { W.evT = 1 / NET.evHz; W.out.push(...LO.messages(true)); flush(); }
    if ((W.snapT -= dt) <= 0) {
      // 3択中と帰還の門が開いた後は敵の定期便だけ低頻度。投票、帰還、位置は従来通り。
      W.snapT = 1 / (R.phase === 'warn' || (R.phase === 'hunt' && R.pick === 'home') ? NET.idleHz : NET.foeHz);
      // 警告中は満タン固定のゲージ欄を経過割合に使う。段階変更の通知は先に送る。
      const gauge = isTimed(R) ? Math.min(1, R.t / R.warn) : R.gauge;
      // 混雑中は古い座標を積まず、再開した最初の便に待機中の敵も全員のせる。
      if (link.snapBlocked()) W.heldSnap = true;
      else {
        link.bin(FO.hostSnap({ gen: W.gen, run: W.run, ev: W.evN, gauge }, W.heldSnap));
        W.heldSnap = false;
      }
    }
    return;
  }
  // 自分の切断時間は相手の沈黙に含めない。部屋が終了した場合は手元で続ける。
  if (!link.s.on) {
    W.quiet = 0; W.since = performance.now();
    if (!link.inRoom()) takeover();
    return;
  }
  if (W.session !== link.session) { W.session = link.session; W.quiet = 0; desync(); W.since = performance.now(); }
  W.quiet += dt;
  // 自分の端末が圏外になった直後は、ソケットがまだ開いて見えることがある。
  if (!there || (W.quiet > NET.takeover && link.recent())) return takeover();
  if (!W.synced) {
    // そろえ直しが 終わらない（便りが 届くのに そろわない）：敵が 止まった ままに せず、自分が 引きつぐ。相手は 世代を 見て 写しに なる
    if (performance.now() - W.since > NET.takeover * 1000 && link.recent()) return takeover();
    if ((W.askT -= dt) <= 0) {
      W.askT = NET.syncGap;
      W.collect ??= assemble();
      say([['q', W.request, W.book.seen()]]);
    }
    return;
  }
  W.ballot.tick(R, dt);
  prepareEvents(dt, FO.pendingKill());
  if ((W.evT -= dt) <= 0) {
    W.evT = 1 / NET.evHz;
    sendAttacks();
    sendPickups();
  }
  // 撃破の受領はまとめて返す。撃破がなければ送らない。
  if ((W.ackT -= dt) <= 0 && W.sentAck !== W.book.seen()) {
    W.ackT = NET.syncGap; W.sentAck = W.book.seen(); say([['ack', W.sentAck]]);
  }
}
function flush() {
  for (const ev of chunks(W.out)) { W.evN = (W.evN + 1) & 65535; link.world({ r: W.run, g: W.gen, n: W.evN, ev }); }
  W.out.length = 0;
}
function takeover() {
  const previous = W.gen;
  W.gen = (previous + 1) & 255; FO.adopt(); setAuth(true, previous); W.evN = 0; W.out.length = 0; W.roll = ctx.R.roll; ctx.crowd = NET.pairHp;   // 人数の 補正は 次の ロールで 決め直す
  // そろう 前に 引きついだ（はじめの 敵を 受けとって いない・手ばなした 直後）：敵が ほとんど いなければ 出撃の ときと 同じに わかせる
  if (ctx.R.phase === 'hunt' && ctx.R.pick !== 'home' && FO.living() < 4) for (const i of [0, 1]) if (sideState(i) === 'ok') wave(i, 8);
}
function yieldTo(g) { W.gen = g; FO.release(); LO.yielded(); setAuth(false); W.got = 0; desync(); }
// 計算する 側から 届いた 便りの 世代を 見る：自分が 計算して いて 相手の 世代が 上なら 写しに もどる。使って よい 便りなら true
function rank(g) {
  const delta = (g - W.gen) & 255;
  if (delta >= 128) return false;
  if (W.auth) {
    if (delta || !link.isHost()) yieldTo(g);
    return false;
  }
  if (delta) yieldTo(g);
  W.quiet = 0; return true;
}

link.onBin = b => {
  if (!W.on || W.alone || !(b instanceof ArrayBuffer) || b.byteLength < 6) return;
  const t = new Uint8Array(b, 0, 1)[0];
  if (t === HITS) {
    const u = W.auth && unpackHits(b);
    if (u && u.h.run === (W.run & 65535) && u.h.gen === W.gen && FO.hostHits(u)) { scan(); flush(); }   // 撃破の返事は次の定期便を待たせない
    return;
  }
  const u = t === SNAP && unpackFoes(b);
  if (!u || !u.h.serial || u.h.run !== (W.run & 65535) || !rank(u.h.gen) || !W.synced) return;   // そろえ直しを 待つ 間は 使わない
  try { snapshot(u); } catch (err) { console.warn('pair snapshot', err); desync(); }
};
const isTimed = R => R.phase === 'warn' || R.phase === 'escape';
function snapshot(u) {
  // 位置の通し番号は1〜255。前の便でHPや移動を巻き戻さない。
  if (W.lastFrame) {
    const delta = (u.h.serial - W.lastFrame + 255) % 255;
    if (!delta || delta > 127) {
      // 長い中断で半周以上飛んだ場合、次の一周を待たずに取り直す。
      if (++W.rejected >= NET.idleEvery) desync();
      return;
    }
  }
  if (u.h.ev === W.got) { W.lastFrame = u.h.serial; W.rejected = 0; }
  else {
    if (ahead(u.h.ev, W.got)) desync();   // 通知が抜けた。古い位置の便だけなら読み飛ばす
    return;
  }
  const R = ctx.R;
  if (R.phase === 'hunt') R.gauge = u.h.gauge;
  if (isTimed(R) && Math.abs(R.t - R.warn * u.h.gauge) > 1 / NET.foeHz) alignWarn(R.warn * u.h.gauge);
  const missing = FO.guestSnap(u);
  // 待機中の敵は間引かれても総数には含まれる。単発の差では全件を要求しない。
  W.diff = ctx.R.phase !== 'fall' && FO.countDiff(u.h.count) ? W.diff + 1 : 0;
  if (missing >= 5 || W.diff > NET.idleEvery || FO.stalled(link.rtt / 1000)) desync();
}
link.onWorld = m => {
  if (!W.on || W.alone || m.r !== W.run) return;
  if (m.rv) return ctx.recvRevive?.(m.rv);
  if (m.end) return exitSync.receive(m);
  if (m.n == null) {   // 写しの 側からの 便り
    if (!W.auth || m.g !== W.gen || !Array.isArray(m.ev)) return;
    let indexed = false;
    for (const e of m.ev) {
      if (e[0] === 'q') { W.book.ack(e[2]); scan(); flush(); sendSync(e[1]); }
      else if (e[0] === 'ack') W.book.ack(e[1]);
      else if (e[0] === 'p') LO.matePicked(e.slice(1), true);
      else if (e[0] === 'pa') LO.acknowledge(e.slice(1));
      else if (e[0] === 'v') { const ack = W.ballot.accept(ctx.R, e); if (ack) W.out.push(ack); }
      else if (e[0] === 'fp') FE.take(e, true);
      else if (e[0] === 'st') { if (!indexed) { FO.index(); indexed = true; } FO.hostStatus(e[1], e[2], +e[3], +e[4]); }
    }
    return;
  }
  if (!rank(m.g | 0)) return;
  if (m.sy) { try { applySync(m); } catch (err) { console.warn('pair sync', err); W.collect = null; desync(); } return; }
  if (!W.synced) return;
  if (!ahead(m.n, W.got)) return;   // 通し番号が同じか過去の便
  if (m.n !== ((W.got + 1) & 65535)) return desync();
  W.got = m.n; FO.index();
  // 知らせの 中で こけても のこりを だまって 落とさない：そろえ直す
  if (Array.isArray(m.ev)) for (const e of m.ev) { try { event(e); } catch (err) { console.warn('pair event', e && e[0], err); desync(); } if (!W.synced) break; }
};

const near = (x, z) => Math.abs(ctx.P.pos.x - x) < 11 && Math.abs(ctx.P.pos.z - z) < 11;
function event(e) {
  const R = ctx.R, P = ctx.P;
  switch (e[0]) {
    case 's': FO.guestSpawn(e[1]); break;
    case 'k': if (!W.book.receive(e[5], () => FO.confirm(e[1], e[2], e[3], e[4], null, e[6] || undefined, e[7]))) desync(); break;
    case 'd': LO.land(e[1]); break;
    case 'p': LO.matePicked(e.slice(1)); break;
    case 'pa': LO.acknowledge(e.slice(1)); break;
    case 'fg': case 'fx': case 'fe': FE.take(e, false); break;
    case 'x': FO.guestGone(e[1]); break;
    case 'h': if (R.phase === 'warn' || ctx.paused || (typeof document !== 'undefined' && document.hidden)) break;
      if (e.length > 4 && Math.hypot(P.pos.x - e[4], P.pos.z - e[5]) >= e[6] + .3) break;   // 当たる 中心と とどく 距離が ついて いたら、いまの 位置で もう一度 見る（よけた 人に 甘く）
      hurt(+e[1] || 0, String(e[2]), String(e[3])); break;
    case 'b': addShot({ shooter: String(e[6]), x: +e[1], z: +e[2], vx: +e[3], vz: +e[4], t: 0, dmg: +e[5] || 0 }); break;
    case 'w': { const o = e[5] ? FO.foeOf(e[5]) : undefined; if (o) o.tell = o.tell || {}; warnFx(e[1], e[2], e[3], e[4], o); break; }
    case 'r': ring(e[1], e[2], e[3], e[4], e[5], e[6], e[7]); if (e[4] >= 1.5 && near(e[1], e[2])) { snd('slam', .2); ctx.shake = Math.max(ctx.shake || 0, .16); } break;
    case 'rw': if (R.roll !== e[7] || R.seed !== e[8] || R.phase === 'fall' || R.phase === 'build' || !Array.isArray(e[3])) { desync(); break; }
      openWarn(e[1] ? 1 : 0, Math.max(1, +e[2] || 3), e[3], e[4] || {}); R.post = !!e[5]; R.bossKills = e[6] | 0; if (e[3].includes(KING)) R.kingReady = false; break;
    case 'va': W.ballot.confirm(e[1]); break;
    case 'rp': R.mate = R.cands.includes(e[1]) ? e[1] : null; break;
    case 're': if (R.phase !== 'warn' || !R.cands.includes(e[1])) return desync();
      startEscape(e[1], Math.max(3, +e[2] || 3)); break;
    case 'rb': case 'rn': if (!syncBuild(e[0], e[1])) desync(); break;
    case 'rf': if (R.phase !== 'escape' || !Array.isArray(e[4])) return desync();
      R.seed = e[2] - 1; collapse(e[1], e[4]); LO.alignFloor(e[3]); break;
  }
}

// そろえ直し：ロールの 進み・左右の 世界（世界の 名前と シード）・敵 ぜんぶ。とちゅうから 入った 人・つなぎ直した 人・引きつぎの あとに
function sendSync(request) {
  const R = ctx.R, recs = FO.allRecs(), at = portalAt(), kills = W.book.pending();
  // たおした 控えと 敵を 順に ならべ、大きさで 分ける（1通に 32こまで）
  const parts = chunks([...kills.map(k => [0, k]), ...recs.map(o => [1, o]), ...LO.syncOut().map(d => [2, d]), ...FE.syncOut().map(d => [2, d])], 7000, 32);
  if (!parts.length) parts.push([]);
  // 交代後の判定に使うゲージと時計は丸めない。99.6%や残り1msを締切にしない。
  const head = { frame: FO.serial(), roll: R.roll, gauge: R.gauge, phase: R.phase, next: R.next, side: R.side, t: R.t, warn: R.warn, cands: R.cands, rares: R.rares || {}, pick: R.pick, mate: R.mate, seed: R.seed, king: !!R.kingReady, down: !!R.bossDown, post: R.post ? 1 : 0, reso: R.resoOn ? 1 : 0, bk: R.bossKills,
    portal: at ? sideOf(at[0], at[1]) : -1, sides: [0, 1].map(i => ({ d: sideDim(i), s: F.sides[i] ? F.sides[i].seed : 0 })) };
  parts.forEach((part, i) => link.world({ r: W.run, g: W.gen, n: W.evN, sy: { request, i, of: parts.length, R: i ? null : head,
    kills: part.filter(x => x[0] === 0).map(x => x[1]), foes: part.filter(x => x[0] === 1).map(x => x[1]), loot: part.filter(x => x[0] === 2).map(x => x[1]) } }));
}
function applySync(m) {
  // -1 は進行役が離脱する直前の引き継ぎ。未完成の通常の応答とは混ぜない。
  const closing = m.sy.request === -1;
  if (closing) {
    if (W.synced && m.n !== W.got && !ahead(m.n, W.got)) return;
    W.final ??= assemble();
  } else if (W.synced || m.sy.request !== W.request || !W.collect) return;
  const batch = closing ? W.final(m) : W.collect(m);
  if (!batch) return;
  FO.index();
  // 再取得では床・拾得の確定情報を最後に一括適用。撃破時の古い床を途中で出さない。
  for (const k of batch.kills) {
    if (!W.book.receive(k.n, () => FO.confirm(k.foe.i, k.by, 0, 0, k.foe))) return desync();
  }
  syncRoll(batch.R);
  FO.resetPrediction(); FO.syncBegin();
  for (const o of batch.foes) FO.guestSpawn(o);
  FO.syncEnd(); W.rejected = 0; W.lastFrame = batch.R.frame; W.got = batch.n; W.synced = true; W.collect = null;
  // 現在の床を復元し、自分が切断中に拾った未受領分を送り直す。
  LO.syncIn(batch.loot); FE.syncIn(batch.loot);
  if (!closing) sendPickups(true);
}
const same = (i, a) => !!F.sides[i] && sideDim(i) === a.d && F.sides[i].seed === a.s;
function syncRoll(h) {
  const R = ctx.R, falling = h.phase === 'fall';
  for (const i of [0, 1]) {
    const a = h.sides && h.sides[i], st = sideState(i); if (!a || !DIMS[a.d] || (falling && i === h.side)) continue;
    const building = h.phase === 'build' && i === h.side;
    if (same(i, a) && (st === 'ok' || (building && st === 'build') || (st === 'warn' && h.phase === 'escape' && i === h.side))) continue;
    if (building) rebuildSide(i, a.d, a.s); else restoreSide(i, a.d, a.s);
    W.fix = i;
  }
  const sameVote = R.phase === 'warn' && R.roll === h.roll && R.seed === h.seed && R.side === h.side && R.cands.join() === h.cands.join();
  Object.assign(R, { bossDown: !!h.down, kingReady: !!h.king, roll: h.roll, next: h.next, seed: h.seed, post: !!h.post, resoOn: !!h.reso, bossKills: h.bk | 0 });
  if (h.phase === 'warn') {
    if (!sameVote) openWarn(h.side, h.warn, h.cands, h.rares || {}, h.t);
    alignWarn(h.t); R.mate = h.pick || null; R.redraw = true;
    if (!R.pick) R.pick = h.mate || null;
    if (R.pick && R.pick !== h.mate) W.ballot.submit(R);
  } else if (h.phase === 'escape') {
    const sameEscape = R.phase === 'escape' && R.side === h.side && sideState(h.side) === 'warn';
    Object.assign(R, { side: h.side, cands: h.cands, rares: h.rares, pick: h.pick, warn: h.warn, gauge: 1 });
    if (!sameEscape) startEscape(h.pick, h.warn);
    alignWarn(h.t);
  }
  else if (falling) { R.pick = h.pick; if (R.phase !== 'fall' || R.side !== h.side) { Object.assign(R, { side: h.side, cands: h.cands || [] }); collapse(h.pick, []); } }
  else if (h.phase === 'build') Object.assign(R, { phase: 'build', side: h.side, pick: h.pick, t: h.t });
  else Object.assign(R, { phase: h.phase === 'boss' ? 'boss' : 'hunt', side: h.side, gauge: h.gauge, cands: [], pick: h.portal >= 0 ? 'home' : h.phase === 'boss' ? h.pick : null, t: 0 });
  W.portal = h.portal >= 0 ? h.portal : -1; if (W.portal < 0 && h.phase !== 'build' && !falling && portalAt()) removePortal();
}
// 作り直した 側に 立って いたら、近くの 歩ける 所へ
function stand() {
  W.fix = -1; const p = ctx.P.pos; if (free(p.x, p.z, .3)) return;
  for (let r = .5; r < 12; r += .5) for (let k = 0, n = Math.round(r * 8); k < n; k++) { const a = k / n * 6.283, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (free(x, z, .34)) { p.x = x; p.z = z; return; } }
}
