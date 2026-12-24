import { BATTLE } from './data/battle/tune.js';
import { returning } from './returning.js';
import { finishPose } from './skillStage.js';
import { battleGesture } from './gesture.js';
// 主人公の ペンギン：あるく（スティックか 長押しの 向き）・体力と バリア・たおれる・必殺技が 使えるときの 光
// ステータスは ctx.B.S（game/build.js）。見た目は game/penguin.js
import { T } from '../engine/core.js';
import { TUNE, FEST, RESCUE } from './data/tune.js';
import { free, sideDim, sideOf } from './field.js';
import { bit, burst } from './bits.js';
import { sfx } from './sound.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';
import { makeBarrier } from './fx16.js';
import { emit } from './proc.js';
import { zoneBuff } from './adventure.js';
import { ctx } from './state.js';

function radTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [o, col] of stops) r.addColorStop(o, col);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
}
// 足もとの 輪（敵が 多くても 自分を 見うしなわない）
function ringTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = 'rgba(255,250,235,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 27, 0, Math.PI * 2); g.stroke();
  return new T.CanvasTexture(c);
}
// 足元の既存の板1枚を使い、残量の段階が変わった時だけ64pxの絵を更新。
function updateCharge(P,ready){
  const ring=P.chargeRing, mat=ring.material, steps=BATTLE.chargeSteps;
  const s=returning()?0:ready?steps:Math.max(0,Math.min(steps-1,Math.floor(steps*(1-P.spT/ctx.B.spCd))));
  if(ring.step!==s){
    ring.step=s;
    const g=mat.map.image.getContext('2d');
    g.clearRect(0,0,64,64);
    g.strokeStyle='#fffbe1'; g.lineWidth=2;
    g.beginPath(); g.arc(32,32,27,0,Math.PI*2); g.stroke();
    if(s>0){
      g.lineWidth=ready?7:5; g.strokeStyle=ready?'#ffbf26':'#ffe28e';
      g.beginPath(); g.arc(32,32,27,-Math.PI/2,2*Math.PI*s/steps-Math.PI/2); g.stroke();
    }
    mat.map.needsUpdate=true;
  }
  const pulse=ready&&!ctx.lite?Math.sin(ctx.t*5):0;
  mat.opacity=ready ? .88+.12*pulse:.72;
  ring.scale.setScalar(ready?1.26+.07*pulse:1);
}
const sprite = (tex, s, y, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op })); m.scale.set(s, s, 1); m.position.y = y; m.visible = false; return m; };

export function makePlayer() {
  const pg = buildPenguin(true), g = pg.g;
  const glow = sprite(radTex([[0, 'rgba(255,246,210,.95)'], [.45, 'rgba(255,226,150,.45)'], [1, 'rgba(255,210,120,0)']]), 2.4, .6, .6); g.add(glow);
  const bub = makeBarrier(g);   // 水色の 六角の ドームと ひし形の 輪（game/fx16.js）
  const ring = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: ringTex(), transparent: true, depthWrite: false, opacity: .55 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .15; ring.renderOrder = 5; g.add(ring);   // 地面の でこぼこの 上
  ctx.scene.add(g);
  const P = Object.assign(pg, { chargeRing:ring, glow, bub, pos: g.position, face: 0, hp: 100, max: 100, bar: 0, iT: 0, hurtT: 9, down: false, downT: 0, why: '', vy: 0,
    atkT: 0, aim: 0, aimT: 9, swing: 0, spT: 0, spCut: 0, galeT: 0, ready: false, moving: false, dirI: -1, walkT: 0, ch: 0, turnV: 0, guardT: 0, spW: 0, spR: 9, side: 0, mom: 0, ramT: 0 });
  ctx.P = P; return P;
}

// ビルドを 体に うつす（見た目・体力の 上限）。戦いの とちゅうでも よい（体力の わりあいを 保つ）
export function applyLook() {
  const P = ctx.P, B = ctx.B, k = P.max ? P.hp / P.max : 1;
  dress(P, B.gear);
  P.max = B.S.hp; P.hp = Math.max(1, P.max * k); P.bar = Math.min(P.bar, P.max * BATTLE.shield);
}

// もう一度（体力・向き・場所を もとに）
export function resetPlayer(x, z) {
  const P = ctx.P, B = ctx.B;
  Object.assign(P, { hp: B.S.hp, max: B.S.hp, bar: 0, iT: 0, hurtT: 9, down: false, downT: 0, why: '', vy: 0, atkT: 0, aimT: 9, swing: 0,
    spT: B.spCd, spCut: B.spCd * TUNE.spCutMax, galeT: 0, slowK: 1, cmb: 0, rmp: 0, ready: false, ch: 0, turnV: 0, guardT: 0, spW: 0, spR: 9, side: 0, mom: 0, ramT: 0, sx: null, sz: null });
  P.cheerUntil=P.lootUntil=0;
  P.pos.set(x, 0, z); P.g.rotation.set(0, 0, 0); P.face = 0; P.g.visible = true;
}

