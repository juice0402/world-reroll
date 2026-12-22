// ボクセルエンジン：描く部品（レンダラー・光・海・箱・まとめ描き）
import * as T from '../assets/three.887e3381.js';
export { T };

export const BOX = new T.BoxGeometry(1, 1, 1);
const MC = new Map();
export const MAT_INFO = new WeakMap();   // mat() で作った材料 → { key, o }（まとめ描き voxbatch.js が使う）

// 色ごとの材料（同じ色は1つを使い回す）
export function mat(c, o) {
  const k = c + (o ? JSON.stringify(o) : '');
  let m = MC.get(k);
  if (!m) { m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o || {})); MC.set(k, m); MAT_INFO.set(m, { key: o ? JSON.stringify(o) : '', o }); }
  return m;
}

// 箱を1つ置く（w,h,d：大きさ x,y,z：まん中 c：色 o：材料の追加 sh：影を落とす）
export function bx(p, w, h, d, x, y, z, c, o, sh) {
  const m = new T.Mesh(BOX, mat(c, o));
  m.scale.set(w, h, d); m.position.set(x, y, z);
  m.castShadow = !!sh; m.receiveShadow = true;
  p.add(m); return m;
}

// 動かない箱をまとめて1回で描く（list の1行：[w,h,d,x,y,z,色]）
export function batch(list, parent) {
  const im = new T.InstancedMesh(BOX, mat(0xffffff, { roughness: .9 }), list.length);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), col = new T.Color();
  list.forEach((b, i) => {
    p.set(b[3], b[4], b[5]); s.set(b[0], b[1], b[2]); m4.compose(p, q, s);
    im.setMatrixAt(i, m4); col.setHex(b[6]); im.setColorAt(i, col);
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  parent.add(im); return im;
}

// タップで当てるための見えない箱
const pickMat = new T.MeshBasicMaterial({ visible: false });
export function pickBox(parent, w, h, d, x, y, z, data) {
  const m = new T.Mesh(BOX, pickMat);
  m.scale.set(w, h, d); m.position.set(x, y, z); m.userData.pick = data;
  parent.add(m); return m;
}

// 同じ種から同じ並びになる乱数
export function makeRnd(seed) {
  let s = seed || 1;
  const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  r.reset = v => { s = v || 1; };
  return r;
}

export const ease = x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export function bounce(x) {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375;
  return n * (x -= 2.625 / d) * x + .984375;
}

// 舞台：レンダラー・正射影カメラ・半球の光・太陽の影・海
export function createStage(el, o = {}) {
  const renderer = new T.WebGLRenderer({ antialias: o.antialias !== false });   // o.antialias false＝ふちの なめらかさを 切る（重さを くらべる とき）
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;   // r187 から PCFSoft はなくなった（もともと PCF で描いていた）
  el.appendChild(renderer.domElement);
  const sea = o.sea ?? 0x2a82c4;
  const scene = new T.Scene(); scene.background = new T.Color(sea);
  const cam = new T.OrthographicCamera(-5, 5, 5, -5, .1, 200);
  const hemi = new T.HemisphereLight(o.sky ?? 0xe4f3ff, o.ground ?? 0x6f9cc2, o.hemi ?? 1.4); scene.add(hemi);
  const sun = new T.DirectionalLight(o.sunColor ?? 0xfff0d6, o.sun ?? 2.1);
  sun.position.set(-7, 14, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  scene.add(sun); scene.add(sun.target);
  const seaMesh = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: sea, roughness: .55, metalness: 0 }));
  seaMesh.rotation.x = -Math.PI / 2; seaMesh.position.y = o.seaY ?? -.55; seaMesh.receiveShadow = true;
  scene.add(seaMesh);
  // 影をつける範囲（世界のまん中から半径 R）
  const shadowBox = R => {
    const sc = sun.shadow.camera;
    sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 60; sc.updateProjectionMatrix();
  };
  return { renderer, scene, cam, sun, hemi, seaMesh, shadowBox };
}
