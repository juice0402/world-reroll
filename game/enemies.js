import { fillChest,runChest,surprise,escaping } from './chest.js';
import { CHEST } from './data/battle/chests.js';
import { BATTLE } from './data/battle/tune.js';
import { returning } from './returning.js';
import { beginFinales,endFinales,finishStart,finale,launchPose } from './crownDeath.js';
// 敵：わく・考える（data/foes.js の act）・ぶつかる・たおれる。通常敵を まとめて むれ描き 1つ（敵が ふえても 描く回数は ふえない）
import { beginRigs, endRigs, clearRigs, drawRig } from './foeRig.js';
import { difficulty, packHp } from './difficulty.js';
import { createSwarm } from '../engine/swarm.js';
import { guest, cast } from './foecast.js';
import { TUNE, RARE } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { FOES } from './data/foes.js';
import { makeEdges } from './treasureView.js';
import { makeFoeBatch } from './foeBatch.js';
import { foeParts, foePal, foeMotion, DIE_SEC } from './foelook.js';
import { tryAttack, stepAttack, stomp, snd, close, slamAt } from './foeact.js';
import { SHOT } from './data/models.js';
import { F, free, flyAt, sideOf, sideState, sideDim, randomSpot } from './field.js';
import { harm } from './player.js';
import { burst, scatter } from './bits.js';
import { warnFx, ring } from './fx3d.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const CAP = 420, L = [], SH = [];
let batch, chestEdges;
export const chests=[];
let shotSw = null, head = null, next = null, gw = 0, gh = 0, acc = 0, rmax = 0;   // rmax：表に いる 敵の いちばん 大きい 半径
export const foes = L;
export const enemyShots = SH; // tools/roadTrial.py の回避判定用

export function makeFoes() {
  batch = makeFoeBatch(ctx.scene, CAP);
  shotSw = createSwarm(ctx.scene, SHOT, 200, { shadow: false, mat: { emissive: 0x7a2a10 } });
}
export function clearFoes() { chests.length=0; chestEdges?.hide(); beginFinales(); clearRigs(); acc = want = remaining = 0; L.length = 0; SH.length = 0; }

const pickW = (o, r) => { let t = 0; for (const k in o) t += o[k]; let v = r() * t; for (const k in o) { v -= o[k]; if (v <= 0) return k; } return Object.keys(o)[0]; };

// 1体 わかせる（上から ぽとっと 落ちてくる）。pk：群れ（気づくまで 各自の持ち場の まわりを うろうろ）
// ペアの 写しの 側（ctx.puppet）は 自分では わかせない（ホストの 知らせで force 2・game/net/foes.js）
export function spawnFoe(k, dim, x, z, pk = null, delay = 0, force = false) {
  if ((L.length >= CAP && !force) || (ctx.puppet && force !== 2)) return null;
  // すすんだ ロールで 少しずつ 強く（体力だけを ふやさない：強さも 少し・仕様書 7）
  const d = FOES[k], level = difficulty(ctx.R?.roll || 0);
  // 小隊外（ボス・希少種・イベント・召喚など）と大発生のスライムは対象外。
  const hp = pk && k !== 'slime' ? packHp(d.hp, level.hp) * TUNE.enemyHp : d.hp * TUNE.enemyHp * level.hp;
  const pow = level.attack * BATTLE.attack;
  const e = { k, d, dim, level, pal: foePal(k, dim), x, z, y: 6, vx: 0, vz: 0, kx: 0, kz: 0, hp, max: hp, t: Math.random() * 9, fl: 0, ry: Math.random() * 6,
    drop: .45 + delay, fall: false, vy: 0, mode: 'walk', mt: 0, mw: 1, cd: 1 + Math.random() * 2, dx: x, dz: z, side: sideOf(x, z), pk, frz: 0, psn: 0, psnT: 0,
    alt: false, done: false, st: 0, q: 0, qT: 2 + Math.random() * 5, seed: Math.random(), dead: -1, wx: x, wz: z, pow };
  if(d.loot && !ctx.puppet)fillChest(e,ctx.rnd,force==='child',!!ctx.fest?.active.rainbow);
  L.push(e); return e;
}

