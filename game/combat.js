// 自分の 攻撃：自動で いちばん 近い 敵へ（剣・大剣・盾＝まわりを 切る／杖・弓＝弾）。必殺技は キャラを タップ
// 強さは 攻撃力 × 武器の mult・速さは 攻撃速度・とどく 長さは 攻撃範囲・弾は 貫通と 分裂。当てるのは proc.js の dmgFoe
// 必殺技で たおした 敵は 必殺技の 待ちを ちぢめない（main の onKill）
import { createSwarm } from '../engine/swarm.js';
import { TUNE } from './data/tune.js';
import { SPECIALS } from './data/kit.js';
import { BOLT, ARROW, WAVE } from './data/models.js';
import { foesNear, nearest } from './enemies.js';
import { flyAt } from './field.js';
import { bit, burst } from './bits.js';
import { slashFx } from './fx3d.js';
import { arcFx, burnFx } from './fx16.js';
import { sfx } from './sound.js';
import { dmgFoe, doAct, emit } from './proc.js';
import { cutArc, cutCircle } from './grass.js';
import { ctx } from './state.js';

const BL = [], SW = {};
export function makeCombat() {
  SW.bolt = createSwarm(ctx.scene, BOLT, 160, { shadow: false, mat: { emissive: 0x2a6a88 } });
  SW.arrow = createSwarm(ctx.scene, ARROW, 160, { shadow: false });
  SW.wave = createSwarm(ctx.scene, WAVE, 24, { shadow: false, mat: { emissive: 0x6a5020 } });
}
export function clearCombat() { BL.length = 0; }

// 弾を 1つ（m：形・left：あと 何体 当たるか・dmg：当たった 強さ）
function shot(x, z, a, speed, range, m, left, dmg, o) { BL.push({ x, z, a, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, t: 0, life: range / speed, m, left, dmg, o, hit: new Set() }); }

// 大剣の 斬撃（効果の wave から）
export function spawnWave(dmg, depth, origin) {
  const P = ctx.P; shot(P.pos.x, P.pos.z, P.aim, 12, 7 * (1 + ctx.B.S.area / 100), 'wave', 99, dmg, { src: 'wave', depth, origin, elem: ctx.B.elem });
  sfx('swing');
}

export function updCombat(dt) {
  const P = ctx.P, B = ctx.B, S = B.S, W = B.W;
  if (!P.down) {
    P.atkT -= dt * TUNE.atkRate * S.aspd / 100;
    const area = 1 + S.area / 100, reach = W.kind === 'arc' ? W.reach * area + .4 : W.range, x = P.pos.x, z = P.pos.z;
    const tg = pick(x, z, reach);
    if (tg) { P.aim = Math.atan2(tg.x - x, tg.z - z); P.aimT = 0; }
    if (tg && P.atkT <= 0) {
      P.atkT = 1 / W.rate; P.swing = 1;
      const dmg = S.atk * W.mult, o = { src: B.weapon, depth: 0, origin: 'atk', elem: B.elem };
      if (W.kind === 'arc') slash(P, W, dmg, area, o);
      else {
        const n = 1 + S.split, left = 1 + (W.pierce || 0) + S.pierce;
        for (let k = 0; k < n; k++) shot(x, z, P.aim + (k - (n - 1) / 2) * .21, W.speed, W.range, W.shot, left, dmg, o);
        sfx('shot');
      }
      emit('attack', {}, 0);
    }
  }
  for (const k in SW) SW[k].begin();
  for (let i = BL.length - 1; i >= 0; i--) {
    const b = BL[i]; b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt;
    let gone = b.t > b.life || (b.m !== 'wave' && !flyAt(b.x, b.z));
    if (!gone) foesNear(b.x, b.z, b.m === 'wave' ? .8 : .35, e => {
      if (b.hit.has(e)) return false;
      b.hit.add(e); const k = b.m === 'wave' ? 3 : W.knock * 8;
      dmgFoe(e, b.dmg, Object.assign({ kx: Math.sin(b.a) * k, kz: Math.cos(b.a) * k }, b.o));
      burst(b.x, .6, b.z, b.m === 'arrow' ? 0xf1efe8 : b.m === 'wave' ? 0xffe2a0 : 0x9fe4ff, 4, 2.5, .1, .3);
      if (--b.left <= 0) { gone = true; return true; }
      return false;
    });
    if (gone) { BL[i] = BL[BL.length - 1]; BL.pop(); continue; }
    if (b.m === 'wave') cutCircle(b.x, b.z, .9);
    const s = b.m === 'wave' ? 1 + b.t * 1.2 : 1;
    SW[b.m].put(b.x, .6, b.z, b.a, s, 1, 1, null, 0, 0, b.m === 'bolt' ? b.t * 10 : 0);
  }
  for (const k in SW) SW[k].end();
}

// ねらう 敵：ふつうは いちばん 近い 敵。ボス優先（ctx.tgt 'boss'）なら とどく 中の ボス → いなければ いちばん かたい 敵
function pick(x, z, r) {
  if (ctx.tgt !== 'boss') return nearest(x, z, r);
  let best = null, bv = -1;
  foesNear(x, z, r, e => { const v = (e.d.boss ? 1e6 : 0) + e.max; if (v > bv) { bv = v; best = e; } return false; });
  return best;
}

// 剣・大剣・盾：向いた 方の 扇の 中を ぜんぶ 切る
function slash(P, W, dmg, area, o) {
  const x = P.pos.x, z = P.pos.z, half = W.arc / 2 * Math.PI / 180, reach = W.reach * area, fire = W.model === 'greatsword';   // こはくの 大剣は 炎の 見た目
  foesNear(x, z, reach, (e) => {
    let a = Math.atan2(e.x - x, e.z - z) - P.aim; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    if (Math.abs(a) <= half) { const dx = e.x - x, dz = e.z - z, L = Math.hypot(dx, dz) || 1; dmgFoe(e, dmg, Object.assign({ kx: dx / L * W.knock * 8, kz: dz / L * W.knock * 8 }, o)); if (fire) burnFx(e, 1.2); }
    return false;
  });
  cutArc(x, z, reach, P.aim, half);   // 草も 切れる
  if (W.bash) {   // 盾：金の 弧と 吹き飛ぶ かけら
    slashFx(x, z, P.aim, reach, 0xffd87a);
    for (let k = 0; k < 4; k++) { const a = P.aim - half * .7 + half * 1.4 * Math.random(), r = reach * (.7 + Math.random() * .3); bit(x + Math.sin(a) * r, .55, z + Math.cos(a) * r, Math.sin(a) * 3, 1.2, Math.cos(a) * 3, 0xe8d6b0, .12, .35, 8); }
  } else arcFx(x, z, P.aim, reach, half, fire ? 'fire' : 'none');   // 白い 細い 弧（炎は 橙）と 細かい かけら（game/fx16.js）
  sfx('swing');
}

// 必殺技（使えるときだけ）。待ちは ビルドの spCd（クールタイム短縮 ずみ）
export function special() {
  const P = ctx.P, B = ctx.B; if (P.down || P.spT > 0 || ctx.mode !== 'battle') return false;
  P.spT = B.spCd; P.spCut = B.spCd * TUNE.spCutMax; P.swing = 1;
  const R = ctx.REP; R.fires[B.special] = (R.fires[B.special] || 0) + 1;
  doAct(SPECIALS[B.special].act, {}, 1, B.special, 'sp');
  if (B.special !== 'blast') { ctx.shake = .15; sfx('ready'); }
  return true;
}
