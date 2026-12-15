// 敵：わく・考える（data/foes.js の act）・ぶつかる・たおれる。形ごとに むれ描き 1つ（敵が ふえても 描く回数は ふえない）
// ならびの 表（マスごとの つながり）で となりの 敵だけを 見る＝300体でも 軽い
import { createSwarm } from '../engine/swarm.js';
import { TUNE } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { FOES, FOE_IDS } from './data/foes.js';
import { foePal, foeMotion } from './foelook.js';
import { SHOT } from './data/models.js';
import { F, free, flyAt, sideOf, sideState, sideDim, randomSpot } from './field.js';
import { hurt } from './player.js';
import { burst } from './bits.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const CAP = 420, L = [], SH = [], SW = {};
let shotSw = null, head = null, next = null, gw = 0, gh = 0, acc = 0;
export const foes = L;

export function makeFoes() {
  for (const k of FOE_IDS) SW[k] = createSwarm(ctx.scene, frames(FOES[k]), CAP);   // こま A／B を 1つの むれで
  shotSw = createSwarm(ctx.scene, SHOT, 200, { shadow: false, mat: { emissive: 0x7a2a10 } });
}
// こま A と B：同じ 部品は 1つに・ちがう 部品に こまの しるし（0／1）
function frames(d) {
  if (!d.model2) return d.model;
  const key = b => b.join(), A = new Set(d.model.map(key)), B = new Set(d.model2.map(key));
  return [...d.model.map(b => B.has(key(b)) ? b : [...b, 0]), ...d.model2.filter(b => !A.has(key(b))).map(b => [...b, 1])];
}
export function clearFoes() { L.length = 0; SH.length = 0; }

const pickW = (o, r) => { let t = 0; for (const k in o) t += o[k]; let v = r() * t; for (const k in o) { v -= o[k]; if (v <= 0) return k; } return Object.keys(o)[0]; };

// 1体 わかせる（上から ぽとっと 落ちてくる）。pk：群れ（気づくまで 群れの まわりを うろうろ）
export function spawnFoe(k, dim, x, z, pk = null, delay = 0) {
  if (L.length >= CAP) return null;
  const d = FOES[k], hp = d.hp * TUNE.enemyHp;
  const e = { k, d, dim, pal: foePal(k, dim), x, z, y: 6, vx: 0, vz: 0, kx: 0, kz: 0, hp, max: hp, t: Math.random() * 9, fl: 0, ry: Math.random() * 6,
    drop: .45 + delay, fall: false, vy: 0, mode: 'walk', mt: 0, cd: 1 + Math.random() * 2, dx: x, dz: z, side: sideOf(x, z), pk, frz: 0, psn: 0, psnT: 0 };
  L.push(e); return e;
}

// 群れ 1つ：主人公から far より はなれた 所に n体 かたまって わく（半分くらいは 同じ 種類）
function pack(i, n, far) {
  const P = ctx.P, dim = sideDim(i), D = DIMS[dim], r = ctx.rnd;
  const c = randomSpot(i, r, (x, z) => Math.hypot(x - P.pos.x, z - P.pos.z) > far); if (!c) return 0;
  const pk = { x: c[0], z: c[1], aggro: false }, main = pickW(D.mix, r);
  let made = 0;
  for (let j = 0, tries = 0; j < n && tries < n * 6; tries++) {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * TUNE.packR, x = c[0] + Math.cos(a) * rr, z = c[1] + Math.sin(a) * rr;
    if (!free(x, z, .3)) continue;
    if (spawnFoe(r() < .55 ? main : pickW(D.mix, r), dim, x, z, pk, j * .06)) made++;
    j++;
  }
  return made;
}
const packN = () => TUNE.packMin + (ctx.rnd() * (Math.max(TUNE.packMin, TUNE.packMax) - TUNE.packMin + 1) | 0);

// 片側に まとめて わかせる（新しい 世界の 最初の 波・確かめの ボタン）。群れに わけて
export function wave(i, n) {
  for (let left = n, k = 0; left > 0 && k < 80; k++) { const m = Math.min(left, packN()); pack(i, m, 8); left -= m; }
}

// ふだん わく（くずれる 側には わかない）。ためた 数が 群れ 1つぶんに なったら 群れで
let want = 0;
function trickle(dt) {
  if (L.length >= TUNE.enemyMax) return;
  acc += dt * TUNE.spawnPerSec;
  if (!want) want = packN();
  if (acc < want) return;
  const ok = [0, 1].filter(i => sideState(i) === 'ok'); if (!ok.length) return;
  const i = ok[ctx.rnd() * ok.length | 0], n = Math.min(want, TUNE.enemyMax - L.length);
  pack(i, n, 10); acc -= want; want = 0;
}

