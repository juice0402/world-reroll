// 影と エフェクト（ちゃっちさを へらす 手ざわり）。どれも 板 1まいの むれ描き＝描く回数は 種類ごとに 1回
// ・足もとの まるい 影（主人公・敵・落とし物）＝地面に すわって 見える
// ・剣の 三日月の すじ・必殺技の 衝撃の 輪・たおした ときの 小さな 輪・めずらしい 素材の 光の 柱
// ・世界ごとの 空気の つぶ（草原 花粉・砂漠 砂・氷原 雪）・歩く 土けむり・くずれる／組み上がる ときの ほこり
import { T } from '../engine/core.js';
import { createSwarm } from '../engine/swarm.js';
import { DIMS } from './data/dims.js';
import { budget } from './festivalBudget.js';
import { CLARITY as C } from './data/tune.js';
import { foes } from './enemies.js';
import { drops } from './drops.js';
import { F, sideOf, sideDim, walkAt } from './field.js';
import { TUNE } from './data/tune.js';
import { bit } from './bits.js';
import { ctx } from './state.js';

const GROUND = .12;   // 地面の 上（でこぼこの 上）
export const tex = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); return t; };
const radial = (g, stops) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, s] of stops) r.addColorStop(o, s); g.fillStyle = r; g.fillRect(0, 0, 128, 128); };
const TEX = {
  shadow: () => tex(g => radial(g, [[0, 'rgba(0,0,0,1)'], [.5, 'rgba(0,0,0,.85)'], [1, 'rgba(0,0,0,0)']])),
  ring: () => tex(g => radial(g, [[0, 'rgba(255,255,255,0)'], [.62, 'rgba(255,255,255,0)'], [.8, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']])),
  slash: () => tex(g => {   // 三日月（右が 前）
    g.translate(64, 64);
    for (let k = 0; k < 24; k++) { const a = -1.3 + 2.6 * k / 23, w = Math.sin(Math.PI * k / 23); g.fillStyle = `rgba(255,255,255,${(.25 + .75 * w).toFixed(2)})`; g.beginPath(); g.arc(Math.cos(a) * 46, Math.sin(a) * 46, 2 + 9 * w, 0, Math.PI * 2); g.fill(); }
  }),
  beam: () => tex(g => { const l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.7, 'rgba(255,255,255,.7)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; const s = g.createLinearGradient(0, 0, 128, 0); g.fillRect(40, 0, 48, 128); g.globalCompositeOperation = 'destination-in'; s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(.5, 'rgba(0,0,0,1)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 128); }),
};

// 板の むれ描き（flat：地面に ねかせる）
const PLANE = new T.PlaneGeometry(1, 1), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), p = new T.Vector3(), s = new T.Vector3(), m = new T.Matrix4(), c = new T.Color();
export function decals(map, cap, add, flat, opacity = 1) {
  const mt = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity, blending: add ? T.AdditiveBlending : T.NormalBlending, color: add ? 0xffffff : 0x1c2430 });
  const im = new T.InstancedMesh(PLANE, mt, cap); im.frustumCulled = false; im.renderOrder = add ? 3 : 2; im.count = 0;
  if (add) im.setColorAt(0, c.set(0xffffff));
  ctx.scene.add(im);
  let k = 0;
  return {
    begin() { k = 0; },
    put(x, y, z, yaw, sx, sz, col, a) {   // col と a（0〜1）は 光る 板だけ
      if (k >= cap) return;
      e.set(flat ? -Math.PI / 2 : 0, yaw, 0); q.setFromEuler(e); p.set(x, y, z); s.set(sx, sz, 1); m.compose(p, q, s); im.setMatrixAt(k, m);
      if (add) { c.set(col).multiplyScalar(a); im.setColorAt(k, c); }
      k++;
    },
    end() { im.count = k; im.visible = k > 0; im.instanceMatrix.needsUpdate = true; if (add && im.instanceColor) im.instanceColor.needsUpdate = true; },
  };
}

let SH, RG, SL, BM, MO, PR;
const fx = [], motes = [], prints = [];
export function makeFx3d() {
  SH = decals(TEX.shadow(), 640, false, true, .58);
  RG = decals(TEX.ring(), 80, true, true);
  SL = decals(TEX.slash(), 24, true, true);
  BM = decals(TEX.beam(), 24, true, false);
  PR = decals(TEX.shadow(), 100, false, true, .26);   // 足あと（砂・雪）
  MO = createSwarm(ctx.scene, [[1, 1, 1, 0, 0, 0, 'a']], 120, { shadow: false, mat: { emissive: 0x444444 } });
  for (let i = 0; i < 110; i++) motes.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, t: Math.random() * 9, life: 0 });
}
export function clearFx3d() { fx.length = 0; prints.length = 0; }

