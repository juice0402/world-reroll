// ペアの 相手の ペンギン（冒険中）。自分の 位置を 送り、届いた 相手の 位置へ なめらかに よせる
// #101：見えるのは 相手の 姿だけ（敵・ロール・落とし物は まだ 1人ずつ）
import { ctx } from './state.js';
import { NET } from './data/net.js';
import { link } from './net/link.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';

let pg = null, buf = [], off = Infinity, gotT = -9, sendT = 0, lookKey = '';
const r2 = v => Math.round(v * 100) / 100, clock = () => performance.now() / 1000;
const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

// 届いた 位置を、送った 側の 時計（c）で ならべて おく。通信の ゆれ（届く 間が ばらつく）を 動きに 出さない ため
link.onPos = m => {
  if (m.s === link.s.you || !isFinite(m.x) || !isFinite(m.z) || !isFinite(m.c)) return;
  const now = clock(), last = buf[buf.length - 1];
  if (last && (m.r !== last.r || m.c < last.c - 1)) { buf = []; off = Infinity; }   // 新しい 冒険・相手が 読みこみ直した
  off = Math.min(off + .0005, now - m.c);   // 時計の ずれ（いちばん 早く 届いた ときの 差に そろえる・少しずつ ゆるめる）
  if (!last || m.c > last.c) { buf.push(m); if (buf.length > 30) buf.shift(); }
  gotT = now;
};

// いま 見せる 姿：少し 前の 時刻の、前後 2つの 位置の あいだ
function sample(now) {
  const T = now - off - NET.delay, n = buf.length, z = buf[n - 1];
  if (T >= z.c) {   // 次が まだ：同じ 速さで 少しだけ 先へ
    const y = buf[n - 2], k = y && z.m && z.c > y.c ? Math.min(T - z.c, NET.ahead) / (z.c - y.c) : 0;
    return y && k ? { x: z.x + (z.x - y.x) * k, z: z.z + (z.z - y.z) * k, f: z.f, m: z.m, w: z.w, d: z.d } : z;
  }
  let i = n - 1; while (i > 0 && buf[i - 1].c > T) i--;
  const a = buf[i - 1] || buf[i], b = buf[i], k = b.c > a.c ? Math.max(0, (T - a.c) / (b.c - a.c)) : 1;
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, f: turn(a.f, b.f, k), m: b.m, w: b.w, d: b.d };
}

function wear() {
  const mate = link.mate(), look = (mate && mate.look) || {}, key = JSON.stringify(look);
  if (key === lookKey) return; lookKey = key;
  try { dress(pg, look.gear || ctx.B.gear, look.body); } catch { dress(pg, ctx.B.gear); }   // 知らない 装備は 自分と 同じ 形で
}

export const mateOf = () => pg;
export function hideMate() { if (pg) pg.g.visible = false; buf = []; off = Infinity; }

// 冒険が 終わった：ホストなら 部屋を ロビーへ もどす
export function endMate() { if (!ctx.pair) return; ctx.pair = false; hideMate(); if (link.isHost()) link.back(); }

export function updMate(dt) {
  if (!ctx.pair || ctx.mode !== 'battle') { if (pg && pg.g.visible) hideMate(); return; }
  const P = ctx.P;
  sendT -= dt;
  if (sendT <= 0) { sendT += 1 / NET.hz; if (sendT < -.2) sendT = 0; link.pos({ c: Math.round(clock() * 1000) / 1000, x: r2(P.pos.x), z: r2(P.pos.z), f: r2(P.face), m: P.moving ? 1 : 0, w: r2(P.swing), d: P.down ? 1 : 0, r: link.s.run }); }
  const now = clock();
  if (!buf.length || buf[buf.length - 1].r !== link.s.run || now - gotT > NET.lost) { if (pg) pg.g.visible = false; return; }
  if (!pg) { pg = buildPenguin(true); ctx.scene.add(pg.g); pg.g.visible = false; lookKey = ''; }
  wear();
  const g = sample(now), p = pg.g.position, mv = Math.hypot(g.x - p.x, g.z - p.z);
  p.set(g.x, 0, g.z); pg.g.rotation.y = g.f; pg.g.visible = true;
  posePenguin(pg, g.d ? { t: ctx.t, dt, down: 4 } : { t: ctx.t, dt, mv: !!g.m && mv > .0005, spd: 1, sw: g.w || 0 });
}
