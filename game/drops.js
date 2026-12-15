// 落とし物（素材）：たおすと ぽんと 出る → 近づくと すいよせて ひろう。床が くずれると いっしょに なくなる
// ふつうの 素材は お知らせなし。めずらしい 素材だけ 下に 1行
import { createSwarm } from '../engine/swarm.js';
import { TUNE } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { GEM } from './data/models.js';
import { sideOf } from './field.js';
import { burst } from './bits.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const CAP = 360, L = [];
export const drops = L;
let sw = null;
export function makeDrops() { sw = createSwarm(ctx.scene, GEM, CAP, { mat: { emissive: 0x1c1c1c } }); }
export function clearDrops() { L.length = 0; }

// 数の 上限：ふつうの 落とし物は あきらめる・決まった 物（ボスの 素材・宝箱）は いちばん 古い ふつうの 物を 拾った ことに して 場所を あける
function room(it) {
  if (L.length < CAP) return true; if (!it) return false;
  const i = L.findIndex(d => !d.rare && !d.fall);
  if (i < 0) { ctx.bag[it.id] = (ctx.bag[it.id] || 0) + 1; return false; }   // 場所が ない ときは そのまま 持ち物へ
  const d = L[i]; ctx.bag[d.it.id] = (ctx.bag[d.it.id] || 0) + 1; L[i] = L[L.length - 1]; L.pop(); return true;
}
export function spawnDrop(x, z, dim, force) {
  const D = DIMS[dim]; if (!D) return;
  if (L.length >= CAP && !force) return;
  const rare = force === 'rare' || (!force && ctx.rnd() < TUNE.rareRate * (D.rareMul || 1));   // 宝石の楽園は めずらしい 素材が よく 出る
  if (!rare && !force && ctx.rnd() > TUNE.dropRate) return;
  const it = rare ? D.rare : D.drop, a = ctx.rnd() * 6.28, v = 1 + ctx.rnd() * 1.4;
  if (!room(force ? it : null)) return;
  L.push({ x, z, y: .5, vy: 4.5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, it, rare, t: 0, mag: false, fall: false, pal: { a: it.c, w: 0xffffff } });
}

// 決まった 物を 落とす（ボスの 固有の 素材など・it：{ id, c }）
export function spawnItem(x, z, it, rare = true) {
  if (!room(it)) return; const a = ctx.rnd() * 6.28, v = 1 + ctx.rnd() * 1.4;
  L.push({ x, z, y: .5, vy: 5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, it, rare, t: 0, mag: false, fall: false, pal: { a: it.c, w: 0xffffff } });
}
export function fallDrops(i) { for (const d of L) if (sideOf(d.x, d.z) === i) d.fall = true; }

export function updDrops(dt) {
  const P = ctx.P; sw.begin();
  for (let i = L.length - 1; i >= 0; i--) {
    const d = L[i]; d.t += dt;
    if (d.fall) { d.vy -= 22 * dt; d.y += d.vy * dt; if (d.y < -30) { L[i] = L[L.length - 1]; L.pop(); continue; } }
    else if (d.mag) {
      const dx = P.pos.x - d.x, dz = P.pos.z - d.z, dist = Math.hypot(dx, dz), v = 6 + d.t * 10;
      d.x += dx / dist * Math.min(dist, v * dt); d.z += dz / dist * Math.min(dist, v * dt); d.y += (.6 - d.y) * Math.min(1, dt * 10);
      if (dist < .45) { take(d); L[i] = L[L.length - 1]; L.pop(); continue; }
    } else {
      if (d.vy !== 0 || d.y > .3) { d.vy -= 18 * dt; d.y += d.vy * dt; d.x += d.vx * dt; d.z += d.vz * dt; if (d.y <= .3 && d.vy < 0) { d.y = .3; d.vy = 0; } }
      if (!P.down && Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < TUNE.magnet + ctx.B.S.magnet && d.t > .25) { d.mag = true; d.t = 0; }
    }
    const s = d.rare ? 1.5 : 1, bob = d.vy === 0 && !d.mag ? Math.sin(ctx.t * 3 + i) * .06 : 0;
    sw.put(d.x, d.y + bob, d.z, ctx.t * 2 + i, s, s, s, d.pal, d.rare ? .25 + .25 * Math.sin(ctx.t * 8) : 0, .62, .62);
  }
  sw.end();
}

function take(d) {
  ctx.bag[d.it.id] = (ctx.bag[d.it.id] || 0) + 1;
  if (d.rare) { sfx('rare'); burst(d.x, .7, d.z, d.it.c, 10, 3, .12, .6); ctx.onRare && ctx.onRare(d.it); }
  else sfx('pick');
}
export const dropCount = () => L.length;