// 抽選は従来の編成人数ごとに1回。出現位置と索敵は小隊ごとに分ける。
const packN = () => TUNE.packMin + (ctx.rnd() * (Math.max(TUNE.packMin, TUNE.packMax) - TUNE.packMin + 1) | 0);
// 出発点によらず現在のロールを使う。界主が着地する前の随伴とボス戦中の増援は従来どおり。
const hunt = TUNE.hunt;
function huntRoll() {
  const r = ctx.R;
  if (r.roll < hunt.from || r.phase === 'boss' || ctx.bigs?.some(e => e.big?.boss && e.hp > 0 && !e.fall)) return 0;
  return r.roll;
}
function squadN() {
  const sizes = TUNE.squads.find(row => ctx.R.roll >= row[0]);
  const extra = huntRoll() >= hunt.larger ? hunt.extra : 0;
  return sizes[1] + extra + Math.floor(ctx.rnd() * (sizes[2] - sizes[1] + 1));
}

function spaced(x, z, gap) {
  for (const e of L) {
    if (e.fall || e.hp <= 0) continue;
    const dx = x - e.x, dz = z - e.z;
    if (dx * dx + dz * dz < gap * gap) return false;
  }
  return true;
}
function squad(i, n, far, elite, delay, preferWithin) {
  const P = ctx.P.pos, dim = sideDim(i), D = DIMS[dim], r = ctx.rnd;
  const valid = (x,z,limit = Infinity) => {
    const d = ctx.farOf ? ctx.farOf(x,z) : Math.hypot(x-P.x,z-P.z);   // ペア：近い ほうの 人から はかる
    return d >= far && d < limit && sideOf(x,z) === i && free(x,z,.3);
  };
  // 深層の増援は小隊の先頭だけ近めの空き地を優先。見つからなければ従来の範囲に戻す。
  // 全員の最低距離・境界・足場は維持。最後に小隊間の余白だけ緩める。
  const spot = (gap,limit) => randomSpot(i,r,(x,z) => valid(x,z,limit) && spaced(x,z,gap));
  const c = (preferWithin && spot(TUNE.squadGap,preferWithin)) || spot(TUNE.squadGap) || spot(TUNE.spawnGap);
  if (!c) return 0;
  const pk = { aggro: false }, main = pickW(D.mix,r);
  const extra = elite && guest(dim,ctx.R.roll,i,L,r);
  // 群れのHPだけ伸びを緩める。攻撃力・ドロップ・経験値には元の倍率を残す。
  const roll = huntRoll(), scale = hunt.hp + (roll - hunt.from) * hunt.growth;
  let made = 0;
  for (let tries = 0; made < n && tries < n * 8; tries++) {
    const a = r() * Math.PI * 2, rr = made ? Math.sqrt(r()) * TUNE.packR : 0;
    const x = c[0] + Math.cos(a)*rr, z = c[1] + Math.sin(a)*rr;
    if (!valid(x,z) || !spaced(x,z,TUNE.spawnGap)) continue;
    const key = !made && extra ? extra : (r() < .55 ? main : pickW(D.mix,r));
    const e = spawnFoe(key,dim,x,z,pk,delay + made * .06);
    if (!e) break;
    if (roll) e.hp = e.max = Math.min(e.max, e.d.hp * TUNE.enemyHp * scale);
    made++;
  }
  return made;
}
const canSpawn = i => sideState(i) === 'ok' && !DIMS[sideDim(i)].peace;

// 初期配置と世界の入れ替え。特殊な大量発生でも、一つの群れを巨大化させない。
export function wave(i, n) {
  if (ctx.R?.lesson?.waves) { ctx.R.lesson.waves.push([i,n]); return; }
  if (!canSpawn(i)) return;
  let left = 0, group = 0;
  while (n > 0 && L.length < CAP) {
    const first = !left;
    if (first) left = packN();
    const made = squad(i, Math.min(n,left,squadN()), TUNE.waveFar, first, group * TUNE.squadDelay);
    if (!made) break;
    n -= made; left -= made; group = (group + 1) % TUNE.delaySteps;
  }
}

