import { returning } from './returning.js';
// 冒険の 節目（仕様書 2・3.6・3.7・Phase 3）：10ロールごとの ボス・ボスの あとの 帰還ポータル・左右が 同じ 世界の 共鳴の 中ボス
// ロールの 流れは game/roll.js。ボスと 中ボスの 形と 動きは data/foes.js・何を 落とすかは data/bosses.js
import { T } from '../engine/core.js';
import { beginEncounter, victory, clearRare, updRare } from './rare.js';
import { BOSSES, RESO, BOSS_MATS } from './data/bosses.js';
import { DIMS, SPECIAL_MATS } from './data/dims.js';
import { F, randomSpot, sideDim, sideState, walkAt } from './field.js';
import { treasurePicker } from './outerTreasure.js';
import { spawnFoe, wave, foes } from './enemies.js';
import { BOSS_TRIAL } from './data/tune.js';
import { prepareBoss, stepBoss } from './foeBoss.js';
import { sideOf } from './field.js';
import { spawnItem, spawnDrop } from './drops.js';
import { ring } from './fx3d.js';
import { bit, burst } from './bits.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

let portal = null;
export function clearAdventure() { clearRare(); removePortal(); ctx.bigs = []; ctx.bonus = 0; starQ.length = 0; starT = 3; }

// 大きな 敵を 出す（ボス・中ボス）：その 側の あいた 所（主人公から はなれた 所）に・少しの なかまと いっしょに
function spawnBig(id, dim, side, info) {
  const P = ctx.P, c = randomSpot(side, ctx.rnd, (x, z) => Math.hypot(x - P.pos.x, z - P.pos.z) > 6) || [side ? F.W / 4 : -F.W / 4, 0];
  const e = spawnFoe(id, dim, c[0], c[1], null, .3, true); if (!e) return null;   // 大きな 敵は 数の 上限でも 出す
  e.big = info; ctx.bigs.push(e); beginEncounter(e);
  return e;
}
// ボス（10ロールめ）
export function spawnBoss(id, side) {
  const B = BOSSES[id], e = spawnBig(id, B.dim, side, { mat: B.mat, n: B.n, exp: B.exp, boss: 1 });
  if (e) prepareBoss(e);
  wave(side, BOSS_TRIAL.escort); return e;
}
// 共鳴：左右が 同じ 世界に そろった とき（そろって いない → そろった に かわった ときだけ・同じ 組みで くりかえし 出さない）
export function checkReso(side) {
  const R = ctx.R, a = sideDim(0), same = a && a === sideDim(1) && RESO[a];
  if (!same) { R.resoOn = false; return; }
  if (R.resoOn) return; R.resoOn = true;
  const Q = RESO[a]; spawnBig(Q.foe, a, side, { mat: Q.mat, n: Q.n, exp: Q.exp, reso: 1 });
}
// たおした：固有の 素材は かならず・ふつうの 素材も たくさん・スキルポイントの 加点
export function onBigKill(e) {
  const b = e.big; if (!b) return;
  for (let k = 0; k < b.n; k++) spawnItem(e.x + (Math.random() - .5), e.z + (Math.random() - .5), { id: b.mat, c: BOSS_MATS[b.mat] }, true, BOSSES[e.k]?.fixedDrop ? 1 : e.level.unique);
  for (let k = 0; k < 6; k++) spawnDrop(e.x, e.z, e.dim, 'drop', e.level);
  ctx.bonus = (ctx.bonus || 0) + b.exp * e.level.xp;
  ring(e.x, e.z, .4, 4, .6, 0xfff0c8, 1); ring(e.x, e.z, .2, 2.5, .4, 0xffffff, .8); burst(e.x, .8, e.z, 0xffe2a0, 24, 6, .2, .8);
  ctx.shake = Math.max(ctx.shake || 0, .3); victory(e);
  ctx.bigs = ctx.bigs.filter(o => o !== e);
  if (b.boss && ctx.R) { ctx.R.bossDown = true; ctx.onBossDown && ctx.onBossDown(ctx.R.roll); }   // 解放は たおした その こまで（相打ちでも）
}
// 黄金郷の 宝箱（動かない・たおすと たくさん 落とす）
export function spawnChests(side, n) {
  if (ctx.puppet) return;
  const place=treasurePicker(foes,side);
  for (let k=0;k<n;k++) {
    const c=place('chest',ctx.rnd());
    if (c) spawnFoe('chest',c.dim,c.x,c.z,null,k*.12);
  }
}
// 星降る世界：ときどき 空から 星の かけらが 落ちてくる（光の すじ → 地面に 落とし物）
let starT = 3; const starQ = [];   // 落ちる 星（戦いの 時間で すすむ・止めて いる 間と 次の 冒険には とどかない）
function updStars(dt) {
  for (let i = starQ.length - 1; i >= 0; i--) { const q = starQ[i]; if ((q.t -= dt) > 0) continue; starQ.splice(i, 1); spawnItem(q.x, q.z, SPECIAL_MATS.starShard, true); ring(q.x, q.z, .2, 1.2, .4, 0xfff3a0, .9); }
  if ((starT -= dt) > 0) return; starT = 5 + Math.random() * 4;
  for (const i of [0, 1]) {
    const D = DIMS[sideDim(i)]; if (!D || !D.stars || sideState(i) !== 'ok') continue;
    const c = randomSpot(i, ctx.rnd, () => true); if (!c) continue;
    for (let k = 0; k < 10; k++) bit(c[0] + 1.6 - k * .16, 5 - k * .5, c[1] - 1 + k * .1, -2, -9, 1, 0xfff3a0, .14 - k * .008, .35, 0);
    starQ.push({ x: c[0], z: c[1], t: .35 });
  }
}
// いる 側の 世界の とくべつな 力（覚醒領域・癒やしの聖域）
export const zoneBuff = () => { const P = ctx.P, D = DIMS[sideDim(sideOf(P.pos.x, P.pos.z))]; return D && D.buff; };
export const bossAlive = () => ctx.bigs && ctx.bigs.find(o => o.big && o.big.boss && o.hp > 0);

