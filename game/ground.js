// 地面の 止まっている ときの 形（12/16 しょーくん「ビジュアルが 変わらない 程度に 普段から 軽量設計」）
// 片側の 箱（terrain.js の 並び）を 1つの 形に まとめ、となりの 箱に かくれる 面を 描かない（見えている 面は 箱を ならべた ときと 同じ）。
// 小さな マスに そろった 箱どうしだけ かくし合う（回した 箱・ずらした 箱は 6面 ぜんぶ 描く）。
// 行の 帯（BAND 行）ごとに 形を 分けて、画面の 外・影の 外の 帯は 描かない。
// くずれる 警告・落ちる・組み上がる あいだは field.js の InstancedMesh（1つずつ 動く）に もどす。作るのは こまを またいで 少しずつ（makeGround → step）
import { T, BOX } from '../engine/core.js';
import { WALK_VIEW } from './data/tune.js';

// 箱と同じ16ビットの索引。帯が大きいときは従来どおり自動選択。
const Index16 = BOX.index.constructor;
const EPS = 1e-3, BAND = 12;
export const GMAT = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });   // field.js の MAT と 同じ 軽い 材料

// 帯ごとの 入れ物（のびる 配列）
function sink() { return { p: new Float32Array(3072), c: new Float32Array(3072), nm: new Float32Array(3072), nv: 0, counts: [0,0,0,0] }; }
function grow(q, nv) {
  if ((q.nv + nv) * 3 > q.p.length) for (const k of ['p', 'c', 'nm']) { const b = new Float32Array(Math.max(q[k].length * 2, (q.nv + nv) * 3)); b.set(q[k]); q[k] = b; }
}

// 戦場のカメラは正面上方、太陽も方向固定。地面が静止中だけ、裏向きの面を
// GPUに送らない。面の順は「画面だけ／両方／影だけ」。両方から隠れる面は作らない。
// 影を描くときは片面材質の裏面が使われる。崩落時の回転する箱には適用しない。
const [sx,sy,sz] = WALK_VIEW.sun;
function pass(x,y,z) {
  const view = y>0 || z>0;
  const shadow = x*sx+y*sy+z*sz <= 0;
  return view ? (shadow ? 1 : 0) : (shadow ? 2 : 3);
}
// 帯の外接球が視野にかかっても、箱ごと外なら送らない。
// 画面と影の正射影を別々に検査。画面外から差し込む影は残す。
const clip=new T.Matrix4();
function outside(camera,m) {
  if(!camera?.isOrthographicCamera) return false;
  const {min,max}=m.geometry.boundingBox;
  const a=clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(m.matrixWorld).elements;
  for(let i=0;i<2;i++){
    const x=a[i],y=a[i+4],z=a[i+8],t=a[i+12];
    if(t+x*(x<0?min.x:max.x)+y*(y<0?min.y:max.y)+z*(z<0?min.z:max.z)<-1-EPS ||
       t+x*(x<0?max.x:min.x)+y*(y<0?max.y:min.y)+z*(z<0?max.z:min.z)>1+EPS) return true;
  }
  return false;
}
function installRanges(m,q) {
  const geo=m.geometry, [main,both,shade]=q.counts;
  const at=[0,main,main+both,main+both+shade];
  const ix=q.nv<=0xffff ? new Uint16Array(q.nv/4*6) : new Array(q.nv/4*6);
  for(let b=0;b<q.nv;b+=4) {
    const k=b*3, p=pass(q.nm[k],q.nm[k+1],q.nm[k+2]), i=at[p];
    ix[i]=ix[i+3]=b; ix[i+1]=b+1;
    ix[i+2]=ix[i+4]=b+2; ix[i+5]=b+3;
    at[p]+=6;
  }
  geo.setIndex(Array.isArray(ix) ? ix : new Index16(ix,1));
  geo.computeBoundingBox();
  m.onBeforeShadow=(_r,_o,_cam,light)=>geo.setDrawRange(main,outside(light,m)?0:both+shade);
  m.onBeforeRender=(_r,_s,cam)=>geo.setDrawRange(0,outside(cam,m)?0:main+both);
}

// 作りはじめ：a 箱の 数字（nb ずつ：x y z はば 高さ おく 回り …）・col 色（3ずつ）・n 箱の 数・s 小さな ボクセルの 大きさ・W H フィールドの はば たて
export function makeGround(a, col, n, nb, s, W, H) {
  const GW = Math.round(W / s) + 2, GH = Math.round(H / s) + 2;   // 小さな マス（まわりに 1つ 余分）
  const head = new Int32Array(GW * GH).fill(-1), nx = [], bx = [], B = new Float32Array(n * 6), ok = new Uint8Array(n);
  return { a, col, n, nb, s, W, H, GW, GH, head, nx, bx, B, ok, index: 0, j: 0, bands: new Map(), group: null };
}

