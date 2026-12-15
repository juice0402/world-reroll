// 主人公の ペンギン：あるく（スティックか 長押しの 向き）・体力と バリア・たおれる・必殺技が 使えるときの 光
// ステータスは ctx.B.S（game/build.js）。見た目は game/penguin.js
import { T } from '../engine/core.js';
import { TUNE } from './data/tune.js';
import { free } from './field.js';
import { burst } from './bits.js';
import { sfx } from './sound.js';
import { buildPenguin, dress } from './penguin.js';
import { emit } from './proc.js';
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
const sprite = (tex, s, y, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op })); m.scale.set(s, s, 1); m.position.y = y; m.visible = false; return m; };

export function makePlayer() {
  const pg = buildPenguin(true), g = pg.g;
  const glow = sprite(radTex([[0, 'rgba(255,246,210,.95)'], [.45, 'rgba(255,226,150,.45)'], [1, 'rgba(255,210,120,0)']]), 2.4, .6, .6); g.add(glow);
  const bub = sprite(radTex([[0, 'rgba(160,210,255,0)'], [.62, 'rgba(160,210,255,.06)'], [.86, 'rgba(190,228,255,.5)'], [1, 'rgba(190,228,255,0)']]), 1.9, .6, .7); g.add(bub);
  const ring = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: ringTex(), transparent: true, depthWrite: false, opacity: .55 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .15; ring.renderOrder = 5; g.add(ring);   // 地面の でこぼこの 上
  ctx.scene.add(g);
  const P = Object.assign(pg, { glow, bub, pos: g.position, face: 0, hp: 100, max: 100, bar: 0, iT: 0, hurtT: 9, down: false, downT: 0, why: '', vy: 0,
    atkT: 0, aim: 0, aimT: 9, swing: 0, spT: 0, spCut: 0, galeT: 0, ready: false, moving: false, dirI: -1, walkT: 0 });
  ctx.P = P; return P;
}

// ビルドを 体に うつす（見た目・体力の 上限）。戦いの とちゅうでも よい（体力の わりあいを 保つ）
export function applyLook() {
  const P = ctx.P, B = ctx.B, k = P.max ? P.hp / P.max : 1;
  dress(P, B.gear);
  P.max = B.S.hp; P.hp = Math.max(1, P.max * k); P.bar = Math.min(P.bar, P.max);
}

// もう一度（体力・向き・場所を もとに）
export function resetPlayer(x, z) {
  const P = ctx.P, B = ctx.B;
  Object.assign(P, { hp: B.S.hp, max: B.S.hp, bar: 0, iT: 0, hurtT: 9, down: false, downT: 0, why: '', vy: 0, atkT: 0, aimT: 9, swing: 0,
    spT: B.spCd, spCut: B.spCd * TUNE.spCutMax, galeT: 0, ready: false });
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
    if (P.why === 'fall') { P.vy -= 22 * dt; P.pos.y += P.vy * dt; P.g.rotation.z += dt * 3; if (P.pos.y < -30) P.g.visible = false; }
    else P.g.rotation.z = Math.min(1.45, P.g.rotation.z + dt * 6);
    P.glow.visible = P.bub.visible = false; return;
  }
  P.iT = Math.max(0, P.iT - dt); P.hurtT += dt; P.aimT += dt;
  if (P.hurtT > 2.5) P.hp = Math.min(P.max, P.hp + TUNE.regen * S.heal / 10 * dt);
  const v = ctx.hold.vec(); P.moving = !!v.m; P.dirI = v.i; P.dirA = v.a;
  let mx = 0, mz = 0;
  if (v.m) {
    [mx, mz] = ctx.cam.screenToWorldDir(v.x, v.y);
    const L = Math.hypot(mx, mz) || 1, sp = TUNE.speed * S.mspd / 100 * (P.galeT > 0 ? 1.7 : 1) * dt; mx /= L; mz /= L;
    walk(P, mx, mz, sp);
    P.walkT += dt;
  }
  const want = P.aimT < .35 ? P.aim : v.m ? Math.atan2(mx, mz) : P.face;
  P.face = turn(P.face, want, Math.min(1, dt * 16)); P.g.rotation.y = P.face;
  // よちよち・攻撃の ひれ
  const w = v.m ? Math.sin(P.walkT * 15) : 0;
  P.body.rotation.z = w * .1; P.body.position.y = Math.abs(w) * .06;
  P.fl.rotation.set(0, 0, -.25 - (v.m ? Math.abs(w) * .3 : 0));
  P.swing = Math.max(0, P.swing - dt * 5);
  const W = ctx.B.W;
  P.wg.position.z = W.bash ? .05 + P.swing * .35 : .05;
  if (W.bash) P.fr.rotation.set(-1.2 - P.swing * .5, .5 - P.swing * .5, 0);
  else if (W.kind === 'arc') { if (P.swing > 0) P.fr.rotation.set(-1.45, 1.5 - (1 - P.swing) * 3, 0); else P.fr.rotation.set(-.4, 0, .15); }
  else P.fr.rotation.set(-.25 - P.swing * .9, 0, .1);
  P.g.visible = P.iT <= 0 || P.galeT > 0 || Math.floor(P.iT * 20) % 2 === 0;
  // バリア（うすい 泡）
  P.bub.visible = P.bar > .5; if (P.bub.visible) P.bub.material.opacity = .35 + .35 * Math.min(1, P.bar / (P.max * .4)) + .08 * Math.sin(ctx.t * 5);
  // 必殺技が 使える：淡く 光る
  P.spT = Math.max(0, P.spT - dt);
  const ready = P.spT <= 0;
  if (ready && !P.ready) sfx('ready');
  P.ready = ready; P.glow.visible = ready; if (ready) P.glow.material.opacity = .45 + .22 * Math.sin(ctx.t * 4);
}

// 受ける：ガード → 防御 → バリア → 体力
export function hurt(d) {
  const P = ctx.P; if (P.down || P.iT > 0 || d <= 0) return;
  const S = ctx.B.S; d = d * (1 - S.guard / 100) * 100 / (100 + S.def * 2);
  P.iT = TUNE.iframes; P.hurtT = 0; sfx('hurt');
  if (P.bar > 0) {
    const a = Math.min(P.bar, d); P.bar -= a; d -= a;
    burst(P.pos.x, .8, P.pos.z, 0xbfe4ff, 5, 3, .1, .3);
    if (P.bar <= .5) { P.bar = 0; emit('barrierBreak', { amt: a }, 0); }
  }
  if (d > 0) { P.hp -= d; burst(P.pos.x, .6, P.pos.z, 0xd8644a, 6, 3, .12, .35); }
  emit('hurt', { amt: d }, 0);
  if (P.hp <= 0) { P.hp = 0; setDown('hp'); }
}
export function setDown(why) {
  const P = ctx.P; if (P.down) return;
  P.down = true; P.downT = 0; P.why = why; P.vy = 0; P.g.visible = true; P.bar = 0;
}
