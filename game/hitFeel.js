// 当たった 手ごたえ（見た目だけ）。ゲームの 時間は 止めない：
//  ・当たった 敵は、その場で 一瞬 止まって 見えて から はじかれる（描く 位置だけ ずらす）・つぶれて もどる
//  ・当たった 所に 火花（すじ 1本＋粒）・強い 当たりは 敵の 色の ボクセルが はじけて 地面に のこる
//  ・自分の 武器は ふりぬきを 少し 止める
// 計算の 上の 敵（e.x・e.z・HP）と 乱数の 順番（Math.random は 使わない）は 変えない＝ソロも ペアも 同じ 戦い
// 呼ぶのは impact.js（proc.js の dmgFoe＝自分の 攻撃・召喚・毒）。数は data/feel.js
import { FEEL as F } from './data/feel.js';
import { TUNE } from './data/tune.js';
import { bit, chip, streak } from './bits.js';
import { budget } from './festivalBudget.js';
import { addNum } from './dmgNum.js';
import { ctx } from './state.js';

const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const TINT = { ice: 0x9fe8ff, poison: 0xb9f77c, fire: 0xffa24d, thunder: 0xfff3a0 };
const live = [];   // いま 手ごたえの 動きを して いる 敵
let made = 0, shook = -9, seed = 1;
// 見た目だけの ばらつき（戦闘の 乱数とは 別）
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function feel(e, o, crit, killed, dmg) {
  const P = ctx.P;
  if (P.down) return;
  const hit = !o.noHit || killed, heavy = crit || !!o.accent || o.origin === 'sp', direct = o.depth === 0 && !o.summon;
  addNum(e, dmg, crit, hit, o.elem);
  if (!hit) return;
  let kx = o.kx || 0, kz = o.kz || 0;
  if (!kx && !kz) { kx = e.x - P.pos.x; kz = e.z - P.pos.z; }
  const len = Math.hypot(kx, kz) || 1; kx /= len; kz /= len;
  const quiet = ctx.lite || reduce?.matches, stop = quiet ? 0 : TUNE.feelStop, spark = TUNE.feelSpark;
  // 敵の 見た目：一瞬 止まる → 追いつく・つぶれる（界主と 宝箱は 別の 描き方なので そのまま）
  if (stop > 0 && !e.d.boss && !e.d.loot) {
    e.hx0 = e.x + (e.fx || 0); e.hz0 = e.z + (e.fz || 0); e.hT = 0; e.hA = Math.atan2(kz, kx);
    e.hD = (heavy ? F.holdHeavy : direct ? F.hold : 0) * stop; e.hJ = F.jitter * Math.min(2, stop);
    e.hV = Math.max(e.hV || 0, (heavy ? F.squashHeavy : direct ? F.squash : F.squashLight) * F.spring * Math.min(1.6, stop));
    if (!e.hL) { e.hL = true; e.hQ = 0; live.push(e); }
  }
  if (direct && !o.proj && stop > 0) P.swHold = Math.max(P.swHold || 0, (heavy ? F.swingHeavy : F.swing) * stop);
  if (heavy && !quiet && ctx.t - shook > F.shakeCool) { shook = ctx.t; ctx.shake = Math.max(ctx.shake || 0, F.shake); }
  // 火花と かけら：見える 所だけ・1こまに 出す 組に 上限
  if (spark <= 0 || Math.abs(P.pos.x - e.x) > 11 || Math.abs(P.pos.z - e.z) > 13 || made >= F.perFrame[+(quiet || budget.busy)]) return;
  made++;
  const r = e.d.r || .4, x = e.x - kx * r * .5, z = e.z - kz * r * .5, y = e.y + (e.d.boss ? 1 : .55);
  const col = crit ? 0xffd35a : TINT[o.elem] || 0xfff4d6, S = heavy ? F.streakHeavy : F.streak;
  // すじ：ふる 武器は 横ぎる 向き・弾は つきぬける 向き
  streak(x, y, z, Math.atan2(kx, kz) + (o.proj ? 0 : (rnd() - .5) * .9), S[0] * (.6 + .4 * spark), S[1], S[2], 0xfffffe, o.proj ? 1 : 0);
  const n = Math.round((quiet ? 2 : heavy ? F.sparksHeavy : F.sparks) * spark), a0 = Math.atan2(kz, kx);
  for (let i = 0; i < n; i++) {
    const a = a0 + (rnd() - .5) * 1.9, v = F.sparkSpeed * (.45 + rnd() * .75);
    bit(x, y, z, Math.cos(a) * v, 1.5 + rnd() * 3.5, Math.sin(a) * v, i % 3 ? col : 0xffffff, F.sparkSize * (.7 + rnd() * .7), F.sparkLife * (.7 + rnd() * .6), 16, rnd() * 6);
  }
  // 強い 当たり：敵の 色の ボクセルが 1こ はじけて のこる（たおした ときの ぶんは bits.js の scatter）
  if (heavy && !killed && !e.d.loot && e.pal && TUNE.feelChip > 0) {
    for (let i = 0; i < F.chipsHit; i++) {
      const a = a0 + (rnd() - .5) * 1.2, v = 2.5 + rnd() * 2;
      chip(x, y, z, Math.cos(a) * v, 3 + rnd() * 2, Math.sin(a) * v, i % 2 ? (e.pal.b ?? e.pal.a) : e.pal.a, F.chipSize * (.8 + rnd() * .5), F.restHit * TUNE.feelChip, rnd() * 6);
    }
  }
}

// 毎こま：止まって 見える 位置・追いつき・つぶれ（ばね）を 敵に 書く（enemies.js の drawFoes が 読む）
export function updFeel(dt) {
  made = 0;
  for (let i = live.length - 1; i >= 0; i--) {
    const e = live[i], t = (e.hT += dt);
    let k = 0, j = 0;
    if (t < e.hD) { k = 1; j = Math.sin(t * 95) * e.hJ * (1 - t / e.hD); }
    else if (t < e.hD + F.ease) { k = 1 - (t - e.hD) / F.ease; k *= k; }
    const dx = e.hx0 - e.x, dz = e.hz0 - e.z;
    if (dx * dx + dz * dz > 1) k = 0;   // 落ちた・運ばれた：ついて いかない
    e.fx = dx * k - Math.sin(e.hA) * j; e.fz = dz * k + Math.cos(e.hA) * j;
    // つぶれ：ばねで もどる（e.hQ が ふくらみ・e.hV が その 速さ）
    e.hV += (-F.spring * F.spring * .5 * e.hQ - F.damp * e.hV) * dt; e.hQ += e.hV * dt;
    e.hQ = Math.max(-.3, Math.min(.5, e.hQ)); e.fs = 1 + e.hQ; e.fq = 1 - e.hQ * .7;
    if (t > e.hD + F.ease && Math.abs(e.hQ) < .01 && Math.abs(e.hV) < .2) { e.fx = e.fz = 0; e.fs = e.fq = 1; e.hL = false; e.hV = 0; live[i] = live[live.length - 1]; live.pop(); }
  }
}
export const feelCount = () => live.length;
export function clearFeel() {
  for (const e of live) { e.fx = e.fz = 0; e.fs = e.fq = 1; e.hL = false; e.hV = 0; }
  live.length = 0; made = 0; shook = -9;
}