// 増援は小隊の人数が貯まるたびに出す。強敵の抽選回数を小隊数に比例させない。
let want = 0, remaining = 0;
function trickle(dt) {
  if (L.length >= TUNE.enemyMax || !TUNE.spawnPerSec || (ctx.P.down && !ctx.marks)) return;   // marks：ペアで 相手が 立って いる 間は、自分が たおれて いても 出す
  const a = canSpawn(0), b = canSpawn(1);
  if (!a && !b) return;
  // 倒し切れている間だけ増援を加速。混雑時は加速分を貯めず、通常の速度に戻す。
  const roll = huntRoll();
  const depth = roll ? Math.min(1, (roll - hunt.from) / (hunt.full - hunt.from)) : 0;
  const room = Math.max(0, Math.min(1, (hunt.stop - L.length) / (hunt.stop - hunt.fade)));
  acc += dt * TUNE.spawnPerSec * (1 + depth * room * hunt.rate);
  if (!want) want = squadN();
  const n = Math.min(want, remaining || want, TUNE.enemyMax - L.length);
  if (acc < n) return;
  const i = a && b ? (ctx.rnd() < .5 ? 0 : 1) : a ? 0 : 1;
  const first = !remaining;
  if (first) remaining = packN();
  const count = Math.min(n,remaining);
  const near = roll >= hunt.larger && ctx.R.phase === 'hunt' && a && b ? hunt.preferWithin : 0;
  let made = squad(i,count,TUNE.trickleFar,first,0,near);
  if (!made && a && b) made = squad(1-i,count,TUNE.trickleFar,first,0,near);
  // 満員時も後で一気に湧かないようにする
  acc -= count; remaining -= count; want = 0;
}

