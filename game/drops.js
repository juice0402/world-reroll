import { GROW } from './data/tree/tune.js';
// 落とし物（素材）：たおすと ぽんと 出る → 近づくと すいよせて ひろう。床が くずれると いっしょに なくなる
// ふつうの 素材は お知らせなし。めずらしい 素材だけ 下に 1行
// ペア（game/net/loot.js）：落とし物は 計算する 側だけが 決める（写しの 側＝ctx.puppet は 出さず、届いた 物を addDrop で）。
//   出た ctx.onDrop・拾いはじめた ctx.onGrab・相手が 拾った grab（d.to＝相手へ 飛ぶ）
import { difficulty } from './difficulty.js';
import { createSwarm } from '../engine/swarm.js';
import { TUNE, FEST } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { LOOT, SHAPE } from './data/battleLoot.js';
import { ring } from './fx3d.js';
import { sideOf } from './field.js';
import { burst } from './bits.js';
import { sfx } from './sound.js';
import { ctx } from './state.js';

const CAP = 360, L = [];
export const drops = L;
const sw = {};
let groups;
export function makeDrops() {
  for (const [key, parts] of Object.entries(LOOT)) {
    sw[key] = createSwarm(ctx.scene, parts, CAP, { shadow: false, mat: { emissive: key === 'glint' ? 0xffcb71 : 0x191919 } });
  }
  groups = Object.values(sw);
}
export function clearDrops() { L.length = 0; }
const put = d => { L.push(d); ctx.onDrop && ctx.onDrop(d); };
// ペアの拾得は吸い寄せ開始で確定。演出の終了・床崩壊・満杯による押し出しで再加算しない。
const common=new Set(Object.values(DIMS).map(dim=>dim.drop?.id).filter(Boolean));
export function credit(d) {
  if (d.credited) return;
  ctx.bag[d.it.id] = (ctx.bag[d.it.id] || 0) + d.amount;
  // 個人の袋にだけ加算。共有するドロップ量や乱数は変えない。
  const b=ctx.B;
  if(b?.flags?.harvest && common.has(d.it.id)){
    b.gathered=(b.gathered||0)+1;
    if(b.gathered%GROW.harvest===0)ctx.bag[d.it.id]++;
  }
  d.credited = true;
}
function attract(d, to) {
  d.mag = true; d.t = 0; d.to = to;
  if (d.id && ctx.onGrab) credit(d);
}
// 演出だけ残っている枠は、同期で届いた本物の落とし物にゆずる。
function freeSlot() {
  if (L.length < CAP) return true;
  const i = L.findIndex(d => d.credited || d.fall);
  if (i < 0) return false;
  L[i] = L[L.length - 1]; L.pop(); return true;
}
export function addDrop(o) {
  if (!freeSlot()) { credit(o); return false; }   // 場所が ない ときは そのまま 持ち物へ（false を 返す）
  L.push({ y: .5, vy: 4.5, t: 0, mag: false, fall: false, pal: { a: o.it.c, w: 0xffffff }, ...o }); return true;
}
export function grab(d, to) {
  if (d.fall) credit(d);   // 床崩壊より遅れて届いた拾得
  else if (!d.mag) attract(d, to);
}

// 数の 上限：ふつうの 落とし物は あきらめる・決まった 物（ボスの 素材・宝箱）は いちばん 古い ふつうの 物を 拾った ことに して 場所を あける
function room(it, amount) {
  if (L.length < CAP || (ctx.onDrop && freeSlot())) return true; if (!it) return false;
  const i = L.findIndex(d => !d.rare && !d.fall);
  if (i < 0) { ctx.bag[it.id] = (ctx.bag[it.id] || 0) + amount; share({ it, amount, rare: true, x: ctx.P.pos.x, z: ctx.P.pos.z, vx: 0, vz: 0 }); return false; }   // 場所が ない ときは そのまま 持ち物へ
  const d = L[i]; credit(d); ctx.onGrab && ctx.onGrab(d); L[i] = L[L.length - 1]; L.pop(); return true;
}
// 地面に 出さずに 持ち物へ 入れた 物も、ペアの 相手に 同じ 物が 入る ように 知らせる（出た＋拾った）
function share(d) { if (ctx.onDrop) { ctx.onDrop(d); ctx.onGrab && ctx.onGrab(d); }
}
// 端数だけを確率で切り上げる。落ちた後のロール変更で数量を変えない
const units = m => Number.isInteger(m) ? m : Math.floor(m + ctx.rnd());
export function spawnDrop(x, z, dim, force, level = difficulty(ctx.R?.roll || 0)) {
  const D = DIMS[dim]; if (!D || ctx.puppet) return;
  if (L.length >= CAP && !force) return;
  const rare = force === 'rare' || (!force && ctx.rnd() < TUNE.rareRate * (ctx.fest?.active.lucky ? FEST.lucky : 1) * (D.rareMul || 1) * level.rare);   // 宝石の楽園は めずらしい 素材が よく 出る
  if (!rare && !force && ctx.rnd() > TUNE.dropRate) return;
  const it = rare ? D.rare : D.drop, a = ctx.rnd() * 6.28, v = 1 + ctx.rnd() * 1.4;
  const amount = (rare ? 1 : units(level.materials)) * (!force && ctx.fest?.active.harvest ? FEST.harvest : 1);
  if (!room(force ? it : null, amount)) return;
  put({ x, z, y: .5, vy: 4.5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, it, rare, amount, t: 0, mag: false, fall: false, pal: { a: it.c, w: 0xffffff } });
}