// 隣接検索も面の生成と同じ時間枠で進める。索引が揃うまで表示・当たり判定は従来の箱を使う。
function indexGround(G, t0, ms) {
  const { a, n, nb, s, W, H, GW, GH, head, nx, bx, B, ok } = G;
  const grid = v => { const g = v / s, k = Math.round(g); return Math.abs(g - k) < EPS * 4 ? k + 1 : -1; };
  for (; G.index < n; G.index++) {   // 小さな マスに そろった 箱：どの マスに いて、上下 どこまでか
    if ((G.index & 255) === 0 && G.index && performance.now()-t0 > ms) return false;
    const j = G.index, o = j * nb; if (a[o + 6] !== 0) continue;
    const x0 = grid(a[o] - a[o + 3] / 2 + W / 2), x1 = grid(a[o] + a[o + 3] / 2 + W / 2), z0 = grid(a[o + 2] - a[o + 5] / 2 + H / 2), z1 = grid(a[o + 2] + a[o + 5] / 2 + H / 2);
    if (x0 < 1 || z0 < 1 || x1 <= x0 || z1 <= z0 || x1 >= GW || z1 >= GH) continue;
    ok[j] = 1;
    const t = j * 6;
    B[t] = x0; B[t + 1] = x1; B[t + 2] = z0; B[t + 3] = z1;
    B[t + 4] = a[o + 1] - a[o + 4] / 2; B[t + 5] = a[o + 1] + a[o + 4] / 2;
    for (let gx = x0; gx < x1; gx++) for (let gz = z0; gz < z1; gz++) { const c = gz * GW + gx; nx.push(head[c]); bx.push(j); head[c] = nx.length - 1; }
  }
  return true;
}

