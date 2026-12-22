import { BATTLE } from './data/battle/tune.js';
// 界主だけの大技。地面を一度決めたら追尾しない。状態は個体とともに破棄する。
import { BOSS_TRIAL as B, TUNE } from './data/tune.js';
import { ctx } from './state.js';
import { warnFx } from './fx3d.js';
import { slamAt } from './foeact.js';

export function bossHp(roll) {
  for (let i = 1; i < B.hp.length; i++) {
    const [from, a] = B.hp[i - 1], [to, b] = B.hp[i];
    if (roll <= to) return a + (b - a) * (roll - from) / (to - from);
  }
  return B.hp[B.hp.length - 1][1];
}

export function prepareBoss(e) {
  e.hp = e.max = e.d.hp * TUNE.enemyHp * bossHp(ctx.R.roll) * BATTLE.bossHp;
  e.pow *= BATTLE.bossAttack / BATTLE.attack;
  e.arrived = ctx.t;
  e.rest = B.first;
}

export function stepBoss(e, dt) {
  const m = B.moves[e.k], p = ctx.aim ? ctx.aim(e) : ctx.P;   // ペア：ねらって いる 人へ
  if (!m || e.fall || e.drop > 0 || p.down) return;
  const h = e.tell;
  if (h) {
    // 詠唱中の凍結、巨人の毒・炎、森の取り巻き撃破、女王への集中攻撃で阻止。
    if (e.frz > 0 || (m.brittle && (e.psn > 0 || e.brn > 0)) ||
        (m.kills && ctx.kills - h.kills >= m.kills) ||
        (m.burst && h.hp - e.hp >= m.burst * TUNE.enemyHp)) {
      e.tell = null;
      return;
    }
    if ((h.time -= dt) > 0) return;
    e.tell = null;
    slamAt(e, e.d, h.x, h.z, h.radius, e.d.dmg * m.power, '大技');
    return;
  }
  if (e.frz > 0 || (e.rest -= dt) > 0 || e.mode !== 'walk') return;
  const { x, z } = p.pos;
  if (Math.hypot(x - e.x, z - e.z) > B.reach) return;
  e.rest = m.gap * (e.hp <= e.max * B.rage ? B.interval : 1);
  if (m.brittle && (e.psn > 0 || e.brn > 0)) return;
  const lead = m.lead && p === ctx.P && p.moving ? m.lead : 0;
  const v = ctx.hold.vec();
  const [dx, dz] = lead ? ctx.cam.screenToWorldDir(v.x, v.y) : [0, 0];
  const tx = m.center ? e.x : x + lead * dx;
  const tz = m.center ? e.z : z + lead * dz;
  const time = m.wind * TUNE.foeWind;
  e.tell = { x: tx, z: tz, radius: m.radius, time, hp: e.hp, kills: ctx.kills };
  // 通常攻撃の始動を遅らせ、予告を重ねずに反撃の間を作る。
  e.cd = Math.max(e.cd, time + B.recovery);
  warnFx(tx, tz, m.radius, time, e);
}