// あるく：x と z を べつに 動かして 壁に そって すべる。正面から ぶつかって 進めないときは、少し 向きを ずらして すり抜ける
const R = .28, SLIP = [.45, -.45, .9, -.9, 1.3, -1.3];
function walk(P, mx, mz, sp) {
  const x0 = P.pos.x, z0 = P.pos.z;
  if (free(x0 + mx * sp, z0, R)) P.pos.x += mx * sp;
  if (free(P.pos.x, z0 + mz * sp, R)) P.pos.z += mz * sp;
  if (Math.hypot(P.pos.x - x0, P.pos.z - z0) > sp * .5) return;
  for (const a of SLIP) {
    const c = Math.cos(a), s = Math.sin(a), nx = mx * c - mz * s, nz = mx * s + mz * c;
    if (free(x0 + nx * sp, z0 + nz * sp, R)) { P.pos.x = x0 + nx * sp; P.pos.z = z0 + nz * sp; return; }
  }
}

const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

export function updPlayer(dt) {
  const P = ctx.P, S = ctx.B.S;
  if (P.down) {
    P.downT += dt;
    if (P.why === 'fall') { P.vy -= 22 * dt; P.pos.y += P.vy * dt; P.g.rotation.z += dt * 3; if (P.pos.y < -30) P.g.visible = false; posePenguin(P, { t: ctx.t, dt }); }
    else posePenguin(P, { t: ctx.t, dt, down: P.downT * 4 });
    P.glow.visible = false; P.bub.set(0); return;
  }
  P.iT = Math.max(0, P.iT - dt); P.hurtT += dt; P.aimT += dt;
  if (P.hurtT > BATTLE.rest) P.hp = Math.min(P.max, P.hp + TUNE.regen * BATTLE.regen * dt);
  const zb = zoneBuff(); if (zb && zb.regen) P.hp = Math.min(P.max, P.hp + zb.regen * BATTLE.heal * dt);   // 癒やしの聖域
  const v = ctx.hold.vec(); P.moving = !!v.m; P.dirI = v.i; P.dirA = v.a;
  let mx = 0, mz = 0;
  const spd = S.mspd / 100 * (P.galeT > 0 ? 1.7 : 1) * (P.slowK || 1);   // 速さの 倍（歩はばと 足の 速さ・game/poses.js）
  if (v.m) {
    [mx, mz] = ctx.cam.screenToWorldDir(v.x, v.y);
    const L = Math.hypot(mx, mz) || 1, sp = TUNE.speed * spd * dt; mx /= L; mz /= L;
    walk(P, mx, mz, sp);
    P.walkT += dt;
  }
  const want = P.aimT < .35 ? P.aim : v.m ? Math.atan2(mx, mz) : P.face, f0 = P.face;
  P.face = turn(P.face, want, Math.min(1, dt * 16)); P.g.rotation.y = P.face;
  P.turnV = dt > 0 ? turn(0, P.face - f0, 1) / dt : 0;   // 向きの 変わる 速さ（マフラーと 体の 慣性だけ・向きは おくらせない）
  if ((P.swHold = Math.max(0, (P.swHold || 0) - dt)) <= 0) P.swing = Math.max(0, P.swing - dt * (ctx.B.W.quake ? 3 : 5));   // ハンマーは 余韻が 長い・当てた しゅんかんは ふりぬきを 少し 止める（hitFeel.js）
  P.guardT = Math.max(0, P.guardT - dt); P.spR += dt;
  P.g.visible = P.iT <= 0 || P.galeT > 0 || Math.floor(P.iT * 20) % 2 === 0;
  // バリア（うすい 泡）
  P.bub.set(P.bar > .5 ? Math.min(1, P.bar / (P.max * BATTLE.shield)) : 0, ctx.t);
  // 必殺技が 使える：淡く 光る
  if (!ctx.R?.lesson?.waves) P.spT = Math.max(0, P.spT - dt);
  const ready = !returning() && P.spT <= 0 && !P.spW;
  updateCharge(P,ready);
  if (ready && !P.ready) sfx('ready');
  P.ready = ready; P.glow.visible = ready; if (ready) P.glow.material.opacity = ctx.lite ? .3 : .3 + .15 * Math.sin(ctx.t * 4);
  const spW = P.spW > 0 ? 1 - P.spW / Math.max(.01, TUNE.spWind) : 0;
  if (P.rise>0) P.rise = v.m || P.swing>0 ? 0 : Math.max(0,P.rise-dt);
  posePenguin(P, P.rise>0 ? {t:ctx.t,dt,pose:'getup',k:1-P.rise/RESCUE.rise} : { t: ctx.t, dt, mv: v.m, spd, turn: P.turnV, sw: P.swing, ch: P.ch, ready: ready && !(P.spW > 0), spW, spR: P.spR / .6,
    hurt: Math.max(0, 1 - P.hurtT / .35), guard: P.guardT / .3, side: P.side, mom: P.mom });   // ポーズ（game/poses.js）
  // 表情だけ。被弾、必殺技、ガード、瀕死、勝利の目を優先。
  if(P.hurtT>=.35&&!P.spW&&!P.guardT&&P.hp>P.max*.25&&P.eyes.open.visible){
    const dim=sideDim(sideOf(P.pos.x,P.pos.z));
    const joy=ctx.fest?.noticeT>1 || (dim==='snow'&&ctx.t%4.6<.38);
    const hot=(dim==='volcano'||dim==='desert')&&ctx.t%5.1<.28;
    if(joy||hot){P.eyes.open.visible=false;P.eyes[joy?'shut':'squint'].visible=true;}
  }
  battleGesture(P,ctx.t,ctx.lite);
  finishPose(P,spW);
}

