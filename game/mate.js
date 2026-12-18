// ペアの 相手の ペンギン（冒険中）。自分の 位置を 送り、届いた 相手の 位置へ なめらかに よせる
// #101：見えるのは 相手の 姿だけ（敵・ロール・落とし物は まだ 1人ずつ）
import { ctx } from './state.js';
import { NET } from './data/net.js';
import { link } from './net/link.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';

let pg = null, got = null, gotT = -9, sendT = 0, lookKey = '';
const r2 = v => Math.round(v * 100) / 100;
const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

link.onPos = m => { if (m.s !== link.s.you && isFinite(m.x) && isFinite(m.z)) { got = m; gotT = performance.now() / 1000; } };

function wear() {
  const mate = link.mate(), look = (mate && mate.look) || {}, key = JSON.stringify(look);
  if (key === lookKey) return; lookKey = key;
  try { dress(pg, look.gear || ctx.B.gear, look.body); } catch { dress(pg, ctx.B.gear); }   // 知らない 装備は 自分と 同じ 形で
}

export const mateOf = () => pg;
export function hideMate() { if (pg) pg.g.visible = false; got = null; }

// 冒険が 終わった：ホストなら 部屋を ロビーへ もどす
export function endMate() { if (!ctx.pair) return; ctx.pair = false; hideMate(); if (link.isHost()) link.back(); }

export function updMate(dt) {
  if (!ctx.pair || ctx.mode !== 'battle') { if (pg && pg.g.visible) hideMate(); return; }
  const P = ctx.P;
  sendT -= dt;
  if (sendT <= 0) { sendT = 1 / NET.hz; link.pos({ x: r2(P.pos.x), z: r2(P.pos.z), f: r2(P.face), m: P.moving ? 1 : 0, w: r2(P.swing), d: P.down ? 1 : 0, r: link.s.run }); }
  const now = performance.now() / 1000;
  if (!got || got.r !== link.s.run || now - gotT > NET.lost) { if (pg) pg.g.visible = false; return; }
  if (!pg) { pg = buildPenguin(true); ctx.scene.add(pg.g); pg.g.visible = false; lookKey = ''; }
  wear();
  const p = pg.g.position, far = Math.hypot(got.x - p.x, got.z - p.z) > NET.snap || !pg.g.visible, k = far ? 1 : Math.min(1, dt * NET.ease);
  p.x += (got.x - p.x) * k; p.z += (got.z - p.z) * k; p.y = 0;
  pg.face = far ? got.f : turn(pg.face || 0, got.f, Math.min(1, dt * 16)); pg.g.rotation.y = pg.face;
  pg.g.visible = true;
  posePenguin(pg, got.d ? { t: ctx.t, dt, down: 4 } : { t: ctx.t, dt, mv: !!got.m, spd: 1, sw: got.w || 0 });
}