// ならびの 表（1マス ごと）
function grid() {
  if (gw !== F.W || gh !== F.H) { gw = F.W; gh = F.H; head = new Int32Array(gw * gh); next = new Int32Array(CAP); }
  head.fill(-1);
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (e.fall) continue;
    const ix = Math.floor(e.x + gw / 2), iz = Math.floor(e.z + gh / 2);
    if (ix < 0 || iz < 0 || ix >= gw || iz >= gh) continue;
    const c = iz * gw + ix; next[i] = head[c]; head[c] = i;
  }
}
// x,z から 半径 r の 敵を ひとつずつ（fn が true を 返したら やめる）
export function foesNear(x, z, r, fn) {
  if (!head) return;
  const x0 = Math.max(0, Math.floor(x - r + gw / 2)), x1 = Math.min(gw - 1, Math.floor(x + r + gw / 2));
  const z0 = Math.max(0, Math.floor(z - r + gh / 2)), z1 = Math.min(gh - 1, Math.floor(z + r + gh / 2));
  for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
    for (let i = head[iz * gw + ix]; i >= 0; i = next[i]) {
      const e = L[i]; if (!e || e.hp <= 0 || e.drop > 0) continue;
      const dd = Math.hypot(e.x - x, e.z - z); if (dd <= r + e.d.r && fn(e, dd)) return;
    }
  }
}
export function nearest(x, z, r) {
  let best = null, bd = 1e9;
  foesNear(x, z, r, (e, d) => { if (d < bd) { bd = d; best = e; } });
  return best;
}

// 当てる（src：'atk' ふつう／'sp' 必殺技・meta：連鎖の 段など〔proc.js〕）。たおしたら true
export function hitFoe(e, dmg, kx, kz, src, meta) {
  if (e.hp <= 0) return false;
  e.hp -= dmg; e.fl = 1; e.kx += kx; e.kz += kz; if (e.pk) e.pk.aggro = true;
  if (e.hp > 0) { sfx('hit'); return false; }
  burst(e.x, .4, e.z, e.pal.a, 9, 4.5, .16, .5); burst(e.x, .4, e.z, e.pal.b, 4, 3, .12, .4);
  sfx('kill'); ctx.kills++; ctx.onKill && ctx.onKill(e, src, meta);
  return true;
}

// 片側が くずれた：そこの 敵は いっしょに 落ちる（落とし物なし）
export function fallSide(i) { for (const e of L) if (sideOf(e.x, e.z) === i) { e.fall = true; e.vy = 0; } for (const s of SH) if (sideOf(s.x, s.z) === i) s.t = 99; }

function think(e, dt, P) {
  const d = e.d, dx = P.pos.x - e.x, dz = P.pos.z - e.z, dist = Math.hypot(dx, dz) || 1, ux = dx / dist, uz = dz / dist;
  const sp = d.spd * TUNE.enemySpd, alive = !P.down;
  let tx = 0, tz = 0;
  const pk = e.pk;
  if (e.frz > 0) { e.vx = e.vz = 0; if (e.mode !== 'walk') { e.mode = 'walk'; e.cd = d.cd || 1; } return; }   // こおった：動かない・当たらない
  if (pk && !pk.aggro && alive && dist < TUNE.aggro) pk.aggro = true;   // 1体が 気づけば 群れごと
  if (pk && !pk.aggro) {   // 気づくまで 群れの まわりを うろうろ
    e.mt -= dt;
    if (e.mt <= 0) { const a = Math.random() * Math.PI * 2, r = Math.random() * TUNE.packR; e.mt = 1.2 + Math.random() * 2.2; e.dx = pk.x + Math.cos(a) * r; e.dz = pk.z + Math.sin(a) * r; }
    const wx = e.dx - e.x, wz = e.dz - e.z, wl = Math.hypot(wx, wz);
    if (wl > .25) { tx = wx / wl * sp * .35; tz = wz / wl * sp * .35; }
    const k = Math.min(1, dt * 4); e.vx += (tx - e.vx) * k; e.vz += (tz - e.vz) * k;
    return;
  }
  if (d.act === 'chase') { if (alive) { tx = ux * sp; tz = uz * sp; } }
  else if (d.act === 'shoot') {
    if (alive) {
      if (dist > d.range) { tx = ux * sp; tz = uz * sp; }
      else if (dist < d.range * .55) { tx = -ux * sp; tz = -uz * sp; }
      else { tx = -uz * sp * .4; tz = ux * sp * .4; }
      e.cd -= dt;
      if (e.cd <= 0 && dist < d.range + 1.5) { e.cd = d.shotCd * (.8 + Math.random() * .4); SH.push({ x: e.x, z: e.z, vx: ux * d.shotSpd, vz: uz * d.shotSpd, t: 0, dmg: d.dmg }); e.fl = .6; sfx('shot'); }
    }
  } else if (d.act === 'charge') {
    e.mt -= dt; e.cd -= dt;
    if (e.mode === 'walk') { if (alive) { tx = ux * sp; tz = uz * sp; } if (alive && dist < d.near && e.cd <= 0) { e.mode = 'wind'; e.mt = d.windup; e.dx = ux; e.dz = uz; } }
    else if (e.mode === 'wind') { e.fl = .5 + .5 * Math.sin(e.mt * 40); if (e.mt <= 0) { e.mode = 'dash'; e.mt = d.dashT; } }
    else if (e.mode === 'dash') { tx = e.dx * d.dash; tz = e.dz * d.dash; if (e.mt <= 0) { e.mode = 'walk'; e.cd = d.cd; } }
  }
  const k = e.mode === 'dash' ? 1 : Math.min(1, dt * 6);
  e.vx += (tx - e.vx) * k; e.vz += (tz - e.vz) * k;
  if (alive && dist < d.r + .35) hurt(d.dmg * TUNE.enemyDmg);
}