// 敵の 攻撃を 当てる：ねらった 相手 T が 自分なら hurt・ペアの 相手なら 知らせる（x・z・r＝当たる 中心と とどく 距離：相手は 自分の いまの 位置で もう一度 見る＝よけた 人に 甘く）
export const harm = (T, d, enemy, move, x, z, r) => T === ctx.P ? hurt(d, enemy, move) : ctx.harm && ctx.harm(d, enemy, move, x, z, r);
// 受ける：ガード → 防御 → バリア → 体力
export function hurt(d, enemy='敵', move='攻撃') {
  const P = ctx.P; if (P.down || P.iT > 0 || d <= 0 || returning()) return;
  const S = ctx.B.S, zb = zoneBuff(); d = d * (1 - S.guard / 100) * 100 / (100 + S.def * 2) * (zb && zb.guard ? 1 - zb.guard / 100 : 1);
  P.iT = TUNE.iframes; P.hurtT = 0; sfx('hurt');
  if (ctx.B.W.bash) {   // 盾：前に かまえて ふんばる・盾に 小さな 衝撃の 光（game/poses.js の guard）
    P.guardT = .3; const x = P.pos.x + Math.sin(P.face) * .5, z = P.pos.z + Math.cos(P.face) * .5;
    burst(x, .75, z, 0xfff1c8, 6, 2.2, .09, .22); bit(x, .75, z, 0, 0, 0, 0xffe7a8, .34, .12, 0);
  }
  if (S.guard > 0) emit('blocked', { amt: d * S.guard / (100 - Math.min(99, S.guard)), kind: 'guard' }, 0);
  if (P.bar > 0) {
    const a = Math.min(P.bar, d); P.bar -= a; d -= a; if (a > 0) emit('blocked', { amt: a, kind: 'barrier' }, 0);
    burst(P.pos.x, .8, P.pos.z, 0xbfe4ff, 5, 3, .1, .3);
    if (P.bar <= .5) { P.bar = 0; emit('barrierBreak', { amt: a }, 0); }
  }
  if (d > 0) {
    const loss=ctx.REP.loss ??= {sources:new Map(), total:0};
    const key=enemy+'・'+move, actual=Math.min(P.hp,d);
    loss.last=key;
    loss.total+=actual;
    loss.sources.set(key,(loss.sources.get(key)||0)+actual);
    P.hp -= d; burst(P.pos.x, .6, P.pos.z, 0xd8644a, 6, 3, .12, .35); }
  if (d > 0) emit('hurt', { amt: d }, 0);   // HP に とどいた ときだけ（指南書 42 の DamageTaken）
  if (P.hp<=0 && ctx.fest?.active.phoenix) {
    delete ctx.fest.active.phoenix;
    P.hp=P.max*FEST.revive; P.iT=FEST.ward;
    burst(P.pos.x,.7,P.pos.z,0xffc35d,20,5,.15,.65); sfx('rare');
  }
  if (P.hp <= 0) { P.hp = 0; setDown('hp'); }
}
export function setDown(why) {
  const P = ctx.P; if (P.down) return;
  // 倒れた後の余韻中にも弾が届くため、残りHPはここで確定する。
  const boss=ctx.bigs?.find(e=>e.big?.boss && e.hp>0);
  ctx.REP.end={why,boss:boss && {name:boss.d.name,left:Math.ceil(100*boss.hp/boss.max)}};
  P.moving=false; P.rise=P.air=P.helpDir=0; P.down = true; P.downT = 0; P.why = why; P.vy = 0; P.g.visible = true; P.bar = 0; P.wait = !!ctx.canWait?.(); P.reviveT = 0;   // wait：ペアで 相手を 待つ（game/revive.js）
}