function grid() {
  if (gw !== F.W || gh !== F.H) { gw = F.W; gh = F.H; head = new Int32Array(gw * gh); next = new Int32Array(CAP + 32); }   // ボスは 上限を こえて 出せる 分だけ 余分に
  if(next.length<L.length)next=new Int32Array(L.length+32);
  head.fill(-1); rmax = 0;
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (e.fall) continue; if (e.d.r > rmax) rmax = e.d.r;
    const ix = Math.floor(e.x + gw / 2), iz = Math.floor(e.z + gh / 2);
    if (ix < 0 || iz < 0 || ix >= gw || iz >= gh) continue;
    const c = iz * gw + ix; next[i] = head[c]; head[c] = i;
  }
}
// x,z から 半径 r の 敵を ひとつずつ（fn が true を 返したら やめる）。敵の 半径も 足して 見るので、マスの はんいも いちばん 大きい 半径 ぶん 広げる
export function foesNear(x, z, r, fn) {
  if (!head) return;
  const R = r + rmax;
  const x0 = Math.max(0, Math.floor(x - R + gw / 2)), x1 = Math.min(gw - 1, Math.floor(x + R + gw / 2));
  const z0 = Math.max(0, Math.floor(z - R + gh / 2)), z1 = Math.min(gh - 1, Math.floor(z + R + gh / 2));
  for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
    for (let i = head[iz * gw + ix]; i >= 0; i = next[i]) {
      const e = L[i]; if (!e || e.hp <= 0 || e.drop > 0) continue;
      const dx = e.x - x, dz = e.z - z, reach = r + e.d.r;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      const dd = Math.hypot(dx, dz); if (dd <= reach && fn(e, dd)) return;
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
  if (e.hp <= 0 || (e.run && !ctx.puppet && escaping(e))) return false;
  // 写しでは手応えだけ先に出す。撃破・報酬・連鎖は進行役の返事で一度だけ。
  const wait = ctx.onHit && src !== 'mate' && ctx.onHit(e, dmg, kx, kz, src, meta);
  if (wait === 'offline') return false;
  if (wait) dmg = Math.max(0, e.hp - e.max * 1e-6);
  if(e.box && dmg>=e.hp && surprise(e))return false;
  const kb = e.d.boss ? .12 : 1;   // ボスは ほとんど はじかれない
  e.hp -= dmg; e.fl = src==='mate' ? .3 : 1; e.kx += kx * kb; e.kz += kz * kb; if (e.pk) e.pk.aggro = true;
  if (e.hp > 0) { e.st = 1; if(src!=='mate') sfx('hit'); return false; }   // よろめく
  // 進行役の交代で通信の撃破番号は振り直される。交代直前に受け取った
  // 同じ界主の戦果は、冒険内の出現ロールと種類で二重計上を防ぐ。
  if (ctx.pair && e.big?.boss) {
    const R = ctx.R, key = (e.lv ?? R.roll) + ':' + e.k;
    const credited = R.creditedBoss ??= new Set();
    if (credited.has(key)) {
      e.dead = -1; e.ko = src;
      ctx.bigs = ctx.bigs.filter(o => o !== e);
      if (R.phase === 'boss') R.bossDown = true;
      return true;
    }
    credited.add(key);
  }
  if(src!=='mate' || e.d.loot) finishStart(e,meta,kx,kz);
  if(src!=='mate' && !e.d.loot && close(e)) scatter(e,kx,kz);
  e.dead = 0; e.vx = e.vz = 0; e.mode = 'walk'; e.ko = src;   // たおれる 動き（game/foelook.js）→ 最後に 淡い つぶで 消える
  if (e.d.spell === 'raise') for (const o of L) if (o.master === e) dismiss(o);
  if(src!=='mate') sfx('kill');
  ctx.kills++; ctx.onKill && ctx.onKill(e, src, meta);
  return true;
}

// 術者と一緒に消える骨兵は撃破・素材に数えない
export function dismiss(e) {
  if (e.hp <= 0) return;
  e.hp = 0; e.dead = 0; e.drop = e.y = 0; e.mode = 'walk';
}

// 片側が くずれた：そこの 敵は いっしょに 落ちる（落とし物なし）
export function fallSide(i, falling) {
  // 写しは補間中の座標で再判定しない。全件再取得のときは後続の敵一覧に任せる。
  const ids = falling ? new Set(falling) : null;
  for (const e of L) {
    if (ids ? e.fall || !ids.has(e.id) : sideOf(e.x, e.z) !== i) continue;
    e.fall = true; e.vy = 0;
  }
  for (const s of SH) if (sideOf(s.x, s.z) === i) s.t = 99;
}

function think(e, dt, P, sight) {
  if (e.d.act === 'idle') return runChest(e,dt,P);
  const d = e.d, dx = P.pos.x - e.x, dz = P.pos.z - e.z, dist = Math.hypot(dx, dz) || 1, ux = dx / dist, uz = dz / dist;
  const sp = d.spd * TUNE.enemySpd * (e.slw > ctx.t ? .55 : 1), alive = !P.down;   // slw：網に かかった（game/combat.js の lob）
  let tx = 0, tz = 0;
  const pk = e.pk;
  if (e.frz > 0 || e.stg > ctx.t) { e.vx = e.vz = 0; if (e.mode !== 'walk') { e.mode = 'walk'; e.cd = d.cd || (d.atk && d.atk.cd) || 1; } return; }   // こおった：動かない・当たらない（予備動作も 止まる）
  if (pk && !pk.aggro && alive && dist < sight) pk.aggro = true;   // 1体が 気づけば 群れごと
  if (pk && !pk.aggro) {   // 気づくまで 各自の持ち場の まわりを うろうろ
    e.mt -= dt;
    if (e.mt <= 0) { const a = Math.random() * Math.PI * 2, r = Math.random() * TUNE.roamR; e.mt = 1.2 + Math.random() * 2.2; e.dx = e.wx + Math.cos(a) * r; e.dz = e.wz + Math.sin(a) * r; }
    const wx = e.dx - e.x, wz = e.dz - e.z, wl = Math.hypot(wx, wz);
    if (wl > .25) { tx = wx / wl * sp * .35; tz = wz / wl * sp * .35; }
    else if (d.quirk && e.q <= 0 && (e.qT -= dt) <= 0 && close(e, 12)) { e.q = 1; e.qT = 2.5 + Math.random() * 4; }   // 待機の しぐさ（近くの 敵だけ）
    const k = Math.min(1, dt * 4); e.vx += (tx - e.vx) * k; e.vz += (tz - e.vz) * k;
    return;
  }
  if (d.act === 'cast') {
    e.vx = e.vz = 0;
    cast(e,dt,P,dist,ux,uz,L,spawnFoe,volley);
    return;
  }
  // 共鳴の中ボスは後半、次の技を早める。予備動作・攻撃・硬直の長さは変えない。
  const cooldown = e.big?.reso && e.hp <= e.max * RARE.resoRush ? dt / RARE.restRate : dt;
  if (d.call && alive && e.mode === 'walk') callMates(e, d, dt);
  if (d.act === 'chase') {
    if (d.atk && e.mode !== 'walk') { const v = stepAttack(e, d, dt, P); tx = v.x; tz = v.z; }   // 予備動作 → 攻撃 → もどり（game/foeact.js）
    else if (alive) { tx = ux * sp; tz = uz * sp; if (d.atk) { e.cd -= cooldown; if (tryAttack(e, d, P, dist, ux, uz)) { tx = tz = 0; } } }
  }
  else if (d.act === 'shoot') {
    if (alive) {
      if (dist > d.range) { tx = ux * sp; tz = uz * sp; }
      else if (dist < d.range * .55) { tx = -ux * sp; tz = -uz * sp; }
      else { tx = -uz * sp * .4; tz = ux * sp * .4; }
      e.cd -= cooldown;
      if (e.cd <= 0 && dist < d.range + 1.5) { e.cd = d.shotCd * (.8 + Math.random() * .4); volley(e, d, ux, uz); e.shotAt = e.t; e.fl = .6; sfx('shot'); }
    }
  } else if (d.act === 'charge') {
    e.mt -= dt; e.cd -= dt;
    if (e.mode === 'walk') { if (alive) { tx = ux * sp; tz = uz * sp; } if (alive && dist < d.near && e.cd <= 0) { e.mode = 'wind'; e.mt = e.mw = d.windup * TUNE.foeWind; e.dx = ux; e.dz = uz; e.ry = Math.atan2(ux, uz); } }
    else if (e.mode === 'wind') { e.fl = .18 + .18 * Math.sin(e.mt * 30); stomp(e, dt); if (e.mt <= 0) { e.mode = 'dash'; e.mt = e.mw = d.dashT; if (close(e)) snd('whoosh'); } }   // 前足を 踏み鳴らして 向きを 見せる
    else if (e.mode === 'dash') { tx = e.dx * d.dash; tz = e.dz * d.dash; if (e.mt <= 0) { if (d.slamEnd) { e.mode = 'rear'; e.mt = e.mw = d.rearT || .6; tx = tz = e.vx = e.vz = 0; e.ax = e.x; e.az = e.z; warnFx(e.ax, e.az, d.slamEnd, e.mw); } else { e.mode = 'walk'; e.cd = d.cd; } } }
    // 大きな 突進の おわり：その 場で 止まって 前足を 上げ、足もとの 輪が 広がりきってから 踏み下ろす → 鼻を ふる すき（指南書 38 の 予備動作・12/16）
    // 当たりと 衝撃の 輪は 予告を 出した 所（e.ax・e.az）
    else if (e.mode === 'rear') { if (e.mt <= 0) { slamAt(e, d, e.ax ?? e.x, e.az ?? e.z, d.slamEnd, d.dmg); e.mode = 'sniff'; e.mt = e.mw = d.sniffT || .6; } }
    else if (e.mode === 'sniff') { if (e.mt <= 0) { e.mode = 'walk'; e.cd = d.cd; } }
  }
  const k = e.mode === 'dash' || e.mode === 'hit' || e.mode === 'rear' ? 1 : Math.min(1, dt * 6);   // 踏み下ろしの 構えは すべらない
  e.vx += (tx - e.vx) * k; e.vz += (tz - e.vz) * k;
  // ぶつかって 当たるのは 突進の ときだけ（予備動作の ない 敵は ふれると 当たる）
  if (alive && dist < d.r + .35 && (e.mode === 'dash' || (!d.atk && d.act === 'chase'))) harm(P, d.dmg * e.pow * TUNE.enemyDmg, d.name, e.mode==='dash'?'突進':'接触', e.x, e.z, d.r + .05);
}

// 撃つ：ふつうは 1発。fan：扇に 何発（ボス）・nova：every 回に 1回 まわり ぜんぶへ ゆっくりの 輪（n 発・spd 速さ）＝すきまを ぬける
function volley(e, d, ux, uz) { const from = SH.length; fire(e, d, ux, uz); if (ctx.onShots) ctx.onShots(SH, from); }   // ペア：撃った 弾を 相手へ 知らせる
export const addShot = s => SH.push(s);
function fire(e, d, ux, uz) {
  const n = d.fan || 1, a0 = Math.atan2(ux, uz), dmg = d.dmg * e.pow;
  for (let k = 0; k < n; k++) { const a = a0 + (k - (n - 1) / 2) * (d.fanA || .3); SH.push({ shooter:e.d.name, x: e.x, z: e.z, vx: Math.sin(a) * d.shotSpd, vz: Math.cos(a) * d.shotSpd, t: 0, dmg }); }
  const N = d.nova; if (!N || (e.sn = (e.sn || 0) + 1) % N.every) return;
  const o = Math.random() * 6.28; for (let k = 0; k < N.n; k++) { const a = o + k / N.n * 6.28; SH.push({ shooter:e.d.name, x: e.x, z: e.z, vx: Math.sin(a) * N.spd, vz: Math.cos(a) * N.spd, t: 0, dmg }); }
  ring(e.x, e.z, .3, 2.2, .45, N.col || 0xffd0a0, .7); if (close(e)) snd('slam', .2);
}
// なかまを 呼ぶ（call：id を n 体・cd 秒ごと・いっしょに いるのは max 体まで）。呼ぶ 前に 光って 知らせる
function callMates(e, d, dt) {
  const C = d.call; if ((e.callT = (e.callT ?? C.cd * .5) - dt) > 0) { if (e.callT < .6) e.fl = .5; return; }
  e.callT = C.cd; let live = 0; for (const o of L) if (o.by === e && o.hp > 0) live++;
  for (let k = 0; k < C.n && live < C.max; k++, live++) { const a = Math.random() * 6.28, x = e.x + Math.cos(a) * 1.6, z = e.z + Math.sin(a) * 1.6; if (!free(x, z, .2)) continue; const m = spawnFoe(C.id, e.dim, x, z, null, k * .08, true); if (m) m.by = e; }
  ring(e.x, e.z, .3, 2, .5, 0xb8e88a, .7); if (close(e)) snd('poof', .1);
}
// ぶつからないように 少し はなす
function spread(e, i) {
  if (e.d.act === 'idle') return;
  foesNear(e.x, e.z, .9, (o, d) => {
    if (o === e) return false;
    const dx = e.x - o.x, dz = e.z - o.z, m = e.d.r + o.d.r;
    if (d > 0 && d < m) { const p = (m - d) * .5 / d; e.kx += dx * p * 3; e.kz += dz * p * 3; }
    else if (d === 0) e.kx += (i % 2 ? 1 : -1) * .3;
    return false;
  });
}
export function updFoes(dt) {
  const P = ctx.P, sight = TUNE.aggro + (TUNE.openingSight[ctx.R?.roll] ?? 0), G = ctx.puppet;   // G：ペアの 写しの 側（動きは ホストから 届く）
  if (returning()) {
    if (L.length || SH.length) clearFoes();
    drawFoes();
    return;
  }
  const pace=ctx.fest?.active.sandClock?CHEST.slow:1;
  if (!G && !ctx.R?.lesson?.waves) trickle(dt); grid();
  for (let i = L.length - 1; i >= 0; i--) {
    const e = L[i]; e.t += dt; e.fl = Math.max(0, e.fl - dt * 6); e.st = Math.max(0, e.st - dt * 5); e.q = Math.max(0, e.q - dt * 1.6);
    if (e.master && (e.master.fall || e.master.hp <= 0)) dismiss(e);
    if (e.hp <= 0) {   // たおれる 動き → 淡い つぶで 消える
      if (e.dead < 0 || e.fall) { L[i] = L[L.length - 1]; L.pop(); continue; }
      e.dead += dt / DIE_SEC(e.d); e.x += e.kx * dt * .5; e.z += e.kz * dt * .5; e.kx *= .9; e.kz *= .9;
      if (e.ko!=='mate' && e.d.die === 'crumble' && e.dead < .15 && (e.cr = (e.cr || 0) + 1) < 3) burst(e.x, .8, e.z, e.pal.c || 0x9fd8f2, 5, 2.5, .16, .6);
      if (e.dead >= 1) {
        if(e.ko!=='mate' && close(e,9)) { burst(e.x,.35,e.z,0xf6f2e8,3,1.6,.12,.24); snd('poof',.05); }
        L[i] = L[L.length - 1]; L.pop();
      }
      continue;
    }
    if (e.fall) { e.vy -= 22 * dt; e.y += e.vy * dt; if (e.y < -30) { L[i] = L[L.length - 1]; L.pop(); } continue; }
    if (e.drop > 0) { e.drop -= dt; e.y = Math.max(0, e.drop / .45) ** 2 * 6; continue; }
    if (G) { G(e, dt); continue; }
    if (!free(e.x, e.z, .05) && !e.d.boss) { e.fall = true; continue; }   // 足もとが ない（くずれた 側へ はみ出た）・ボスは 落ちない
    if (e.frz > 0) e.frz -= dt;
    if (e.psn > 0) { e.psn -= dt; if ((e.psnT -= dt) <= 0) { e.psnT = .5; ctx.onDot && ctx.onDot(e); if (e.hp <= 0) continue; } }
    if (e.brn > 0) { e.brn -= dt; if ((e.brnT -= dt) <= 0) { e.brnT = .5; ctx.onBurn && ctx.onBurn(e); if (e.hp <= 0) continue; } }   // 燃焼（game/proc.js の burn）
    think(e, e.d.loot?dt:dt*pace, ctx.aim ? ctx.aim(e) : P, sight); spread(e, i);
    const rate=e.d.loot?1:pace, mx = (e.vx*rate + e.kx) * dt, mz = (e.vz*rate + e.kz) * dt, r = Math.min(.3, e.d.r * .7);
    if (free(e.x + mx, e.z, r)) e.x += mx; else if (e.mode === 'dash') e.mt = 0;
    if (free(e.x, e.z + mz, r)) e.z += mz; else if (e.mode === 'dash') e.mt = 0;
    e.kx *= Math.max(0, 1 - dt * 8); e.kz *= Math.max(0, 1 - dt * 8);
    if (e.d.act !== 'cast' && (e.mode === 'walk' || e.mode === 'dash') && Math.hypot(e.vx, e.vz) > .2) e.ry = Math.atan2(e.vx, e.vz);   // 予備動作と 攻撃の あいだは 向きを かえない
    e.y = 0;
  }
  // 敵の 弾
  for (let i = SH.length - 1; i >= 0; i--) {
    const s = SH[i]; s.t += dt*pace; s.x += s.vx * dt*pace; s.z += s.vz * dt*pace;
    let gone = s.t > 4 || !flyAt(s.x, s.z);
    if (!gone && !P.down && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < .45) { harm(P, s.dmg * TUNE.enemyDmg, s.shooter, '飛び道具'); gone = true; }
    if (gone) { SH[i] = SH[SH.length - 1]; SH.pop(); }
  }
  grid();   // 消えた 敵の 所に うつした 敵も、動いた 後の 場所で さがせるように（同じ こまの 攻撃が 見うしなわない）
  drawFoes();
}

// こおった・毒の 色（目 e・光る 目 g は そのまま）
const FRZ = new Map(), PSN = new Map(), BRN = new Map();
const tint = (c, k, R, G, B) => { const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255; return (Math.round(r * (1 - k) + R * k) << 16) | (Math.round(g * (1 - k) + G * k) << 8) | Math.round(b * (1 - k) + B * k); };
function tinted(M, p, k, R, G, B) {
  let q = M.get(p); if (q) return q;
  q = {}; for (const n in p) q[n] = n === 'e' || n === 'g' ? p[n] : tint(p[n], k, R, G, B); M.set(p, q); return q;
}
const frzPal = p => tinted(FRZ, p, .6, 190, 230, 245), psnPal = p => tinted(PSN, p, .45, 120, 200, 90), brnPal = p => tinted(BRN, p, .42, 255, 140, 60);

const FROZEN = { f: 0, y: 0, sx: 1.04, sy: 1.04, rx: 0, rz: 0, ry: 0, oz: 0 };
const ST = { t: 0, mv: false, mode: 'walk', k: 0, alt: false, q: 0, st: 0, dead: null, seed: 0 };
export function drawFoes() {
  beginFinales();beginRigs();
  batch.begin(L.length); chests.length=0; chestEdges?.begin();
  for (const e of L) {
    if (e.d.boss) { drawRig(ctx.scene,e,ctx.P); continue; }
    if(e.hp<=0&&finale(e))continue;
    const fz = e.frz > 0 && e.hp > 0, d = e.d;
    let m = FROZEN,flight=0;
    if (!fz) {   // こま・はずむ・飛ぶ・しぐさ・予備動作・攻撃・よろめき・たおれ方（game/foelook.js）
      const aim = d.act === 'shoot' && e.cd < .4 && e.pk && e.pk.aggro;
      ST.t = e.t; ST.mv = e.drop <= 0 && Math.hypot(e.vx, e.vz) > .3; ST.mode = aim ? 'wind' : e.mode; ST.k = aim ? 1 - e.cd / .4 : 1 - e.mt / (e.mw || 1);
      ST.alt = e.alt; ST.q = e.q; ST.st = e.st; ST.dead = e.hp <= 0 ? Math.min(1, e.dead) : null; ST.seed = e.seed;
      m = foeMotion(d, ST);flight=launchPose(e,m);
    }
    if(e.run && !fz)m.y+=Math.abs(Math.sin(e.t*11))*.3;
    const ry = e.ry + m.ry, ox = Math.sin(e.ry) * m.oz, oz = Math.cos(e.ry) * m.oz;
    if (d.loot && e.hp>0 && !e.fall) {
      chests.push(e);
      chestEdges??=makeEdges(foeParts(d),'YXZ');
      chestEdges.at(e.x,e.z).put(e.x+ox,e.y+m.y,e.z+oz,ry,m.sx,m.sy,m.sx,null,0,m.rx,m.rz,m.f);
    }
    batch.put(d, e.x + (e.fx||0) + ox+(flight?Math.sin(e.launchDir)*flight:0), e.y + m.y, e.z + (e.fz||0) + oz+(flight?Math.cos(e.launchDir)*flight:0), ry, m.sx*(e.fs||1), m.sy*(e.fq||1), fz ? frzPal(e.pal) : e.brn > 0 ? brnPal(e.pal) : e.psn > 0 ? psnPal(e.pal) : e.pal, e.hp <= 0 ? Math.max(e.fl*.85, Math.min(.85, e.dead * 1.2)) : e.fl * .8, e.fall ? e.vy * -.05 : m.rx, m.rz, m.f, e);
  }
  endFinales();batch.end();chestEdges?.end();
  endRigs();
  shotSw.begin();
  for (const s of SH) shotSw.put(s.x, .55, s.z, Math.atan2(s.vx, s.vz), 1, 1, 1, null, 0, 0, s.t * 8);
  shotSw.end();
}
export const foeCount = () => L.length;