// 1回の エフェクト（kind：ring 輪・slash 三日月）
export const ring = (x, z, r0, r1, life, col = 0xffffff, a = .9) => fx.push({ k: 'ring', x, z, r0, r1, life, col, a, t: 0 });
export const slashFx = (x, z, aim, reach, col = 0xfff4dc) => fx.push({ k: 'slash', x, z, aim, r0: reach * 1.6, r1: reach * 2.25, life: .2, col, a: 1, t: 0 });
// 盾の 押し出し：平たい 三日月が 前へ 進む（面の 衝撃波）
export const pushFx = (x, z, aim, reach, col = 0xffd87a) => fx.push({ k: 'push', x, z, aim, r0: .3, r1: reach * .95, life: .24, col, a: 1, t: 0 });
// 地面の 予告（敵の 大きな 攻撃の 前・その 場所に うすい 輪が じわっと 出る）
export const warnFx = (x, z, r, life) => fx.push({ k: 'warn', x, z, r0: r * .55, r1: r, life, col: 0xf19b79, a: .55, t: 0 });
// ほこり（くずれる・組み上がる 側に）
export function dust(i, n = 50) {
  const D = DIMS[sideDim(i)], col = D ? D.soil[0] : 0x9a8a70, P = ctx.P, x0 = i === 0 ? -F.W / 2 : 0;
  for (let k = 0; k < n; k++) {
    const x = x0 + Math.random() * F.W / 2, z = P.pos.z + (Math.random() - .5) * 26;
    bit(x, .2, z, (Math.random() - .5) * 2, 1.5 + Math.random() * 2.5, (Math.random() - .5) * 2, col, .18 + Math.random() * .16, .9 + Math.random() * .6, 3);
  }
}

let stepT = 0, foot = 0;
export function updFx3d(dt) {
  const P = ctx.P;
  // 足もとの 影
  SH.begin();
  // 少し 日かげの 向き（太陽の 反対）に ずらす
  if (!P.down || P.why !== 'fall') SH.put(P.pos.x + .1, GROUND, P.pos.z - .08, 0, 1.6, 1.4);
  for (const f of foes) if (!f.fall && f.drop < .2) { const r = f.d.r * 3.2; SH.put(f.x + .08, GROUND, f.z - .06, 0, r, r * .9); }
  for (const d of drops) if (!d.fall) SH.put(d.x, GROUND, d.z, 0, d.rare ? .7 : .45, d.rare ? .7 : .45);
  SH.end();
  // 輪・三日月
  RG.begin(); SL.begin();
  budget.waves=budget.warnings=0;
  // 予兆の枠を最優先で確保。味方の光がその範囲を覆わないようにする。
  const warnings=[];
  for (const f of fx) if (f.k==='warn' && f.t+dt<f.life) {
    const t=f.t+dt,k=t/f.life,r=f.r1-(f.r1-f.r0)*(1-k)**2;
    RG.put(f.x,GROUND+.015,f.z,0,r*2,r*2,f.col,f.a*Math.min(1,k*4)*(.75+.25*Math.sin(t*30)));
    warnings.push(f);budget.warnings++;
  }
  const waves=[];
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; const k = f.t / f.life;
    if (k >= 1) { fx[i] = fx[fx.length - 1]; fx.pop(); continue; }
    const r = f.r0 + (f.r1 - f.r0) * (1 - (1 - k) * (1 - k)), a = f.a * (1 - k);
    if (f.k==='warn') continue;
    if (f.k==='ring') {
      if (waves.length>=C.waves[+budget.busy] || waves.some(o=>(o.x-f.x)**2+(o.z-f.z)**2<C.spark**2)) continue;
      if (warnings.some(o=>(o.x-f.x)**2+(o.z-f.z)**2<(o.r1+r)**2)) continue;
      waves.push(f);budget.waves++;
      RG.put(f.x,GROUND+.02,f.z,0,r*2,r*2,f.col,a);
    }
    else if (f.k === 'push') SL.put(f.x + Math.sin(f.aim) * r, .45, f.z + Math.cos(f.aim) * r, f.aim - Math.PI / 2, 1.1, 1.5, f.col, a);
    else SL.put(f.x, .5, f.z, f.aim - Math.PI / 2, r, r, f.col, a);
  }
  RG.end(); SL.end();
  // めずらしい 素材の 光の 柱
  BM.begin();
  for (const d of drops) if (d.rare && !d.fall && !d.mag) BM.put(d.x, 1.6, d.z, 0, .9, 3.4, d.it.c, .55 + .2 * Math.sin(ctx.t * 5));
  BM.end();
  // 歩く 土けむり
  if (P.moving && !P.down && (stepT -= dt) <= 0) {
    stepT = .16; const D = DIMS[sideDim(sideOf(P.pos.x, P.pos.z))];
    if (D) bit(P.pos.x + (Math.random() - .5) * .3, .15, P.pos.z + (Math.random() - .5) * .3, (Math.random() - .5) * .6, .8 + Math.random() * .6, (Math.random() - .5) * .6, D.puff || D.soil[0], .16, .45, 2);
    if (D && D.prints) { foot = 1 - foot; const o = (foot ? .1 : -.1); prints.push({ x: P.pos.x + Math.cos(P.face) * o, z: P.pos.z - Math.sin(P.face) * o, yaw: P.face, t: 0 }); if (prints.length > 90) prints.shift(); }
  }
  // 足あと（5秒で うすれる・くずれた 所は 消える）
  PR.begin();
  for (let i = prints.length - 1; i >= 0; i--) {
    const f = prints[i]; f.t += dt;
    if (f.t > 5 || !walkAt(f.x, f.z)) { prints.splice(i, 1); continue; }
    const k = f.t > 3.5 ? 1 - (f.t - 3.5) / 1.5 : 1; PR.put(f.x, GROUND - .005, f.z, f.yaw, .13 * k, .21 * k);
  }
  PR.end();
  updWater(dt); updCrumble();
  updMotes(dt);
}

