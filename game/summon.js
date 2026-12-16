// 召喚：小さな ペンギン「こぺん」。召喚数まで・秒が たつと 消える。いちばん 近い 敵へ 走って つつく
// 強さは 攻撃力 × TUNE.sumAtk × 召喚獣の 強さ（召喚数は 攻撃力に つながない）。ひとりの 相棒（solo）は 大きく
import { createSwarm } from '../engine/swarm.js';
import { TUNE } from './data/tune.js';
import { MINI } from './data/models.js';
import { nearest } from './enemies.js';
import { free } from './field.js';
import { burst } from './bits.js';
import { dmgFoe } from './proc.js';
import { giantPose } from './skillStage.js';
import { ctx } from './state.js';

const L = []; let sw = null;
export function makeSummons() { sw = createSwarm(ctx.scene, MINI, 16); }
export function clearSummons() { L.length = 0; }
export const summonCount = () => L.length;

// cap：この 数までは 召喚数が 足りなくても 出す（必殺技の 精霊大行進）
export function spawnSummon(sec, origin, cap = 0, big = false) {   // big：守護の大精霊（1体だけ・大きく 強い。数には 入れない）
  const P = ctx.P;
  if (big) { const o = L.find(s => s.big); if (o) { o.life = Math.max(o.life, sec); return false; } }
  else if (L.filter(s => !s.big).length >= Math.max(cap, ctx.B.S.summon)) { const o = L.reduce((a, b) => a.life < b.life ? a : b, L[0]); if (o) o.life = Math.max(o.life, sec); return false; }
  const a = Math.random() * Math.PI * 2, x = P.pos.x + Math.cos(a) * .9, z = P.pos.z + Math.sin(a) * .9;
  L.push({ x: free(x, z, .2) ? x : P.pos.x, z: free(x, z, .2) ? z : P.pos.z, y: 2, vy: 0, life: sec, cd: .3, ry: a, t: Math.random() * 9, hop: 0, origin, big });
  burst(x, .5, z, 0xe8f4ff, 6, 2.5, .1, .3);
  return true;
}

export function updSummons(dt) {
  const P = ctx.P, S = ctx.B.S, big = !!ctx.B.flags.solo, sp = 7.5 * (big ? .9 : 1);
  sw.begin();
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i]; s.life -= dt; s.t += dt; s.cd -= dt;
    if (s.life <= 0 || P.down) { burst(s.x, .4, s.z, 0xe8f4ff, 5, 2, .1, .3); L[i] = L[L.length - 1]; L.pop(); continue; }
    if (s.y > 0) { s.vy -= 20 * dt; s.y = Math.max(0, s.y + s.vy * dt); }
    const e = nearest(s.x, s.z, s.big ? 9 : 7), reach = s.big ? 1.5 : big ? 1.1 : .8;
    let tx = P.pos.x - s.x, tz = P.pos.z - s.z, go = Math.hypot(tx, tz) > 2.2;
    if (e) { tx = e.x - s.x; tz = e.z - s.z; go = Math.hypot(tx, tz) > reach; }
    const L2 = Math.hypot(tx, tz) || 1;
    if (go) { const nx = s.x + tx / L2 * sp * dt, nz = s.z + tz / L2 * sp * dt; if (free(nx, s.z, .15)) s.x = nx; if (free(s.x, nz, .15)) s.z = nz; s.hop += dt; }
    if (L2 > .05) s.ry = Math.atan2(tx, tz);
    if (e && !go && s.cd <= 0) {
      s.cd = TUNE.sumRate; s.peck = .15;
      dmgFoe(e, S.atk * TUNE.sumAtk * (s.big ? 4.5 : 1) * (1 + S.sumPow / 100), { src: 'summonPen', depth: 1, origin: s.origin, summon: 1, kx: tx / L2 * 1.5, kz: tz / L2 * 1.5 });
    }
    s.peck = Math.max(0, (s.peck || 0) - dt);
    const k = s.big ? 2.3 : big ? 1.55 : 1, hop = go ? Math.abs(Math.sin(s.hop * 14)) * .12 : 0, fade = s.life < 1 ? s.life : 1;
    if(s.big)giantPose(s.x,s.y+hop,s.z,s.ry,k*fade,s.t);
    sw.put(s.x, s.y + hop, s.z, s.ry, k * fade, k * fade, k * fade, null, s.peck > 0 ? .5 : 0, s.peck * 2, 0);
  }
  sw.end();
}