// 帰還ポータル（帰還の地の まん中）：金の 輪が 回る・光の 柱・のぼる 光。中に 入ると 帰還
const glowTex = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,248,220,1)'); r.addColorStop(.45, 'rgba(255,220,140,.6)'); r.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }; })();
// 光の柱：縦のグラデーションと横の正弦波を直接掛ける。初回に描画完了を待たない。
const beamTex = (() => {
  let t;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas'), w = c.width = 32, h = c.height = 128;
    const g = c.getContext('2d'), pixels = g.createImageData(w, h), d = pixels.data;
    for (let x = 0; x < w; x++) {
      const a = 255 * .9 * Math.sin(Math.PI * (x + .5) / w);
      for (let y = 0; y < h; y++) {
        const i = (y * w + x) * 4;
        d[i] = 255; d[i + 1] = 240; d[i + 2] = 200; d[i + 3] = a * (y + .5) / h;
      }
    }
    g.putImageData(pixels, 0, 0);
    t = new T.CanvasTexture(c);
    return t;
  };
})();
const add = (map, op) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op, side: T.DoubleSide });
// 門の 形と 材質は 1回だけ 作って 使い回す（冒険ごとに 作り直すと、門の シェーダーも 毎回 作り直しに なって 一瞬 止まる）
let gate = null;
function gateParts() {
  if (gate) return gate;
  const g = new T.Group(), rg = new T.Group(); rg.position.y = .12; g.add(rg);
  const gold = new T.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xd9a441, emissiveIntensity: .9, roughness: .5 }), white = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c8, emissiveIntensity: 1 });
  const stone = new T.BoxGeometry(.16, .08, .16);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, m = new T.Mesh(stone, i % 2 ? white : gold); m.position.set(Math.cos(a) * .95, 0, Math.sin(a) * .95); m.rotation.y = -a; rg.add(m); }
  const disk = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), add(glowTex(), .7)); disk.rotation.x = -Math.PI / 2; disk.position.y = .14; g.add(disk);
  const beam = new T.PlaneGeometry(1.3, 5), light = add(beamTex(), .55);
  for (const ry of [0, Math.PI / 2]) { const b = new T.Mesh(beam, light); b.position.y = 2.5; b.rotation.y = ry; g.add(b); }
  return gate = { g, rg, disk };
}
export const warmPortal = () => gateParts().g;   // warm.js：出撃の ときに 門の シェーダーを 先に 作る
export function placePortal(side) {
  removePortal();
  let px = side ? F.W / 4 : -F.W / 4, pz = 0;
  for (let r = 0; r < 8 && !walkAt(px, pz); r += .5) for (let a = 0; a < 6.28; a += .5) { const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r; if (walkAt(x, z)) { px = x; pz = z; break; } }
  const { g, rg, disk } = gateParts(); g.position.set(px, 0, pz); ctx.scene.add(g);
  portal = { g, rg, disk, x: px, z: pz, side, t: 0 }; sfx('ready');
}
export function removePortal() {   // 場面から 外すだけ（形と 材質は 次の 冒険でも 使う）
  if (!portal) return; ctx.scene.remove(portal.g); portal = null;
}
export const portalAt = () => portal && [portal.x, portal.z];

export function updAdventure(dt) {
  if (returning()) return updateGate(dt);
  updRare(dt);
  const boss = bossAlive(); if (boss) stepBoss(boss, dt);
  updStars(dt);
  if (ctx.bigs && ctx.bigs.some(o => o.fall)) ctx.bigs = ctx.bigs.filter(o => !o.fall);   // 奈落に 落ちた 中ボスは 手ばなす
  const zb = zoneBuff(); if (zb && !ctx.lite && Math.random() < dt * 6) { const P = ctx.P, a = Math.random() * 6.28; bit(P.pos.x + Math.cos(a) * .5, .2, P.pos.z + Math.sin(a) * .5, 0, 1.2, 0, zb.regen ? 0xb8f0b0 : 0xffe08a, .07, .7, -.3); }   // 力の つぶ
  updateGate(dt);
}
function updateGate(dt) {
  if (!portal) return;
  const p = portal, P = ctx.P; p.t += dt;
  const st = sideState(p.side); if (st !== 'ok' && st !== 'warn') { removePortal(); return; }   // 帰還の地が くずれたら なくなる
  p.rg.rotation.y = p.t * 1.2; p.rg.position.y = .12 + Math.sin(p.t * 2) * .03; p.disk.material.opacity = .55 + .15 * Math.sin(p.t * 3);
  if (!ctx.lite && Math.random() < dt * 14) { const a = Math.random() * 6.28, r = Math.random() * .9; bit(p.x + Math.cos(a) * r, .2, p.z + Math.sin(a) * r, 0, 1.5 + Math.random(), 0, Math.random() < .5 ? 0xfff0c8 : 0xffd27a, .08, 1.1, -.4); }
  if (!P.down && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < .9) { ctx.onReturn && ctx.onReturn(); }   // 中に 入ると 帰還
}
