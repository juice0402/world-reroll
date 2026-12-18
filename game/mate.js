// ペアの 相手の ペンギン（冒険中）。自分の 位置を 送り、届いた 相手の 位置を なめらかな 動きに して 見せる（計算は net/smooth.js）
// 敵と ロールは game/net/world.js が そろえる（#106・ここから 毎こま 呼ぶ。M＝敵が ねらう「相手の 代わり」）。落とし物は まだ 1人ずつ。?net=1 で 通信の 札（おくれ・ゆれ・計算か 写しか）
import { ctx } from './state.js';
import { NET } from './data/net.js';
import { TUNE } from './data/tune.js';
import { link } from './net/link.js';
import { createTrack } from './net/smooth.js';
import { openWorld as open, closeWorld, tickWorld, worldStat } from './net/world.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';

const track = createTrack(NET), clock = () => performance.now() / 1000, r2 = v => Math.round(v * 100) / 100;
let pg = null, sendT = 0, lookKey = '', lx = 0, lz = 0, vx = 0, vz = 0, wasMove = false, seen = 0, tag = null, tagT = 0;

link.onPos = m => { if (m.s !== link.s.you && isFinite(m.x) && isFinite(m.z) && isFinite(m.c)) track.push(m, clock()); };

function wear() {
  const mate = link.mate(), look = (mate && mate.look) || {}, key = JSON.stringify(look);
  if (key === lookKey) return; lookKey = key;
  try { dress(pg, look.gear || ctx.B.gear, look.body); } catch { dress(pg, ctx.B.gear); }   // 知らない 装備は 自分と 同じ 形で
}
function ready() { if (!pg) { pg = buildPenguin(true); ctx.scene.add(pg.g); pg.g.visible = false; lookKey = ''; } wear(); }

export const mateOf = () => pg;
export const M = { pos: { x: 0, z: 0 }, down: false, on: false };   // 相手の いま 見えて いる 位置（敵の ねらい・game/net/foes.js の aim）
export const openWorld = () => { M.on = false; open(M); };   // 出撃の しゅんかん（game/main.js の startRun）
export function hideMate() { if (pg) pg.g.visible = false; track.reset(); }

// 冒険が 終わった：自分が 終えた ことを 部屋へ（2人とも 終えたら 部屋は ロビーへ もどる）
export function endMate() { if (!ctx.pair) return; ctx.pair = false; hideMate(); closeWorld(); link.end(); }

// 自分の 位置を 送る：歩いて いる 間は NET.hz・止まって いる 間は NET.idleHz・変わった しゅんかんは すぐ
function send(dt) {
  const P = ctx.P, k = dt > 0 ? Math.min(1, dt * 20) : 1;
  if (dt > 0) { vx += ((P.pos.x - lx) / dt - vx) * k; vz += ((P.pos.z - lz) / dt - vz) * k; }   // 実際に 進んだ 速さ（壁で 止まれば 0）
  lx = P.pos.x; lz = P.pos.z;
  const move = !!P.moving && !P.down; sendT -= dt;
  if (sendT > 0 && move === wasMove) return;
  sendT = move === wasMove ? Math.max(sendT, -.05) + 1 / (move ? NET.hz : NET.idleHz) : 1 / (move ? NET.hz : NET.idleHz); wasMove = move;
  link.pos({ c: Math.round(clock() * 1000) / 1000, x: r2(P.pos.x), z: r2(P.pos.z), f: r2(P.face), vx: move ? r2(vx) : 0, vz: move ? r2(vz) : 0, m: move ? 1 : 0, w: r2(P.swing), d: P.down ? 1 : 0, r: link.s.run });
}

export function updMate(dt) {
  if (!ctx.pair || ctx.mode !== 'battle') { if (pg && pg.g.visible) hideMate(); return; }
  send(dt); see(dt); tickWorld(dt);
}
function see(dt) {
  ready();   // 相手の 形は 出撃の しゅんかんに 作って おく（はじめて 届いた こまで 止まらない）
  const now = clock(), g = track.run() === link.s.run && track.age(now) < NET.lost ? track.sample(now, dt) : null;
  M.on = !!g; if (!g) { pg.g.visible = false; return; }
  M.pos.x = g.x; M.pos.z = g.z; M.down = !!g.d;
  const p = pg.g.position, v = pg.g.visible && dt > 0 ? Math.hypot(g.x - p.x, g.z - p.z) / dt : 0;
  seen += (v - seen) * Math.min(1, dt * 12);   // 見えて いる 速さ（歩く 動きは これに 合わせる＝足が すべらない）
  p.set(g.x, 0, g.z); pg.g.rotation.y = g.f; pg.g.visible = true;
  posePenguin(pg, g.d ? { t: ctx.t, dt, down: 4 } : { t: ctx.t, dt, mv: seen > .5, spd: Math.max(.6, Math.min(1.8, seen / TUNE.speed)), sw: g.w || 0 });
  if (NET.show) showTag(dt);
}

// ?net=1：通信の 札（おくれ＝見せて いる 姿の 古さ・ゆれ・往復・先読みの 回数）
function showTag(dt) {
  tagT -= dt; if (tagT > 0) return; tagT = .5;
  if (!tag) { tag = document.createElement('div'); tag.style.cssText = 'position:absolute;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:30;padding:4px 8px;border-radius:6px;background:rgba(10,13,18,.7);color:#f2ebda;font:700 11px/1.4 ui-monospace,Menlo,monospace;pointer-events:none'; (document.getElementById('app') || document.body).appendChild(tag); }
  const S = track.stat;
  tag.textContent = `おくれ ${Math.round(S.delay * 1000)}ms・ゆれ ${Math.round(S.jit * 1000)}ms・往復 ${link.rtt ? Math.round(link.rtt) : '-'}ms・先読み ${S.under}・受信 ${S.n}・${worldStat()}`;
}
