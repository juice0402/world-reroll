// ボクセルエンジン：まとめ描き（毎こま）
// bx() で置いた箱（色ごとの材料 mat を使う箱）を、材料の種類ごとの InstancedMesh 1つで描く → 描く回数がへる
// 箱そのものは残す（見えない材料にするだけ）ので、位置・回す・大きさ・見える見えない・タップの当たりは今までどおり動く
// まとめない箱：userData.live を付けた箱（材料を毎こま変える物）・あとで材料を入れかえた箱・mat 以外の材料の箱
// 軽くする（12/14）：
// ・まとめた箱は 描く カメラから 外す（layers を HIDE_LAYER に）→ three.js が 毎こま 見えない箱を 調べなくなる（影の 計算も）
//   タップの 当たり（Raycaster）は camera.js が すべての layers を 見る
// ・行列は 前と ちがう 所だけ 書いて、その はんいだけ GPU に 送る（動かない 島・建物は 送らない）
// ・新しい箱を さがす（scene を ぜんぶ 見る）のは、どこかに 物が 足された こま（add を 見はる）と SCAN こまに 1回だけ
// ・scene の 行列は ここで 1回だけ 計算する（matrixWorldAutoUpdate を 切る＝render で もう1回 計算しない）
import { T, BOX, MAT_INFO } from './core.js';

const HIDE = new T.MeshBasicMaterial({ visible: false });
const ZERO = new T.Matrix4().makeScale(0, 0, 0).elements;
const GONE = 90;   // はずされたまま これだけ こまが たったら、まとめから外す（材料をもとにもどす）
const SCAN = 30;   // 物が 足されなくても この こまに 1回は さがす（材料の 入れかえ など）
let added = true;
const add0 = T.Object3D.prototype.add;
T.Object3D.prototype.add = function (...a) { added = true; return add0.apply(this, a); };   // attach も add を 通る
export const HIDE_LAYER = 31;

export function createVoxBatch(scene) {
  const pools = new Map(), list = [];
  let fresh = false, scan = 0;
  scene.matrixWorldAutoUpdate = false;   // sync() が 描く前に 計算する

  function pool(m) {
    const info = MAT_INFO.get(m.material), key = info.key + '|' + (m.castShadow ? 1 : 0);
    let p = pools.get(key);
    if (!p) {
      const mt = new T.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: .85, metalness: 0 }, info.o || {}));
      p = { mt, cast: m.castShadow, im: null, cap: 0, n: 0, free: [], lo: 1e9, hi: -1 }; grow(p, 64); pools.set(key, p);
    }
    return p;
  }
  function grow(p, cap) {
    const im = new T.InstancedMesh(BOX, p.mt, cap), old = p.im;
    im.castShadow = p.cast; im.receiveShadow = true; im.frustumCulled = false;
    for (let i = 0; i < cap; i++) im.instanceMatrix.array.set(ZERO, i * 16);
    im.setColorAt(0, new T.Color(1, 1, 1));
    if (old) { im.instanceMatrix.array.set(old.instanceMatrix.array); im.instanceColor.array.set(old.instanceColor.array); scene.remove(old); old.dispose(); }
    im.count = p.n; p.im = im; p.cap = cap; p.lo = 1e9; p.hi = -1; scene.add(im);   // 新しい箱は はじめに ぜんぶ 送られる
  }
  // 行列を 1つ 書く（前と 同じなら 書かない・ちがえば 送る はんいに 入れる）
  function put(p, i, src) {
    const a = p.im.instanceMatrix.array, o = i * 16;
    for (let j = 0; j < 16; j++) {
      if (a[o + j] !== Math.fround(src[j])) {
        a.set(src, o);
        if (i < p.lo) p.lo = i;
        if (i > p.hi) p.hi = i;
        return;
      }
    }
  }
  function stamp(m) {
    const p = pool(m); let i = p.free.pop();
    if (i === undefined) { if (p.n >= p.cap) grow(p, p.cap * 2); i = p.n++; p.im.count = p.n; }
    p.im.setColorAt(i, m.material.color);
    list.push({ m, p, i, orig: m.material, lay: m.layers.mask, gone: 0 }); m.material = HIDE; m.layers.set(HIDE_LAYER); m.userData.vb = true; fresh = true;
  }
  function drop(k) {
    const e = list[k]; put(e.p, e.i, ZERO); e.p.free.push(e.i);
    if (e.m.material === HIDE) e.m.material = e.orig;
    e.m.layers.mask = e.lay; e.m.userData.vb = false; added = true; list[k] = list[list.length - 1]; list.pop();
  }
  function look(o) {
    if (o.isMesh && !o.isInstancedMesh && !o.userData.vb && !o.userData.live && o.geometry === BOX && MAT_INFO.has(o.material)) stamp(o);
  }

  // 毎こま、描く前に呼ぶ
  function sync() {
    scene.updateMatrixWorld();
    if (added || --scan <= 0) { added = false; scan = SCAN; scene.traverse(look); }
    for (let k = list.length - 1; k >= 0; k--) {
      const e = list[k], m = e.m;
      if (m.material !== HIDE || m.userData.live) { drop(k); continue; }
      let on = true, att = false;
      for (let o = m; o; o = o.parent) { if (!o.visible) on = false; if (o === scene) att = true; }
      if (att) e.gone = 0; else if (++e.gone > GONE) { drop(k); continue; }
      put(e.p, e.i, att && on ? m.matrixWorld.elements : ZERO);
    }
    for (const p of pools.values()) {
      const at = p.im.instanceMatrix;
      if (p.hi >= p.lo) { at.clearUpdateRanges(); at.addUpdateRange(p.lo * 16, (p.hi - p.lo + 1) * 16); at.needsUpdate = true; p.lo = 1e9; p.hi = -1; }
      if (fresh && p.im.instanceColor) p.im.instanceColor.needsUpdate = true;
    }
    fresh = false;
  }
  return { sync, count: () => list.length, pools: () => pools.size };
}
