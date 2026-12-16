// 自分の 攻撃：自動で いちばん 近い 敵へ（剣・大剣・盾＝まわりを 切る／杖・弓＝弾）。必殺技は キャラを タップ
// 強さは 攻撃力 × 武器の mult・速さは 攻撃速度・とどく 長さは 攻撃範囲・弾は 貫通と 分裂。当てるのは proc.js の dmgFoe
// 必殺技で たおした 敵は 必殺技の 待ちを ちぢめない（main の onKill）
import { createSwarm } from '../engine/swarm.js';
import { TUNE } from './data/tune.js';
import { SPECIALS } from './data/kit.js';
import { BOLT, ARROW, WAVE } from './data/models.js';
import { foesNear } from './enemies.js';
import { flyAt } from './field.js';
import { bit, burst } from './bits.js';
import { pushFx, ring } from './fx3d.js';
import { arcFx, burnFx } from './fx16.js';
import { sfx } from './sound.js';
import { dmgFoe, doAct, emit } from './proc.js';
import { cutArc, cutCircle } from './grass.js';
import { updSled, sledBonus } from './sled.js';
import { zoneBuff } from './adventure.js';
import { ctx } from './state.js';

const BL = [], SW = {};
export function makeCombat() {
  SW.bolt = createSwarm(ctx.scene, BOLT, 160, { shadow: false, mat: { emissive: 0x2a6a88 } });
  SW.arrow = createSwarm(ctx.scene, ARROW, 160, { shadow: false });
  SW.wave = createSwarm(ctx.scene, WAVE, 24, { shadow: false, mat: { emissive: 0x6a5020 } });
}
export function clearCombat() { BL.length = 0; }

// 弾を 1つ（m：形・left：あと 何体 当たるか・dmg：当たった 強さ）
function shot(x, z, a, speed, range, m, left, dmg, o) { BL.push({ x, z, a, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, t: 0, life: range / speed, m, left, dmg, o, hit: new Set() }); }

// 大剣の 斬撃（効果の wave から）
export function spawnWave(dmg, depth, origin) {
  const P = ctx.P; shot(P.pos.x, P.pos.z, P.aim, 12, 7 * (1 + ctx.B.S.area / 100), 'wave', 99, dmg, { src: 'wave', depth, origin, elem: ctx.B.elem });
  sfx('swing');
}

export function updCombat(dt) {
  const P = ctx.P, B = ctx.B, S = B.S, W = B.W;
  if (!P.down) {
    const zb = zoneBuff();   // 覚醒領域：攻撃と 攻撃速度が 上がる
    const size=ctx.fest?.scale || 1;
    P.atkT -= dt * (ctx.fest?.speed || 1) * TUNE.atkRate * S.aspd / 100 * (zb && zb.aspd ? 1 + zb.aspd / 100 : 1);
    const area = (1 + S.area / 100)*size, reach = W.kind === 'arc' ? W.reach * area + .4 : W.range*size, x = P.pos.x, z = P.pos.z;
    const tg = pick(x, z, reach, W.kind === 'arc' ? W.reach * area : W.range*size);
    if (tg) { P.aim = Math.atan2(tg.x - x, tg.z - z); P.aimT = 0; }
    // 次の 一撃までの ため（剣を ひく・盾を 胸へ・杖の 先に 光・弓を ひく〔game/poses.js〕）。ねらう 敵が いない ときは ほどく
    P.ch = tg ? Math.max(0, Math.min(1, 1 - P.atkT * W.rate)) : Math.max(0, P.ch - dt * 4);
    if (P.spW > 0) { if ((P.spW -= dt) <= 0) release(P, B); }   // 必殺技の ため → 解放
    if (W.sled) updSled(dt);   // ソリの 勢いと 体あたり（game/sled.js）
    // 剣などは とどく 所に 入ってから 振る（ねらうのは 少し 先から・遠い 宝箱に 空振りしない）
    if (tg && P.atkT <= 0 && (W.kind !== 'arc' || Math.hypot(tg.x - x, tg.z - z) <= W.reach * area + tg.d.r)) {
      P.atkT = 1 / W.rate; P.swing = 1; P.ch = 0; if (W.twin) P.side = 1 - (P.side || 0);   // フリッパーは 左右 かわりばんこ
      const aid = ctx.aid = (ctx.aid || 0) + 1;   // 攻撃ID（1回の 攻撃で 何回まで・指南書 42）
      const dmg = S.atk * (ctx.fest?.power || 1) * W.mult * sledBonus() * (zb && zb.atk ? 1 + zb.atk / 100 : 1), o = { src: B.weapon, depth: 0, origin: 'atk', elem: B.elem, aid, proj: W.kind === 'bolt' ? 1 : 0 };
      if (W.kind === 'arc') slash(P, W, dmg, area, o);
      else {
        const n = 1 + S.split, left = 1 + (W.pierce || 0) + S.pierce;
        for (let k = 0; k < n; k++) shot(x, z, P.aim + (k - (n - 1) / 2) * .21, W.speed, W.range*size, W.shot, left, dmg, o);
        sfx('shot');
      }
      emit('attack', { aid }, 0);
    }
  }
  for (const k in SW) SW[k].begin();
  for (let i = BL.length - 1; i >= 0; i--) {
    const b = BL[i]; b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt;
    let gone = b.t > b.life || (b.m !== 'wave' && !flyAt(b.x, b.z));
    if (!gone) foesNear(b.x, b.z, b.m === 'wave' ? .8 : .35, e => {
      if (b.hit.has(e)) return false;
      b.hit.add(e); const k = b.m === 'wave' ? 3 : W.knock * 8;
      dmgFoe(e, b.dmg, Object.assign({ kx: Math.sin(b.a) * k, kz: Math.cos(b.a) * k }, b.o));
      burst(b.x, .6, b.z, b.m === 'arrow' ? 0xf1efe8 : b.m === 'wave' ? 0xffe2a0 : 0x9fe4ff, 4, 2.5, .1, .3);
      if (--b.left <= 0) { gone = true; return true; }
      return false;
    });
    if (gone) { BL[i] = BL[BL.length - 1]; BL.pop(); continue; }
    if (b.m === 'wave') cutCircle(b.x, b.z, .9);
    const s = b.m === 'wave' ? 1 + b.t * 1.2 : 1;
    SW[b.m].put(b.x, .6, b.z, b.a, s, 1, 1, null, 0, 0, b.m === 'bolt' ? b.t * 10 : 0);
  }
  for (const k in SW) SW[k].end();
}