// 滝の しぶき・池の きらめき（あそべる 側だけ）
let wAcc = 0;
function updWater(dt) {
  wAcc += dt * 60;
  for (const sd of F.sides) {
    if (!sd || (sd.state !== 'ok' && sd.state !== 'warn') || !sd.feats) continue;
    const { falls, ponds, water } = sd.feats;
    for (let k = 0; k < 2 && falls.length; k++) {   // しぶき：ふちから 下へ
      const [x, z, w] = falls[Math.random() * falls.length | 0];
      bit(x + (Math.random() - .5) * w, -.15, z + .25, (Math.random() - .5) * .3, -1.5 - Math.random() * 2.5, .25 + Math.random() * .4, Math.random() < .5 ? 0xffffff : water.fall, .08 + Math.random() * .1, 1 + Math.random() * .6, 7);
    }
    if (falls.length && Math.random() < .25) { const [x, z] = falls[Math.random() * falls.length | 0]; bit(x, -.1, z + .1, (Math.random() - .5) * .6, .4, .3, 0xf4fbff, .22, .7, -.6); }   // もや
    if (ponds.length && Math.random() < .35) { const [x, z] = ponds[Math.random() * ponds.length | 0]; bit(x + (Math.random() - .5), .02, z + (Math.random() - .5), 0, 0, 0, 0xffffff, .09, .35, 0); }   // きらめき
  }
  wAcc = 0;
}
// くずれる 側の ほこりと かけら
function updCrumble() {
  for (const sd of F.sides) {
    if (!sd || sd.state !== 'fall' || sd.t > TUNE.fallSec * .7 + .3) continue;
    const D = DIMS[sd.dim], P = ctx.P, x0 = sd.i === 0 ? -F.W / 2 : 0;
    for (let k = 0; k < 4; k++) {
      const x = x0 + Math.random() * F.W / 2, z = P.pos.z + (Math.random() - .5) * 28;
      if (Math.random() < .5) bit(x, .1, z, (Math.random() - .5) * 1.5, 1 + Math.random() * 2, (Math.random() - .5) * 1.5, D.soil[0], .2 + Math.random() * .15, .8, 2.5);
      else bit(x, .2, z, (Math.random() - .5) * 2.5, Math.random() * 2.5, (Math.random() - .5) * 2.5, D.top[0], .14 + Math.random() * .12, 1.2, 14);
    }
  }
}

// 空気の つぶ：見ている あたりに ふわふわ。種類は その 場所の 世界で きまる
const MOTE = { grass: [0xf3e7a6, .06, .35, .25], desert: [0xe2c99a, .07, 2.2, .05], snow: [0xffffff, .09, .2, -.7] };   // 色・大きさ・横の 速さ・上下の 速さ
function updMotes(dt) {
  const P = ctx.P, pal = {}; MO.begin();
  for (const o of motes) {
    if (ctx.lite) break;   // エフェクト軽減（設定）
    o.t += dt;
    if (o.t >= o.life) {   // 生まれかわる
      o.x = P.pos.x + (Math.random() - .5) * 18; o.z = P.pos.z - 4 + (Math.random() - .5) * 26; o.y = .4 + Math.random() * 3;
      const d = walkAt(o.x, o.z) ? sideDim(sideOf(o.x, o.z)) : null; o.kind = d && MOTE[d] ? d : null;
      o.t = 0; o.life = 3 + Math.random() * 4; o.ph = Math.random() * 6;
    }
    if (!o.kind) continue;
    const [col, sz, vx, vy] = MOTE[o.kind], k = o.t / o.life, fade = Math.min(1, k * 4, (1 - k) * 4);
    o.x += (vx + Math.sin(o.t * 1.7 + o.ph) * .25) * dt; o.y += (vy + Math.cos(o.t * 1.3 + o.ph) * .12) * dt; o.z += Math.sin(o.t + o.ph) * .15 * dt;
    if (o.y < .1) o.t = o.life;
    pal.a = col; const z = sz * fade; MO.put(o.x, o.y, o.z, o.t, z, z, z, pal);
  }
  MO.end();
}