// ぶつからないように 少し はなす
function spread(e, i) {
  foesNear(e.x, e.z, .9, o => {
    if (o === e) return false;
    const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz), m = e.d.r + o.d.r;
    if (d > 0 && d < m) { const p = (m - d) * .5 / d; e.kx += dx * p * 3; e.kz += dz * p * 3; }
    else if (d === 0) e.kx += (i % 2 ? 1 : -1) * .3;
    return false;
  });
}

export function updFoes(dt) {
  const P = ctx.P; trickle(dt); grid();
  for (let i = L.length - 1; i >= 0; i--) {
    const e = L[i]; e.t += dt; e.fl = Math.max(0, e.fl - dt * 6);
    if (e.hp <= 0) { L[i] = L[L.length - 1]; L.pop(); continue; }
    if (e.fall) { e.vy -= 22 * dt; e.y += e.vy * dt; if (e.y < -30) { L[i] = L[L.length - 1]; L.pop(); } continue; }
    if (e.drop > 0) { e.drop -= dt; e.y = Math.max(0, e.drop / .45) ** 2 * 6; continue; }
    if (!free(e.x, e.z, .05)) { e.fall = true; continue; }   // 足もとが ない（くずれた 側へ はみ出た）
    if (e.frz > 0) e.frz -= dt;
    if (e.psn > 0) { e.psn -= dt; if ((e.psnT -= dt) <= 0) { e.psnT = .5; ctx.onDot && ctx.onDot(e); if (e.hp <= 0) continue; } }
    think(e, dt, P); spread(e, i);
    const mx = (e.vx + e.kx) * dt, mz = (e.vz + e.kz) * dt, r = Math.min(.3, e.d.r * .7);
    if (free(e.x + mx, e.z, r)) e.x += mx; else if (e.mode === 'dash') e.mt = 0;
    if (free(e.x, e.z + mz, r)) e.z += mz; else if (e.mode === 'dash') e.mt = 0;
    e.kx *= Math.max(0, 1 - dt * 8); e.kz *= Math.max(0, 1 - dt * 8);
    if (Math.hypot(e.vx, e.vz) > .2) e.ry = Math.atan2(e.vx, e.vz);
    e.y = 0;
  }
  // 敵の 弾
  for (let i = SH.length - 1; i >= 0; i--) {
    const s = SH[i]; s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt;
    let gone = s.t > 4 || !flyAt(s.x, s.z);
    if (!gone && !P.down && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < .45) { hurt(s.dmg * TUNE.enemyDmg); gone = true; }
    if (gone) { SH[i] = SH[SH.length - 1]; SH.pop(); }
  }
  draw();
}

// こおった・毒の 色（目 e・光る 目 g は そのまま）
const FRZ = new Map(), PSN = new Map();
const tint = (c, k, R, G, B) => { const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255; return (Math.round(r * (1 - k) + R * k) << 16) | (Math.round(g * (1 - k) + G * k) << 8) | Math.round(b * (1 - k) + B * k); };
function tinted(M, p, k, R, G, B) {
  let q = M.get(p); if (q) return q;
  q = {}; for (const n in p) q[n] = n === 'e' || n === 'g' ? p[n] : tint(p[n], k, R, G, B); M.set(p, q); return q;
}
const frzPal = p => tinted(FRZ, p, .6, 190, 230, 245), psnPal = p => tinted(PSN, p, .45, 120, 200, 90);

const FROZEN = { f: 0, y: 0, sx: 1.04, sy: 1.04, rz: 0 };
function draw() {
  for (const k in SW) SW[k].begin();
  for (const e of L) {
    const fz = e.frz > 0, m = fz ? FROZEN : foeMotion(e.d, e.t, e.drop <= 0 && Math.hypot(e.vx, e.vz) > .3, e.mode);   // こま・はずむ・飛ぶ・はねる（game/foelook.js）
    SW[e.k].put(e.x, e.y + m.y, e.z, e.ry, m.sx, m.sy, m.sx, fz ? frzPal(e.pal) : e.psn > 0 ? psnPal(e.pal) : e.pal, e.fl * .8, e.fall ? e.vy * -.05 : 0, m.rz, m.f);
  }
  for (const k in SW) SW[k].end();
  shotSw.begin();
  for (const s of SH) shotSw.put(s.x, .55, s.z, Math.atan2(s.vx, s.vz), 1, 1, 1, null, 0, 0, s.t * 8);
  shotSw.end();
}
export const foeCount = () => L.length;
