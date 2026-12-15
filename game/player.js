// 主人公の ペンギン：形・あるく（長押しの 向き）・体力・たおれる・必殺技が 使えるときの 光
import { T, bx } from '../engine/core.js';
import { TUNE } from './data/tune.js';
import { PENGUIN, WEAPON_MODEL } from './data/models.js';
import { free } from './field.js';
import { burst } from './bits.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,246,210,.95)'); r.addColorStop(.45, 'rgba(255,226,150,.45)'); r.addColorStop(1, 'rgba(255,210,120,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
}
// 足もとの 輪（敵が 多くても 自分を 見うしなわない）
function ringTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = 'rgba(255,250,235,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 27, 0, Math.PI * 2); g.stroke();
  return new T.CanvasTexture(c);
}

export function makePlayer() {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  for (const b of PENGUIN.body) bx(body, ...b, null, true);
  const arm = (x) => { const a = new T.Group(); a.position.set(x, .72, 0); bx(a, ...PENGUIN.fl, null, true); body.add(a); return a; };
  const fr = arm(.35), fl = arm(-.35), wg = new T.Group(); wg.position.set(0, -.36, .05); fr.add(wg);
  const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .6 }));
  glow.scale.set(2.4, 2.4, 1); glow.position.y = .6; glow.visible = false; g.add(glow);
  const ring = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: ringTex(), transparent: true, depthWrite: false, opacity: .55 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .15; ring.renderOrder = 5;   // 地面の でこぼこの 上 g.add(ring);
  ctx.scene.add(g);
  const P = { g, body, fr, fl, wg, glow, pos: g.position, face: 0, hp: TUNE.hp, max: TUNE.hp, iT: 0, hurtT: 9, down: false, downT: 0, why: '', vy: 0,
    weapon: '', atkT: 0, aim: 0, aimT: 9, swing: 0, spT: TUNE.spCd, ready: false, moving: false, dirI: -1, walkT: 0 };
  ctx.P = P; setWeapon('sword'); return P;
}

export function setWeapon(id) {
  const P = ctx.P; P.weapon = id;
  for (const c of [...P.wg.children]) P.wg.remove(c);
  for (const b of WEAPON_MODEL[id]) bx(P.wg, ...b, null, true);
  P.wg.rotation.x = id === 'sword' ? Math.PI : 0;
}

// もう一度（体力・向き・場所を もとに）
export function resetPlayer(x, z) {
  const P = ctx.P; Object.assign(P, { hp: TUNE.hp, max: TUNE.hp, iT: 0, hurtT: 9, down: false, downT: 0, why: '', vy: 0, atkT: 0, aimT: 9, swing: 0, spT: TUNE.spCd, ready: false });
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
  const P = ctx.P;
  if (P.down) {
    P.downT += dt;
    if (P.why === 'fall') { P.vy -= 22 * dt; P.pos.y += P.vy * dt; P.g.rotation.z += dt * 3; if (P.pos.y < -30) P.g.visible = false; }
    else P.g.rotation.z = Math.min(1.45, P.g.rotation.z + dt * 6);
    P.glow.visible = false; return;
  }
  P.iT = Math.max(0, P.iT - dt); P.hurtT += dt; P.aimT += dt;
  if (P.hurtT > 2.5) P.hp = Math.min(P.max, P.hp + TUNE.regen * dt);
  const v = ctx.hold.vec(); P.moving = !!v.m; P.dirI = v.i; P.dirA = v.a;
  let mx = 0, mz = 0;
  if (v.m) {
    [mx, mz] = ctx.cam.screenToWorldDir(v.x, v.y);
    const L = Math.hypot(mx, mz) || 1, sp = TUNE.speed * dt; mx /= L; mz /= L;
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
  if (P.weapon === 'sword') {
    if (P.swing > 0) P.fr.rotation.set(-1.45, 1.5 - (1 - P.swing) * 3, 0);
    else P.fr.rotation.set(-.4, 0, .15);
  } else P.fr.rotation.set(-.25 - P.swing * .9, 0, .1);
  P.g.visible = P.iT <= 0 || Math.floor(P.iT * 20) % 2 === 0;
  // 必殺技が 使える：淡く 光る
  P.spT = Math.max(0, P.spT - dt);
  const ready = P.spT <= 0;
  if (ready && !P.ready) sfx('ready');
  P.ready = ready; P.glow.visible = ready; if (ready) P.glow.material.opacity = .45 + .22 * Math.sin(ctx.t * 4);
}

export function hurt(d) {
  const P = ctx.P; if (P.down || P.iT > 0 || d <= 0) return;
  P.hp -= d; P.iT = TUNE.iframes; P.hurtT = 0; sfx('hurt');
  burst(P.pos.x, .6, P.pos.z, 0xd8644a, 6, 3, .12, .35);
  if (P.hp <= 0) { P.hp = 0; setDown('hp'); }
}
export function setDown(why) {
  const P = ctx.P; if (P.down) return;
  P.down = true; P.downT = 0; P.why = why; P.vy = 0; P.g.visible = true;
}
