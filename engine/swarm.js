// ボクセルエンジン：むれ描き（同じ形の物を たくさん。敵・弾・落とし物・かけら）（12/15 reroll で足した）
// parts：1体の形 [[w,h,d,x,y,z,色], …]。色は 0xRRGGBB か、色の表の名前（'a' など・put の pal から引く）
// 1行の 8つめ（あれば）は こま 0 か 1：put の fr と ちがう こまの 部品は 見せない（こま送りを 1つの むれで）
// cap：何体まで。毎こま begin() → 体の数だけ put(…) → end()。InstancedMesh 1つで描く＝描く回数は 1回
import { T, BOX } from './core.js';

const q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
const base = new T.Matrix4(), out = new T.Matrix4(), NONE = new T.Matrix4().makeScale(0, 0, 0), WHITE = new T.Color(1, 1, 1), tmp = new T.Color();
const CC = new Map();
const col = h => { let c = CC.get(h); if (!c) { c = new T.Color(h); CC.set(h, c); } return c; };

export function createSwarm(scene, parts, cap, o = {}) {
  const n = parts.length;
  const mt = new T.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: .8, metalness: 0 }, o.mat || {}));
  const im = new T.InstancedMesh(BOX, mt, cap * n);
  im.castShadow = o.shadow !== false; im.receiveShadow = !!o.receive; im.frustumCulled = false; im.count = 0;
  im.setColorAt(0, WHITE);
  const local = parts.map(b => new T.Matrix4().compose(new T.Vector3(b[3], b[4], b[5]), new T.Quaternion(), new T.Vector3(b[0], b[1], b[2])));
  scene.add(im);
  let k = 0;

  const S = { im, cap, n: () => k };
  S.begin = () => { k = 0; };
  // x,y,z：足もと ry：横の回り sx,sy,sz：大きさ pal：色の表 fl：白く光る（0〜1） rx・rz：たおれる
  S.put = (x, y, z, ry, sx, sy, sz, pal, fl = 0, rx = 0, rz = 0, fr = 0) => {
    if (k >= cap) return false;
    e.set(rx, ry, rz); q.setFromEuler(e); p.set(x, y, z); s.set(sx, sy, sz); base.compose(p, q, s);
    const o0 = k * n;
    for (let j = 0; j < n; j++) {
      const tg = parts[j][7]; if (tg != null && tg !== fr) { im.setMatrixAt(o0 + j, NONE); continue; }
      out.multiplyMatrices(base, local[j]); im.setMatrixAt(o0 + j, out);
      const c = parts[j][6], h = typeof c === 'string' ? (pal && pal[c] != null ? pal[c] : 0xff00ff) : c;
      if (fl > 0) { tmp.copy(col(h)).lerp(WHITE, fl); im.setColorAt(o0 + j, tmp); } else im.setColorAt(o0 + j, col(h));
    }
    k++; return true;
  };
  S.end = () => {
    im.count = k * n; im.visible = k > 0;   // 0体の ときは 描かない
    const a = im.instanceMatrix, c = im.instanceColor;
    a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, k * n) * 16); a.needsUpdate = true;
    c.clearUpdateRanges(); c.addUpdateRange(0, Math.max(1, k * n) * 3); c.needsUpdate = true;
  };
  return S;
}