// ねらう 敵：攻撃が とどく 相手（hit：武器の とどく 長さ＋相手の 半径）を 先に。その 中で、ふつうは いちばん 近い 敵・
// ボス優先（ctx.tgt 'boss'）なら ボス → いちばん かたい 敵。とどく 相手が いないときだけ、とどかない 相手へ 向きを あわせる
function pick(x, z, r, hit) {
  const boss = ctx.tgt === 'boss'; let best = null, bv = -Infinity;
  foesNear(x, z, r, (e, dd) => { const v = (dd <= hit + e.d.r ? 1e9 : 0) + (boss ? (e.d.boss ? 1e6 : 0) + e.max : -dd); if (v > bv) { bv = v; best = e; } return false; });
  return best;
}

// 剣・大剣・盾：向いた 方の 扇の 中を ぜんぶ 切る
function slash(P, W, dmg, area, o) {
  const x = P.pos.x, z = P.pos.z, half = W.arc / 2 * Math.PI / 180, reach = W.reach * area, fire = W.model === 'greatsword';   // こはくの 大剣は 炎の 見た目
  foesNear(x, z, reach, (e) => {
    let a = Math.atan2(e.x - x, e.z - z) - P.aim; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    if (Math.abs(a) <= half) { const dx = e.x - x, dz = e.z - z, L = Math.hypot(dx, dz) || 1; dmgFoe(e, dmg, Object.assign({ kx: dx / L * W.knock * 8, kz: dz / L * W.knock * 8 }, o)); if (fire) burnFx(e, 1.2); }
    return false;
  });
  cutArc(x, z, reach, P.aim, half);   // 草も 切れる
  if (W.bash) {   // 盾：前へ 押し出す 面の 衝撃波（金）と 吹き飛ぶ かけら
    pushFx(x, z, P.aim, reach, 0xffd87a); sfx('guard');
    for (let k = 0; k < 4; k++) { const a = P.aim - half * .7 + half * 1.4 * Math.random(), r = reach * (.7 + Math.random() * .3); bit(x + Math.sin(a) * r, .55, z + Math.cos(a) * r, Math.sin(a) * 3, 1.2, Math.cos(a) * 3, 0xe8d6b0, .12, .35, 8); }
  } else if (W.twin && !W.blade) {   // フリッパー：こぶしの 先に 白い ぽふっ（弧は 出さない）
    const s = P.side ? 1 : -1, px = x + Math.sin(P.aim) * reach * .7 + Math.cos(P.aim) * s * .12, pz = z + Math.cos(P.aim) * reach * .7 - Math.sin(P.aim) * s * .12;
    for (let k = 0; k < 4; k++) bit(px, .55, pz, Math.sin(P.aim + (Math.random() - .5) * 1.6) * 2.5, .8 + Math.random(), Math.cos(P.aim + (Math.random() - .5) * 1.6) * 2.5, 0xfff8ea, .09, .18, 4);
  } else arcFx(x, z, P.aim, reach, half, fire ? 'fire' : 'none');   // 白い 細い 弧（炎は 橙）と 細かい かけら（game/fx16.js）
  if (W.quake) { ring(x, z, .3, reach, .32, 0xfff0d0, .8); ctx.shake = Math.max(ctx.shake || 0, .07); }   // ハンマー：地面を 打つ 輪
  sfx('swing');
}

