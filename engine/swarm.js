// ボクセルエンジン：むれ描き（同じ形の物を たくさん。敵・弾・落とし物・かけら）（12/15 reroll で足した）
// parts：1体の形 [[w,h,d,x,y,z,色], …]。色は 0xRRGGBB か、色の表の名前（'a' など・put の pal から引く）
// 1行の 8つめ（あれば）は こま 0 か 1：put の fr と ちがう こまの 部品は 見せない（こま送りを 1つの むれで）
//   o.mask が true なら 8つめは こまの ビット（1 << こま）の 和：その こまの ときだけ 見せる（こまを 3つ以上に・12/15 reroll）
// o.order：回る 順（ふつう 'XYZ'。'YXZ' だと rx・rz が 体の 向きに そって 前後・左右に かたむく）
// cap：何体まで。毎こま begin() → 体の数だけ put(…) → end()。InstancedMesh 1つで描く＝描く回数は 1回
import { T, BOX } from './core.js';

const q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3();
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
  const eu = new T.Euler(0, 0, 0, o.order || 'XYZ'), mask = !!o.mask;

  const S = { im, cap, n: () => k };
  let u = 0;   // mask の ときは 見せる 部品だけを つめて ならべる（かくした 部品の 三角を 描かない）
  S.begin = () => { k = 0; u = 0; };
  // x,y,z：足もと ry：横の回り sx,sy,sz：大きさ pal：色の表 fl：白く光る（0〜1） rx・rz：たおれる
  S.put = (x, y, z, ry, sx, sy, sz, pal, fl = 0, rx = 0, rz = 0, fr = 0) => {
    if (k >= cap) return false;
    eu.set(rx, ry, rz); q.setFromEuler(eu); p.set(x, y, z); s.set(sx, sy, sz); base.compose(p, q, s);
    let o0 = mask ? u : k * n;
    for (let j = 0; j < n; j++) {
      const tg = parts[j][7];
      if (tg != null && (mask ? !((tg >> fr) & 1) : tg !== fr)) { if (!mask) im.setMatrixAt(o0 + j, NONE); continue; }
      const at = mask ? o0++ : o0 + j;
      out.multiplyMatrices(base, local[j]); im.setMatrixAt(at, out);
      const c = parts[j][6], h = typeof c === 'string' ? (pal && pal[c] != null ? pal[c] : 0xff00ff) : c;
      if (fl > 0) { tmp.copy(col(h)).lerp(WHITE, fl); im.setColorAt(at, tmp); } else im.setColorAt(at, col(h));
    }
    if (mask) u = o0;
    k++; return true;
  };
  S.end = () => {
    const m = mask ? u : k * n;
    im.count = m; im.visible = k > 0;   // 0体の ときは 描かない
    const a = im.instanceMatrix, c = im.instanceColor;
    a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, m) * 16); a.needsUpdate = true;
    c.clearUpdateRanges(); c.addUpdateRange(0, Math.max(1, m) * 3); c.needsUpdate = true;
  };
  return S;
}