// 決まった 物を 落とす（ボスの 固有の 素材など・it：{ id, c }）
export function spawnItem(x, z, it, rare = true, multiplier = 1) {
  if (ctx.puppet) return;
  const amount = units(multiplier);
  if (!room(it, amount)) return; const a = ctx.rnd() * 6.28, v = 1 + ctx.rnd() * 1.4;
  put({ x, z, y: .5, vy: 5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, it, rare, amount, t: 0, mag: false, fall: false, pal: { a: it.c, w: 0xffffff } });
}
export function fallDrops(i) { for (const d of L) if (!d.credited && sideOf(d.x, d.z) === i) d.fall = true; }

export function updDrops(dt) {
  const P = ctx.P;
  for (let i = L.length - 1; i >= 0; i--) {
    const d = L[i]; d.t += dt;
    if (d.fall) { d.vy -= 22 * dt; d.y += d.vy * dt; if (d.y < -30) { L[i] = L[L.length - 1]; L.pop(); continue; } }
    else if (d.mag) {
      const T = d.to && d.to.on ? d.to : P, dx = T.pos.x - d.x, dz = T.pos.z - d.z, dist = Math.max(.001, Math.hypot(dx, dz)), v = 6 + d.t * 10;   // d.to：ペアの 相手が 拾った
      d.x += dx / dist * Math.min(dist, v * dt); d.z += dz / dist * Math.min(dist, v * dt); d.y += (.6 + Math.sin(Math.min(1, d.t * 4) * Math.PI) * .55 - d.y) * Math.min(1, dt * 10);
      if (dist < .45) { take(d); L[i] = L[L.length - 1]; L.pop(); continue; }
    } else {
      if (d.vy !== 0 || d.y > .3) { d.vy -= 18 * dt; d.y += d.vy * dt; d.x += d.vx * dt; d.z += d.vz * dt; if (d.y <= .3 && d.vy < 0) { d.y = .3; d.vy = 0; } }
      if (!P.down && Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < TUNE.magnet + ctx.B.S.magnet && d.t > .25) { attract(d, null); ctx.onGrab && ctx.onGrab(d); }
    }
  }
}

// 影を落とさない素材だけ、追従・揺れ・画素合わせ後の視野で選ぶ。
// 箱の全頂点・希少素材の拡大・光の最大サイズを含め、端に光だけ残る場合も描く。
const radius = parts => Math.max(...parts.map(([w,h,d,x,y,z]) =>
  Math.hypot(Math.abs(x)+w/2, Math.abs(y)+h/2, Math.abs(z)+d/2)));
const normalR = Math.max(...Object.values(LOOT).map(radius));
const rareR = Math.max(normalR*1.38, Math.hypot(.14,.57) + radius(LOOT.glint)*(.72+.36));
export function drawDrops(cam) {
  if (!groups) return;
  for (const group of groups) group.begin();
  const a = cam.matrixWorldInverse.elements;
  for (let i = L.length - 1; i >= 0; i--) {
    const d = L[i], r = d.rare ? rareR : normalR;
    const rest = !d.fall && !d.mag && !d.vy, phase = ctx.t * 3 + d.vx * 5;
    const s = d.rare ? 1.38 : 1, y = d.y + (rest ? .12 + Math.sin(phase) * .055 : 0);
    const u = a[0]*d.x + a[4]*y + a[8]*d.z + a[12];
    if (u+r < cam.left || u-r > cam.right) continue;
    const v = a[1]*d.x + a[5]*y + a[9]*d.z + a[13];
    if (v+r < cam.bottom || v-r > cam.top) continue;
    const shape = SHAPE[d.it.id] || 'relic';
    sw[shape].put(d.x, y, d.z, phase * .36, s, s, s, d.pal, d.rare ? .13 + .1 * Math.sin(phase) : 0, .22, .31);
    if (rest && d.rare) {
      const sparkle = .72 + .36 * Math.cos(phase * 2);
      sw.glint.put(d.x + .14, y + .57, d.z, 0, sparkle, sparkle, sparkle);
    }
  }
  for (const group of groups) group.end();
}

function take(d) {
  credit(d);
  if (d.rare) { sfx('rare'); ring(d.x, d.z, .22, 1.15, .32, 0xffe7a0, .8); burst(d.x, .7, d.z, d.it.c, 10, 3, .12, .6); ctx.onRare && ctx.onRare(d.it, d.amount); }
  else if (!d.to) sfx('pick');
}
export const dropCount = () => L.length;
