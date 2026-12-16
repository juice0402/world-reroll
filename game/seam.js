// 左右の さかいの 光る 線（金色・ガタガタの さかいに そって）。島の 上だけ・片側が くずれて いる あいだは 消す・くずれる 警告の ときは 赤みに
import { T, BOX } from '../engine/core.js';
import { F, sideState } from './field.js';
import { ctx } from './state.js';
import { TUNE } from './data/tune.js';
import { seamBloom } from './seamBloom.js';

const M = new T.Matrix4(), P = new T.Vector3(), S = new T.Vector3(), Q = new T.Quaternion(), GOLD = new T.Color(0xffe2a0), RED = new T.Color(0xff8a6a), C = new T.Color();
let core = null, glow = null, built = null;
const mat = (op) => new T.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending });

export function makeSeam() {
  core = new T.InstancedMesh(BOX, mat(.95), 260); glow = new T.InstancedMesh(BOX, mat(.32), 260);
  for (const m of [core, glow]) { m.frustumCulled = false; m.count = 0; m.renderOrder = 4; ctx.scene.add(m); }
}
// さかいが かわったら 作りなおす
function build() {
  built = F.split; const W = F.W, H = F.H, sp = F.split, L = F.sides[0], R = F.sides[1];
  const on = iz => iz >= 0 && iz < H && L && R && (L.blocked[iz * W + sp[iz] - 1] !== 2 || R.blocked[iz * W + sp[iz]] !== 2);
  const segs = [];
  for (let iz = 0; iz < H; iz++) {
    if (!on(iz)) continue;
    const x = sp[iz] - W / 2, z = iz - H / 2;
    segs.push([x, z + .5, 0, 1]);   // 縦（z に そって）
    if (iz + 1 < H && on(iz + 1) && sp[iz + 1] !== sp[iz]) { const x2 = sp[iz + 1] - W / 2; segs.push([(x + x2) / 2, z + 1, Math.abs(x2 - x), 0]); }   // 段（x に そって）
  }
  let k = 0;
  for (const [x, z, lx, lz] of segs) {
    P.set(x, .13, z);
    S.set(lx ? lx + .06 : .06, .03, lz ? lz + .06 : .06); M.compose(P, Q, S); core.setMatrixAt(k, M);
    S.set(lx ? lx + .4 : .4, .01, lz ? lz + .4 : .4); M.compose(P, Q, S); glow.setMatrixAt(k, M);
    k++;
  }
  core.count = glow.count = k; core.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
}

export function updSeam() {
  if (!core) return;
  seamBloom();
  if (built !== F.split && F.sides[0] && F.sides[1]) build();
  const a = sideState(0), b = sideState(1), ok = s => s === 'ok' || s === 'warn';
  const vis = TUNE.seamLine > 0 && ok(a) && ok(b); core.visible = glow.visible = vis; if (!vis) return;   // 12/15 しょーくん「光の 境界線 消して」→ ふだんは 出さない（調整パネル seamLine で もどせる）
  const warn = a === 'warn' || b === 'warn', p = .5 + .5 * Math.sin(ctx.t * (warn ? 9 : 2.2));
  C.copy(GOLD).lerp(RED, warn ? .7 : 0);
  core.material.color.copy(C); glow.material.color.copy(C);
  core.material.opacity = .7 + .25 * p; glow.material.opacity = .2 + .18 * p;
}
