// 武器ごとの 手ざわり（数は data/weapons.js の 列・呼ぶのは game/combat.js）。上位互換に しない：遅い 武器は そのぶん べつの 強みを 持つ
//   wind：かまえ（f 1回の 間の うしろ 何割・slow その あいだの 足の 速さの 倍）    stun：ひるませる 秒（ボスと 大型には 効かない）
//   combo：n 回目ごとに 大技（mult 強さ・arc はば・reach とどき・knock はじき・pierce 貫通を 足す・big 弾の 大きさ）
//   cleave：まとめて 当てた 数で 強く（per 1体ごと・max 上限）  exec：弱った 敵に 強く（hp のこり 何割 以下・mult）
//   tip：先の ほうで 当てると 強く（from とどきの 何割から・mult）  ramp：当てつづけると 速く（per 1回ごと・max 上限・keep 何秒 あくと もどる）
//   still：止まって 撃つと 強く（倍）  shake：当てた ときの 画面の ゆれ
import { burst } from './bits.js';
import { ring } from './fx3d.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const NONE = { mult: 1, arc: 0, reach: 1, knock: 1, pierce: 0, big: 1, fin: false };

// 攻撃の 速さの 倍（当てつづけると 速く）
export function feelRate(P, W) {
  const r = W.ramp; if (!r) return 1;
  if (ctx.t - (P.rmpT || 0) > r.keep) P.rmp = 0;
  return 1 + Math.min(r.max, (P.rmp || 0) * r.per);
}

// かまえの あいだの 足の 速さ（inReach：ねらう 敵が とどく 所に いる）
export function feelSlow(P, W, inReach) {
  const w = W.wind; return w && inReach && P.atkT * W.rate <= w.f ? w.slow : 1;
}

// この 1回の 攻撃（何回目かを 数える・ねらう 敵が しばらく いないと 数え直す）
export function feelSwing(P, W) {
  const c = W.combo, st = W.still && !P.moving ? W.still : 1;
  if (!c) return st === 1 ? NONE : Object.assign({}, NONE, { mult: st });
  if (ctx.t - (P.cmbT || 0) > 1.6) P.cmb = 0;
  P.cmb = (P.cmb || 0) + 1; P.cmbT = ctx.t;
  if (P.cmb < c.n) return st === 1 ? NONE : Object.assign({}, NONE, { mult: st });
  P.cmb = 0;
  return { mult: c.mult * st, arc: c.arc || 0, reach: c.reach || 1, knock: c.knock || 1, pierce: c.pierce || 0, big: c.big || 1, fin: true };
}

// まとめて 当てた 数で 強く（n：当たる 敵の 数）
export const cleaveMul = (W, n) => W.cleave ? 1 + Math.min(W.cleave.max, W.cleave.per * Math.max(0, n - 1)) : 1;

// 敵 1体ごとの 倍（先の ほう・弱った 敵）と ひるみ。L：敵までの 長さ・reach：とどく 長さ
export function feelFoe(W, e, L, reach) {
  let m = 1;
  if (W.tip && L + e.d.r >= reach * W.tip.from) { m *= W.tip.mult; burst(e.x, .7, e.z, 0xffffff, 3, 2.2, .08, .22); }
  if (W.exec && e.hp <= e.max * W.exec.hp) { m *= W.exec.mult; burst(e.x, .7, e.z, 0xff8a6a, 4, 2.6, .1, .26); }
  if (W.stun && !e.d.boss && !e.big) e.stg = Math.max(e.stg || 0, ctx.t + W.stun);
  return m;
}

// 振った あと（hits：当たった 数・F：feelSwing の 返り）
export function feelAfter(P, W, hits, F, x, z, reach) {
  if (W.ramp && hits) { P.rmp = Math.min(W.ramp.max / W.ramp.per, (P.rmp || 0) + 1); P.rmpT = ctx.t; }
  if (F.fin) { ring(x, z, .2, reach, .24, 0xfff3c8, .75); ctx.shake = Math.max(ctx.shake || 0, .06); }
  if (W.shake && hits) ctx.shake = Math.max(ctx.shake || 0, W.shake);
  if (W.quake) { ring(x, z, .3, reach, .34, 0xfff0d0, .9); ring(x, z, .15, reach * .6, .22, 0xffffff, .7); burst(x, .2, z, 0xd8c08a, 14, 5, .14, .5); ctx.shake = Math.max(ctx.shake || 0, hits ? W.shake || .1 : .07); sfx('slam'); }
}