// 必殺技（使えるときだけ）。タップ → 短い ため（TUNE.spWind 秒・光が 集まる・動ける）→ 解放 → 余韻。待ちは ビルドの spCd
// ためは 見た目と 同じ 時間（解放の しゅんかんに 効果が 出る）。たおれたら 取り消し（待ちは もどさない）
const SP_COL = { blast: 0xffd27a, heal: 0x9fe8a8, barrier: 0xbfe4ff, gale: 0xe8f6ff, vortex: 0xd6c2ff, quake: 0xd8c08a, silverBreath: 0xbfe8ff, starfall: 0xffe28a, bloom: 0xb48ad8, march: 0xc9b3ff, lance: 0xffffff, torrent: 0xf4f0e6, aurora: 0x9fe8a8, inferno: 0xff8a3a, thunderCall: 0xffe14a, counterEcho: 0xffe2a0, starBless: 0xfff6b0, guardianSpirit: 0xbfe8ff };
export function special() {
  const P = ctx.P, B = ctx.B; if (P.down || P.spT > 0 || P.spW > 0 || ctx.mode !== 'battle') return false;
  P.spT = B.spCd; P.spCut = B.spCd * TUNE.spCutMax;
  if (TUNE.spWind <= 0) { release(P, B); return true; }
  P.spW = TUNE.spWind; sfx('charge');
  const c = SP_COL[B.special] || 0xfff1d0, n = ctx.lite ? 6 : 12, w = TUNE.spWind;
  for (let k = 0; k < n; k++) {   // まわりから 光の つぶが 体へ 集まる
    const a = k / n * Math.PI * 2 + Math.random() * .4, r = 1.5 + Math.random() * .5, y = .3 + Math.random() * 1.1;
    bit(P.pos.x + Math.sin(a) * r, y, P.pos.z + Math.cos(a) * r, -Math.sin(a) * r / w, (.7 - y) / w, -Math.cos(a) * r / w, c, .16, w, 0);
  }
  return true;
}
function release(P, B) {
  P.spW = 0; if (P.down) return;
  P.spR = 0;
  const R = ctx.REP; R.fires[B.special] = (R.fires[B.special] || 0) + 1;
  doAct(SPECIALS[B.special].act, {}, 1, B.special, 'sp');
  emit('ultimate', { sp: B.special, origin: 'sp' }, 1);   // 必殺技を 使った（指南書 42 の UltimateActivated）
  const x = P.pos.x, z = P.pos.z, c = SP_COL[B.special] || 0xfff1d0;
  if (B.special === 'blast' || B.special === 'quake') {   // 外へ 向かう 波：地面の かけらが 外へ とぶ
    for (let k = 0; k < (ctx.lite ? 10 : 22); k++) { const a = k / 22 * Math.PI * 2, v = 6 + Math.random() * 3; bit(x + Math.sin(a) * .5, .2, z + Math.cos(a) * .5, Math.sin(a) * v, 1.5 + Math.random() * 2, Math.cos(a) * v, Math.random() < .5 ? 0xffe2a0 : 0xc9a46a, .16, .55, 10); }
  } else {
    ctx.shake = .15; sfx('ready'); ring(x, z, .2, 1.6, .35, c, .7);
    if (B.special === 'heal') for (let k = 0; k < (ctx.lite ? 6 : 12); k++) { const a = Math.random() * 6.28, r = Math.random() * .7; bit(x + Math.sin(a) * r, .3, z + Math.cos(a) * r, 0, 1.6 + Math.random() * 1.2, 0, Math.random() < .5 ? 0xd8ffd8 : c, .1, .9, -.5); }   // 上る 光
  }
}
