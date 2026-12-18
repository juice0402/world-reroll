// 敵の 攻め方（指南書 38）：近づく → 予備動作（形と 時間で 何が 来るか わかる）→ 攻撃 → もどり → 次まで 待つ
// 当たるのは 攻撃の ときだけ（ふれた だけでは 当たらない）。予備動作の 長さは data/foes.js の atk.wind × TUNE.foeWind
// e.mode：walk → wind → hit → rec → walk。e.mt のこり 秒・e.mw その 動きの 長さ（見た目の すすみ k に つかう）
import { TUNE } from './data/tune.js';
import { harm } from './player.js';
import { bit, burst } from './bits.js';
import { ring as ring0, warnFx } from './fx3d.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const ring = (...a) => { ring0(...a); if (ctx.fxTap) ctx.fxTap('r', ...a); };   // ペア：衝撃の 輪は 相手の 画面にも
const LAST = {};
export function snd(n, gap = .07) { const t = ctx.t || 0; if (LAST[n] != null && t - LAST[n] < gap && t >= LAST[n]) return; LAST[n] = t; sfx(n); }   // 同じ 音を かさねない
export const close = (e, r = 11) => { const P = ctx.P; return Math.abs(P.pos.x - e.x) < r && Math.abs(P.pos.z - e.z) < r; };   // 音と 小さな 演出は 近くだけ
const LUNGE = { dive: 1, pounce: 1, leap: 1 };
const cur = (e, d) => (e.alt && d.atk.alt) || d.atk;

// 歩いている ときに 呼ぶ：とどく 所に いれば 予備動作を はじめる（true）
export function tryAttack(e, d, P, dist, ux, uz) {
  if (!d.atk || e.cd > 0 || P.down) return false;
  const A = cur(e, d); if (dist > A.reach + d.r + .25) return false;
  e.mode = 'wind'; e.mt = e.mw = Math.max(.05, A.wind * TUNE.foeWind); e.dx = ux; e.dz = uz; e.ry = Math.atan2(ux, uz); e.done = false;
  if (A.kind === 'slam') { e.ax = e.x + ux * .8; e.az = e.z + uz * .8; e.vx = e.vz = 0; warnFx(e.ax, e.az, A.area, e.mw); }   // 地面の 予告（その 場で 構える・当たりも この 中心）
  return true;
}

// wind・hit・rec の 1こま。向かう 速さを 返す（毎こま 同じ 入れ物）
const V = { x: 0, z: 0 };
export function stepAttack(e, d, dt, P) {
  const A = cur(e, d); V.x = V.z = 0; e.mt -= dt;
  if (e.mode === 'wind') {
    if (A.kind === 'dive') { V.x = -e.dx * 1.2; V.z = -e.dz * 1.2; }   // うしろへ ひく
    if (e.mt <= 0) { e.mode = 'hit'; e.mt = e.mw = A.hitT; strike(e, d, A, P); }
  } else if (e.mode === 'hit') {
    if (A.lunge) { V.x = e.dx * A.lunge; V.z = e.dz * A.lunge; }
    if (LUNGE[A.kind] && !e.done && !P.down && Math.hypot(P.pos.x - e.x, P.pos.z - e.z) < d.r + .4) { e.done = true; harm(P, d.dmg * (A.mult || 1) * (e.pow || 1) * TUNE.enemyDmg, d.name, '飛びかかり', e.x, e.z, d.r + .1); }
    if (e.mt <= 0) {
      e.mode = 'rec'; e.mt = e.mw = A.rec;
      if (A.area && A.kind !== 'slam') slamAt(e, d, e.x, e.z, A.area, d.dmg * (A.mult || 1));   // 大きな 着地は まわりへ 衝撃（たたきつけは 予告の 所だけ・2度 当てない）
      if ((A.kind === 'leap' || A.kind === 'pounce') && close(e, 8)) burst(e.x, .1, e.z, 0xe8e0d0, 4, 1.5, .1, .35);   // 着地の けむり
    }
  } else if (e.mode === 'rec' && e.mt <= 0) {
    e.mode = 'walk'; e.cd = d.atk.cd * (.8 + Math.random() * .4); if (d.atk.alt) e.alt = !e.alt;
  }
  return V;
}

// 攻撃の しゅんかん：はさむ・刺すは 前の 扇の 中だけ・たたきつけるは まわり
const moves={pinch:'はさみ',sting:'針',bite:'かみつき',slam:'たたきつけ'};
function strike(e, d, A, P) {
  const near = close(e), dmg = d.dmg * (A.mult || 1) * (e.pow || 1) * TUNE.enemyDmg;
  if (A.kind === 'pinch' || A.kind === 'sting' || A.kind === 'bite') {
    for (const T of ctx.marks || [P]) {   // 扇の 中に いる 人 みんな（ペアは 2人とも 見る）
      const dx = T.pos.x - e.x, dz = T.pos.z - e.z, dist = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - Math.atan2(e.dx, e.dz); while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
      if (!T.down && dist < A.reach + d.r + .3 && Math.abs(a) <= (A.arc || 90) / 2 * Math.PI / 180) harm(T, dmg, d.name, moves[A.kind], e.x, e.z, A.reach + d.r);
    }
    if (near) { snd('snap'); const r = d.r + A.reach * .6; burst(e.x + e.dx * r, .35, e.z + e.dz * r, A.kind === 'sting' ? 0xffe27a : 0xfff1d0, 4, 2, .08, .2); }
  } else if (A.kind === 'slam') {
    const x = e.ax ?? e.x + e.dx * .8, z = e.az ?? e.z + e.dz * .8;   // 予告を 出した 所
    for (const T of ctx.marks || [P]) if (!T.down && Math.hypot(T.pos.x - x, T.pos.z - z) < A.area + .3) harm(T, dmg, d.name, moves[A.kind], x, z, A.area);
    ring(x, z, .2, A.area, .35, 0xd8f0ff, .8);
    for (let k = 0; k < (ctx.lite ? 5 : 10); k++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 2; bit(x, .15, z, Math.sin(a) * v, 2 + Math.random() * 2, Math.cos(a) * v, Math.random() < .5 ? 0xe8f4fb : 0x9fd8f2, .14, .6, 12); }
    if (near) { snd('slam', .2); ctx.shake = Math.max(ctx.shake || 0, .16); }
  } else if (near) snd('whoosh');
}

// まわりへ 衝撃（ボスの 突進の おわり・大きな 着地）：輪と かけら・近ければ ゆれ
export function slamAt(e, d, x, z, r, base, move='衝撃波') {
  for (const T of ctx.marks || [ctx.P]) if (!T.down && Math.hypot(T.pos.x - x, T.pos.z - z) < r + .3) harm(T, base * (e.pow || 1) * TUNE.enemyDmg, d.name, move, x, z, r);
  ring(x, z, .3, r, .4, 0xfff0d0, .85); burst(x, .2, z, 0xe8dcc0, ctx.lite ? 5 : 10, 3, .16, .5);
  if (close(e)) { snd('slam', .2); ctx.shake = Math.max(ctx.shake || 0, .2); }
}

// イノシシの 踏み鳴らし（予備動作の あいだ）：前足の 所に 土けむりと 小さな 音
export function stomp(e, dt) {
  if ((e.sT = (e.sT || 0) - dt) > 0) return; e.sT = .25;
  if (!close(e, 9)) return;
  const f = e.d.r * .8; burst(e.x + Math.sin(e.ry) * f, .08, e.z + Math.cos(e.ry) * f, 0xb89a72, 3, 1.2, .1, .3); snd('stomp', .1);
}
