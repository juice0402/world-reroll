// 自分の 攻撃：自動で いちばん 近い 敵へ（剣＝まわりを 切る・杖＝弾）。必殺技は キャラを タップ
// 必殺技で たおした 敵は 必殺技の もどりを ちぢめない（くり返し 出つづけない）
import { createSwarm } from '../engine/swarm.js';
import { TUNE } from './data/tune.js';
import { WEAPONS } from './data/weapons.js';
import { BOLT } from './data/models.js';
import { foesNear, nearest, hitFoe } from './enemies.js';
import { walkAt } from './field.js';
import { bit, burst } from './bits.js';
import { ring, slashFx } from './fx3d.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const BL = [];
let boltSw = null;
export function makeCombat() { boltSw = createSwarm(ctx.scene, BOLT, 160, { shadow: false, mat: { emissive: 0x2a6a88 } }); }
export function clearCombat() { BL.length = 0; }

export function updCombat(dt) {
  const P = ctx.P, W = WEAPONS[P.weapon];
  if (!P.down) {
    P.atkT -= dt * TUNE.atkRate;
    const reach = W.kind === 'arc' ? W.reach + .4 : W.range, x = P.pos.x, z = P.pos.z;
    const tg = nearest(x, z, reach);
    if (tg) { P.aim = Math.atan2(tg.x - x, tg.z - z); P.aimT = 0; }
    if (tg && P.atkT <= 0) {
      P.atkT = 1 / W.rate; P.swing = 1;
      if (W.kind === 'arc') slash(P, W); else { BL.push({ x, z, vx: Math.sin(P.aim) * W.speed, vz: Math.cos(P.aim) * W.speed, t: 0, life: W.range / W.speed, W }); sfx('shot'); }
    }
  }
  boltSw.begin();
  for (let i = BL.length - 1; i >= 0; i--) {
    const b = BL[i]; b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt;
    let gone = b.t > b.life || !walkAt(b.x, b.z);
    if (!gone) foesNear(b.x, b.z, .35, e => { hitFoe(e, b.W.dmg * TUNE.atkDmg, b.vx / b.W.speed * b.W.knock * 8, b.vz / b.W.speed * b.W.knock * 8, 'atk'); burst(b.x, .6, b.z, 0x9fe4ff, 4, 2.5, .1, .3); gone = true; return true; });
    if (gone) { BL[i] = BL[BL.length - 1]; BL.pop(); continue; }
    boltSw.put(b.x, .6, b.z, Math.atan2(b.vx, b.vz), 1, 1, 1, null, 0, 0, b.t * 10);
  }
  boltSw.end();
}

// 剣：向いた 方の 扇の 中を ぜんぶ 切る
function slash(P, W) {
  const x = P.pos.x, z = P.pos.z, half = W.arc / 2 * Math.PI / 180;
  foesNear(x, z, W.reach, (e) => {
    let a = Math.atan2(e.x - x, e.z - z) - P.aim; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    if (Math.abs(a) <= half) { const dx = e.x - x, dz = e.z - z, L = Math.hypot(dx, dz) || 1; hitFoe(e, W.dmg * TUNE.atkDmg, dx / L * W.knock * 8, dz / L * W.knock * 8, 'atk'); }
    return false;
  });
  slashFx(x, z, P.aim, W.reach);   // 切った あとの 三日月の すじ
  for (let k = 0; k < 4; k++) {   // 先の ほうに 小さな きらめき
    const a = P.aim - half * .7 + half * 1.4 * Math.random(), r = W.reach * (.7 + Math.random() * .3);
    bit(x + Math.sin(a) * r, .55, z + Math.cos(a) * r, Math.sin(a) * 2, .5, Math.cos(a) * 2, 0xfff4dc, .1, .22, 0);
  }
  sfx('swing');
}

// 必殺技（使えるときだけ）
export function special() {
  const P = ctx.P; if (P.down || P.spT > 0) return false;
  P.spT = TUNE.spCd; P.swing = 1;
  const x = P.pos.x, z = P.pos.z, R = TUNE.spRadius;
  foesNear(x, z, R, (e, d) => { const L = d || 1; hitFoe(e, TUNE.spDmg * TUNE.atkDmg, (e.x - x) / L * 6, (e.z - z) / L * 6, 'sp'); return false; });
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; bit(x, .4, z, Math.sin(a) * R * 2.4, 1.5, Math.cos(a) * R * 2.4, k % 2 ? 0xffe2a0 : 0xfff6e0, .26, .42, 2); }
  burst(x, .6, z, 0xffd27a, 24, 7, .22, .7);
  ring(x, z, .4, R, .45, 0xffe2a0, 1); ring(x, z, .2, R * .6, .3, 0xffffff, .8);   // 衝撃の 輪
  ctx.shake = .35; sfx('boom');
  return true;
}
