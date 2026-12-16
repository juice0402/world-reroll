// 通常敵の編成と詠唱。群れ全体が術師になるのを防ぐため、混ぜるのは1枠だけ。
import { difficulty } from './difficulty.js';
import { RAID as R, TUNE, DIFFICULTY as D } from './data/tune.js';
import { GUEST } from './data/foes3.js';
import { free, sideState, sideOf, sideDim } from './field.js';
import { warnFx, ring } from './fx3d.js';
import { slamAt, close, snd } from './foeact.js';

const living = o => o.hp > 0 && !o.fall;
export function guest(dim, roll, side, list, rnd) {
  if (!GUEST[dim] || roll < R.first || rnd() >= R.chance * difficulty(roll).guest) return null;
  if (roll >= R.necroRoll && rnd() < R.necroChance &&
      !list.some(o => o.k === 'necro' && living(o) && sideOf(o.x,o.z) === side)) return 'necro';
  // 左右の組み合わせを編成にも反映。召喚者の上限・枠数とドロップ元の世界は維持。
  const other = GUEST[sideDim(1-side)];
  let key = roll >= R.batRoll && rnd() < R.batChance ? 'bat' : GUEST[dim];
  if (roll >= D.mixFrom && key !== 'bat' && other && other !== key && rnd() < D.mixChance) key = other;
  let count = 0;
  for (const o of list) if (o.k === key && living(o) && ++count >= R.perKind) return null;
  return key;
}

// 骨兵は術者の左右。予告した位置が崩れたり主人公が踏み込んだら、その印からは呼ばない。
function safe(p, P) {
  return sideState(p.side) === 'ok' && sideDim(p.side) === p.dim && free(p.x,p.z,R.bone.r)
    && Math.hypot(P.pos.x-p.x,P.pos.z-p.z) >= R.safe;
}
function marks(e, list, P) {
  let count = 0;
  for (const o of list) if (o.master === e && living(o)) count++;
  const limit = Math.min(R.bones-count, R.lifetimeBones-(e.raised || 0), TUNE.enemyMax-list.length);
  const spots = [], side = sideOf(e.x,e.z), dim = sideDim(side);
  if (!GUEST[dim]) return spots;
  for (const s of [-1,1]) {
    if (spots.length >= limit) break;
    const x = e.x + s*e.dz*R.radius, z = e.z - s*e.dx*R.radius;
    const p = {x,z,side,dim};
    if (sideOf(x,z) === side && safe(p,P)) spots.push(p);
  }
  return spots;
}

export function cast(e, dt, P, dist, ux, uz, list, spawn, volley) {
  const d = e.d;
  if (P.down) { e.mode = 'walk'; e.cd = d.cd; return; }
  if (e.mode === 'walk') {
    e.cd -= dt;
    if (dist > d.range || e.cd > 0) {
      const speed = d.spd*TUNE.enemySpd;
      const dir = dist > d.range ? 1 : dist < d.range*R.retreat ? -1 : 0;
      e.vx = dir*ux*speed; e.vz = dir*uz*speed;
      e.ry = Math.atan2(ux,uz);
      return;
    }
    e.dx = ux; e.dz = uz; e.ry = Math.atan2(ux,uz);
    e.mode = 'wind'; e.mt = e.mw = Math.max(R.minimumWind,d.windup*TUNE.foeWind);
    e.spell = d.spell === 'raise' && (e.raised || 0) >= R.lifetimeBones ? 'mark' : d.spell;
    if (e.spell === 'raise') {
      e.spots = marks(e,list,P);
      // 枠が空かない間は予告を出さない。
      if (!e.spots.length) { e.mode = 'walk'; e.cd = R.recovery; return; }
      for (const p of e.spots) ring(p.x,p.z,R.safe,R.bone.r,e.mt,e.pal.g);
    } else if (e.spell === 'mark') {
      e.ax = P.pos.x; e.az = P.pos.z;
      warnFx(e.ax,e.az,d.area,e.mt);
    }
    return;
  }
  e.mt -= dt;
  if (e.mt > 0) return;
  if (e.mode === 'hit') { e.mode = 'walk'; e.cd = d.cd; return; }
  e.mode = 'hit'; e.mt = e.mw = R.recovery;
  if (e.spell === 'mark') {
    if (free(e.ax,e.az,0)) slamAt(e,d,e.ax,e.az,d.area,d.dmg);
  } else if (e.spell === 'fan') {
    volley(e,d,e.dx,e.dz);
    if (close(e)) snd('shot');
  } else {
    for (const p of e.spots) {
      if (!safe(p,P) || list.length >= TUNE.enemyMax) continue;
      const o = spawn('bone',p.dim,p.x,p.z);
      if (!o) continue;
      o.master = e; e.raised = (e.raised || 0)+1;
      ring(p.x,p.z,R.bone.r,R.safe,R.recovery,e.pal.a);
      if (close(e)) snd('poof');
    }
  }
}