// 少しずつ 作る（ms ミリ秒まで）。できあがったら 形の Group を 返す
export function stepGround(G, ms = 4) {
  const { a, col, n, nb, s, W, H, GW, head, nx, bx, B, ok } = G, t0 = performance.now();
  const wx = g => (g - 1) * s - W / 2, wz = g => (g - 1) * s - H / 2;
  if (G.index < n && !indexGround(G, t0, ms)) return null;
  let q = null;
  // 四角 1つ（p0〜p3 は ぐるっと 1周・向きに 合うよう まわる 順を そろえる）
  const quad = (P, ex, ey, ez, j) => {
    const kind=pass(Math.fround(ex),Math.fround(ey),Math.fround(ez));
    if(kind===3) return;
    const ux = P[3] - P[0], uy = P[4] - P[1], uz = P[5] - P[2], vx = P[6] - P[0], vy = P[7] - P[1], vz = P[8] - P[2];
    const flip = (uy * vz - uz * vy) * ex + (uz * vx - ux * vz) * ey + (ux * vy - uy * vx) * ez < 0;
    grow(q, 4); const b = q.nv, r = col[j * 3], g = col[j * 3 + 1], bl = col[j * 3 + 2];
    for (let k = 0; k < 4; k++) { const m = flip ? 3 - k : k, v = (b + k) * 3; q.p[v] = P[m * 3]; q.p[v + 1] = P[m * 3 + 1]; q.p[v + 2] = P[m * 3 + 2]; q.nm[v] = ex; q.nm[v + 1] = ey; q.nm[v + 2] = ez; q.c[v] = r; q.c[v + 1] = g; q.c[v + 2] = bl; }
    // 判定には描画に使う Float32 と同じ値を使う。
    q.counts[kind]+=6;
    q.nv+=4;
  };
  const P = new Float32Array(12), lo = new Float32Array(32), hi = new Float32Array(32);
  // 水平面と垂直面は同じ作業配列に直接書く。面ごとの一時配列を作らない。
  const horizontal = (gx, gz, y, sign, j) => {
    P[0] = P[9] = wx(gx); P[3] = P[6] = wx(gx + 1);
    P[1] = P[4] = P[7] = P[10] = y;
    P[2] = P[5] = wz(gz); P[8] = P[11] = wz(gz + 1);
    quad(P, 0, sign, 0, j);
  };
  const vertical = (gx, gz, y0, y1, ex, ez, j) => {
    P[0] = P[9] = wx(gx); P[3] = P[6] = wx(ez ? gx + 1 : gx);
    P[1] = P[4] = y0; P[7] = P[10] = y1;
    P[2] = P[11] = wz(gz); P[5] = P[8] = wz(ex ? gz + 1 : gz);
    quad(P, ex, 0, ez, j);
  };
  // 上（下）の 面が 同じ マスの ほかの 箱に ふさがれて いるか
  const capped = (c, j, y, up) => {
    for (let e = head[c]; e >= 0; e = nx[e]) { const k = bx[e]; if (k === j) continue; const y0 = B[k * 6 + 4], y1 = B[k * 6 + 5]; if (up ? y0 <= y + EPS && y1 > y + EPS : y1 >= y - EPS && y0 < y - EPS) return true; }
    return false;
  };
  // 横の 面：[y0,y1] の うち、となりの マス c の 箱に ふさがれて いない 所だけ描く
  const side = (c, y0, y1, gx, gz, ex, ez, j) => {
    let m = 0;
    for (let e = head[c]; e >= 0 && m < 32; e = nx[e]) { const k = bx[e], p = B[k * 6 + 4], r = B[k * 6 + 5]; if (r > y0 + EPS && p < y1 - EPS) { let i = m++; while (i > 0 && lo[i - 1] > p) { lo[i] = lo[i - 1]; hi[i] = hi[i - 1]; i--; } lo[i] = p; hi[i] = r; } }
    let y = y0;
    for (let i = 0; i < m; i++) { if (lo[i] > y + EPS) vertical(gx, gz, y, lo[i], ex, ez, j); y = Math.max(y, hi[i]); if (y >= y1 - EPS) return; }
    if (y < y1 - EPS) vertical(gx, gz, y, y1, ex, ez, j);
  };
  for (; G.j < n; G.j++) {
    if ((G.j & 255) === 0 && performance.now() - t0 > ms) return null;
    const j = G.j, o = j * nb, bi = Math.max(0, Math.floor((a[o + 2] + H / 2) / BAND));
    q = G.bands.get(bi); if (!q) G.bands.set(bi, q = sink());
    if (!ok[j]) { box(j, o); continue; }
    const x0 = B[j * 6], x1 = B[j * 6 + 1], z0 = B[j * 6 + 2], z1 = B[j * 6 + 3], y0 = B[j * 6 + 4], y1 = B[j * 6 + 5];
    for (let gx = x0; gx < x1; gx++) for (let gz = z0; gz < z1; gz++) {   // 上と 下
      const c = gz * GW + gx;
      if (!capped(c, j, y1, true)) horizontal(gx, gz, y1, 1, j);
      if (!capped(c, j, y0, false)) horizontal(gx, gz, y0, -1, j);
    }
    for (let gz = z0; gz < z1; gz++) {   // 左右の 面
      side(gz * GW + x0 - 1, y0, y1, x0, gz, -1, 0, j);
      side(gz * GW + x1, y0, y1, x1, gz, 1, 0, j);
    }
    for (let gx = x0; gx < x1; gx++) {   // 前後の 面
      side((z0 - 1) * GW + gx, y0, y1, gx, z0, 0, -1, j);
      side(z1 * GW + gx, y0, y1, gx, z1, 0, 1, j);
    }
  }
  function box(j, o) {   // 回した 箱・ずらした 箱：6面 ぜんぶ
    const x = a[o], y = a[o + 1], z = a[o + 2], h = [a[o + 3] / 2, a[o + 4] / 2, a[o + 5] / 2], cs = Math.cos(a[o + 6]), sn = Math.sin(a[o + 6]), l = [0, 0, 0];
    for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([du, dv], k) => { l[ax] = sg * h[ax]; l[u] = du * h[u]; l[v] = dv * h[v]; P[k * 3] = x + l[0] * cs + l[2] * sn; P[k * 3 + 1] = y + l[1]; P[k * 3 + 2] = z - l[0] * sn + l[2] * cs; });
      const ex = ax === 0 ? sg : 0, ez = ax === 2 ? sg : 0; quad(P, ex * cs + ez * sn, ax === 1 ? sg : 0, -ex * sn + ez * cs, j);
    }
  }
  // 帯のバッファ確定も複数こまに分ける。一度に全帯をコピーしない。
  const g = G.group ??= new T.Group();
  for (const [band,q] of G.bands) {
    if (performance.now()-t0 > ms) return null;
    G.bands.delete(band);
    if (!q.nv) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(q.p.subarray(0, q.nv * 3), 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(q.nm.subarray(0, q.nv * 3), 3)); geo.setAttribute('color', new T.Float32BufferAttribute(q.c.subarray(0, q.nv * 3), 3));
    geo.computeBoundingSphere();
    const m = new T.Mesh(geo, GMAT);
    installRanges(m,q);
    m.castShadow = m.receiveShadow = true; g.add(m);
    g.userData.tris = (g.userData.tris || 0) + geo.index.count / 3;
  }
  G.bands = null;
  return g;
}
// 一度に 作る（はじめの 島・見本）
// warm.js：まとめた 形は 出撃の 少し あとに できる（こまを またいで 作る）ので、同じ 材質の 小さな 物で シェーダーだけ 先に 作る
let proxy = null;
export function warmGround() {
  if (proxy) return proxy;
  const geo = new T.BufferGeometry(), three = () => new T.Float32BufferAttribute(new Float32Array(9), 3);
  geo.setAttribute('position', three()); geo.setAttribute('normal', three()); geo.setAttribute('color', three());
  proxy = new T.Mesh(geo, GMAT); proxy.castShadow = proxy.receiveShadow = true;
  return proxy;
}
export function dropGround(g) { if (!g) return; g.parent && g.parent.remove(g); for (const m of g.children) m.geometry.dispose(); }
