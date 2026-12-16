// ペンギンの 形（設定画 17：たまご型・紫がかった 黒・顔の 白・きりっとした 目）。戦いの 主人公・拠点の 見本・アイコン・ポーズの 見本で 同じ
// 体は ボクセルを InstancedMesh 1つで（表面の 箱だけ）。顔・ひれ・足・マフラーの 尾は 箱。装備が 見た目に 出る（dress）
// 部品：g（全体）> body（ゆれる・かたむく）> skin（体の ボクセル と 顔）・fr 右の ひれ（武器 wg）・fl 左の ひれ・ft 足 2つ・tail マフラーの 尾
// ポーズは game/poses.js（部品の 回転だけ）
import { T, bx, BOX, mat } from '../engine/core.js';
import { PENGUIN as P, ARMOR_LOOK, ACC_LOOK } from './data/models.js';
import { weaponParts, volPart } from './volume.js';
import { GEAR } from './data/gear.js';
import { WEAPONS } from './data/weapons.js';
import { SAVE } from './build.js';

const C = P.col;
// 高さの 割合 t の 半径（横）・おなかの 前への ずれ
const rad = t => { if (t < 0 || t > 1.05) return 0; const q = Math.abs((t - P.c) / (t < P.c ? P.lo : P.hi)); return q >= 1 ? 0 : P.R * Math.pow(1 - Math.pow(q, P.p), 1 / P.p); };
const zc = t => P.zb * Math.exp(-(((t - .3) / .25) ** 2));
const tOf = y => (y - P.y0) / P.h;
function inside(x, y, z, grow = 0) {
  const t = tOf(y), r0 = rad(t); if (r0 <= 0) return false;
  const r = r0 + grow, rz = r * P.D, dz = z - zc(t);
  return (x / r) ** 2 + (dz / rz) ** 2 <= 1;
}
// 体の 表面の 点（角度 φ・高さ t）：場所と 向き
export function surf(phi, t, out = 0) {
  const r = rad(t), rz = r * P.D;
  return { x: Math.sin(phi) * (r + out), y: P.y0 + t * P.h, z: zc(t) + Math.cos(phi) * (rz + out), ry: phi };
}
const hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

// 体の 色（φ と t で 場所を 決める）
function bodyCol(x, y, z, B) {
  const t = tOf(y), r = rad(t) || .01, a = Math.abs(Math.atan2(x / r, (z - zc(t)) / (r * P.D)));
  if (t < .05) return C.white;                                         // おしりの 下の 白（うしろから 見える）
  const [bA, bT, bW] = P.belly, fb = bA * Math.sqrt(Math.max(0, 1 - ((t - bT) / bW) ** 2));
  if (a < fb) return C.white;
  const [fT, fA, fM, fE, fK] = P.face;
  if (t > fT && a < fA && t < (a < .13 ? fM : fE + fK * (a - .13))) return a > .55 && a < .85 && t > .585 && t < .655 ? C.cheek : C.white;
  return t > .8 ? B.cap : B.body;
}

// 目：表情ごとに 顔と 同じ大きさの 箱を 入れ替える。列 c（+x がわ・-x は 左右反転）と 段 r の いちばん 前の ボクセル
let EYES = null;
function eyeCells() {
  if (EYES) return EYES;
  const v = P.v, n = Math.ceil((P.R + .1) / v); EYES = [];
  for (const sg of [-1, 1]) for (const c of P.eye.c) for (const j of P.eye.r) {
    const i = sg > 0 ? c : -c - 1, x = (i + .5) * v, y = P.y0 + (j + .5) * v;
    for (let k = n; k >= -n; k--) if (inside(x, y, (k + .5) * v)) { EYES.push({ i, j, k, sg, x, y, z: (k + .5) * v + v / 2 }); break; }
  }
  return EYES;
}
// wear：[下の y, 上の y, 色, 体から 出る あつさ] の 並び＝体の 丸みに そって 着せる（箱を のせない・12/16 しょーくん「正方形すぎて お豆腐みたい」）
// 体の ボクセル（look：{ scarf 色, belt, wear }）→ [x, y, z, 色, 大きさ] の 並び。同じ 見た目は おぼえる
const GOLD = 0xe8c25a, lite = (c, t) => [16, 8, 0].reduce((o, s) => o | (Math.round((c >> s & 255) + (255 - (c >> s & 255)) * t) << s), 0);
// 防具の もよう（色 c・体の 位置）：plate 板の つぎ目と 鋲／robe 前の 金の ふち／fur 毛の まだら／coat 毛と 前の 留め木／leaf 葉の かさなり／scale 甲らの 目／cloth 横の うね
function weave(kind, c, x, y, z, v) {
  const j = Math.round(y / v), a = Math.atan2(x, z), q = Math.round(a * 4.2), front = z > 0 && Math.abs(x) < v * .8;
  if (kind === 'plate') return j % 4 === 0 || front ? dark(c, .72) : j % 4 === 3 ? lite(c, .28) : j % 4 === 2 && (q + 20) % 3 === 0 ? GOLD : c;
  if (kind === 'robe') return front ? GOLD : (j * 7 + q * 13 + 100) % 17 === 0 ? lite(c, .55) : (q + 20) % 3 === 0 ? dark(c, .88) : c;
  if (kind === 'fur' || kind === 'coat') { if (kind === 'coat' && z > 0 && Math.abs(x) < v * 1.6 && j % 4 === 1) return 0x6a4a2e; const n = ((j * 31 + q * 17 + Math.round(z / v) * 7) % 7 + 7) % 7; return n === 0 ? lite(c, .3) : n === 3 ? dark(c, .84) : c; }
  if (kind === 'leaf') return (j + q + 40) % 2 ? (j % 3 === 0 ? lite(c, .3) : c) : dark(c, .8);
  if (kind === 'scale') return j % 3 === 0 || (q + (j / 3 | 0) + 40) % 2 === 0 && j % 3 === 1 && Math.abs(a * 4.2 - q) > .3 ? dark(c, .7) : j % 3 === 2 ? lite(c, .2) : c;
  return j % 3 === 0 ? dark(c, .88) : c;   // cloth
}
const VOX = new Map();
function voxels(look, B) {
  const key = (look.scarf || 0) + '|' + !!look.belt + '|' + B.body + '|' + JSON.stringify(look.wear || 0);
  const wearAt = y => { for (const w of look.wear || []) if (y > w[0] && y < w[1]) return w; return null; };
  const wearC = (w, x, y, z) => y < w[0] + v || y > w[1] - v ? dark(w[2], .84) : w[4] ? weave(w[4], w[2], x, y, z, v) : w[2];   // 上下の ふちは 少し くらく・w[4]＝布や 板の もよう
  if (VOX.has(key)) return VOX.get(key);
  const v = P.v, n = Math.ceil((P.R + .1) / v), top = Math.ceil(P.h * 1.06 / v), L = [];
  const [sy0, sy1, sg] = P.scarf, [by, bk, bw] = P.belt, EY = new Set(eyeCells().map(e => e.i + ',' + e.j + ',' + e.k));
  for (let j = 0; j < top; j++) for (let i = -n; i < n; i++) for (let k = -n; k < n; k++) {
    const x = (i + .5) * v, y = P.y0 + (j + .5) * v, z = (k + .5) * v, h = hash(i, j, k);
    if (inside(x, y, z)) {
      if (inside(x + v, y, z) && inside(x - v, y, z) && inside(x, y + v, z) && inside(x, y - v, z) && inside(x, y, z + v) && inside(x, y, z - v)) continue;   // 中の 箱は いらない
      if (EY.has(i + ',' + j + ',' + k)) continue;   // 目の4箱は face が担当
      let c = bodyCol(x, y, z, B), s = 1;
      if (look.scarf && y > sy0 && y < sy1) c = y < sy0 + v ? dark(look.scarf, .8) : look.scarf;
      else if (look.belt && Math.abs(y - (by + bk * x)) < bw) { c = Math.abs(y - (by + bk * x)) > bw * .55 ? C.belt2 : C.belt; s = 1.12; }
      else { const w = wearAt(y); if (w) c = wearC(w, x, y, z); }
      L.push([x, y, z, shade(c, h), s]);
    } else if (look.scarf && y > sy0 && y < sy1 && inside(x, y, z, sg)) L.push([x, y, z, shade(y < sy0 + v ? dark(look.scarf, .8) : look.scarf, h), 1]);   // マフラーの 輪
    else { const w = wearAt(y); if (w && inside(x, y, z, w[3])) L.push([x, y, z, shade(wearC(w, x, y, z), h), 1]); }
  }
  VOX.set(key, L); return L;
}
const dark = (c, k) => { const o = new T.Color(c); o.multiplyScalar(k); return o.getHex(); };
const shade = (c, h) => dark(c, .95 + h * .09);   // 1つずつ ほんの 少し 明るさを ずらす（ボクセルの 手ざわり）

const VMAT = () => mat(0xffffff, { roughness: .88 });
function voxMesh(list, shadow) {
  const im = new T.InstancedMesh(BOX, VMAT(), list.length), m4 = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), col = new T.Color();
  list.forEach((b, i) => { p.set(b[0], b[1], b[2]); s.setScalar(P.v * b[4]); m4.compose(p, q, s); im.setMatrixAt(i, m4); im.setColorAt(i, col.setHex(b[3])); });
  im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; return im;
}

// きらめき・星の 絵（必殺技の 準備・ダウン）
const TEX = {};
function starTex(kind) {
  if (TEX[kind]) return TEX[kind];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32);
  if (kind === 'spark') {   // 4方向の きらめき
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.4, 'rgba(255,226,140,.9)'); gr.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 6 : 30; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.fill();
  } else {                  // 黄色い 星
    g.fillStyle = '#ffd23a'; g.strokeStyle = '#c98a12'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 11 : 26; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); g.stroke(); g.fill();
    g.fillStyle = 'rgba(255,250,210,.9)'; g.fillRect(-6, -12, 6, 6);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return (TEX[kind] = t);
}
function glowTex() {
  if (TEX.glow) return TEX.glow;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(235,250,255,1)'); r.addColorStop(.22, 'rgba(110,200,255,.95)'); r.addColorStop(.55, 'rgba(60,140,255,.45)'); r.addColorStop(1, 'rgba(40,110,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return (TEX.glow = t);
}
const sprite = (tex, s, add) => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); m.scale.set(s, s, 1); return m; };

// 顔（目・ハイライト・くちばし）と とじた 目：shut「へ」（にっこり・ダウン）・blink「ー」（まばたき）・squint「＞＜」（きゅっ）
function face(skin, sh) {
  const G = () => { const g = new T.Group(); g.visible = false; skin.add(g); return g; };
  const open = new T.Group(), shut = G(), blink = G(), squint = G(), v = P.v, hl = P.eye.hl; skin.add(open);
  const E = eyeCells();
  for (const sg of [-1, 1]) {
    const mine = E.filter(e => e.sg === sg), top = mine.reduce((a, e) => e.y > a.y ? e : a), cx = mine.reduce((a, e) => a + e.x, 0) / mine.length;
    bx(open, hl, hl, .006, cx, top.y + v / 2 - hl / 2 - .006, top.z + .003, 0xffffff, null, false);   // 白い ハイライト（上の まん中・平たく）
    // 正面だけ白く覆うと上面・側面に黒が残る。開いた時だけ黒い箱を出す。
    for (const e of mine) for (const g of [open, shut, blink, squint]) {
      const col = shade(g === open ? C.eye : C.white, hash(e.i, e.j, e.k));
      bx(g, v, v, v, e.x, e.y, e.z - v / 2, col, null, sh);
    }
    const cy = mine.reduce((a, e) => a + e.y, 0) / mine.length, z = Math.max(...mine.map(e => e.z)) + .008, w = .055;
    bx(shut, w, .02, .008, cx - w * .38, cy - .005, z, C.eye, null, false).rotation.z = .55; bx(shut, w, .02, .008, cx + w * .38, cy - .005, z, C.eye, null, false).rotation.z = -.55;
    bx(blink, w * 1.25, .02, .008, cx, cy - .012, z, C.eye, null, false);
    const d = -Math.sign(cx) || 1, a = .022, b = .032, len = Math.hypot(2 * a, b), ang = Math.atan(b / (2 * a));   // 頂点は 顔の まん中がわ
    bx(squint, len, .019, .008, cx, cy + b / 2 - .004, z, C.eye, null, false).rotation.z = -d * ang;
    bx(squint, len, .019, .008, cx, cy - b / 2 - .004, z, C.eye, null, false).rotation.z = d * ang;
  }
  const k = surf(0, .655, .02), bk = new T.Group(); bk.position.set(k.x, k.y, k.z); skin.add(bk);
  bx(bk, .2, .06, .12, 0, .01, .03, C.beak, null, sh); bx(bk, .12, .045, .08, 0, -.035, .04, C.beak2, null, false);
  return { open, shut, blink, squint, beak:bk };
}

export function buildPenguin(shadow = true) {
  const g = new T.Group(), body = new T.Group(), skin = new T.Group(); g.add(body); body.add(skin);
  const arm = (sg) => { const a = new T.Group(); a.position.set(sg * P.sh[0], P.sh[1], P.sh[2]); a.rotation.order = 'YXZ'; for (const b of P.fl) bx(a, ...b, C.body, null, shadow).userData.skin = 1; body.add(a); return a; };
  const fr = arm(-1), fl = arm(1), wg = new T.Group(); wg.position.set(0, -.4, .02); fr.add(wg);
  const ft = [-1, 1].map(sg => { const f = new T.Group(); f.position.set(sg * P.footX, 0, .06); for (const b of P.foot) bx(f, ...b, C.beak, null, shadow); body.add(f); return f; });
  const eyes = face(skin, shadow);
  // マフラーの 尾（首の 左うしろ〔+x〕から 2ふし）
  const tail = [new T.Group(), new T.Group()]; tail[0].position.set(.22, .6, -.3); tail[0].rotation.order = 'YXZ'; tail[1].position.set(0, 0, -.23); tail[0].add(tail[1]); body.add(tail[0]);
  const knot = new T.Group(); body.add(knot);
  // 必殺技の 準備：体の ふちの 金の 光（少し 大きくした 体を 裏から 描く）と きらめき
  const hullG = new T.Group(), hullIn = new T.Group(); hullG.position.y = .58; hullIn.position.y = -.58; hullG.scale.set(1.09, 1.06, 1.09); hullG.add(hullIn); body.add(hullG); hullG.visible = false;
  // 体より 先に 描いて（renderOrder -1・深さを 書かない）、体に おおわれない ふちだけ のこす
  const hullMat = new T.MeshBasicMaterial({ color: 0xffc845, depthWrite: false });
  const sparks = [[-.62, 1.1, .1, .3], [.66, .95, 0, .24], [-.58, .42, .2, .2], [.6, .36, .15, .26]].map(([x, y, z, s]) => { const m = sprite(starTex('spark'), s, true); m.position.set(x, y, z); m.visible = false; m.userData.s = s; g.add(m); return m; });
  // ダウンの 星（頭の 上を 回る）
  const stars = new T.Group(); stars.visible = false; g.add(stars);
  for (let i = 0; i < 3; i++) { const m = sprite(starTex('star'), .26, false); const a = i * Math.PI * 2 / 3; m.position.set(Math.cos(a) * .32, 0, Math.sin(a) * .32); stars.add(m); }
  const S = rig(g, body, fr, fl, wg, ft);
  return { g, body, skin, fr, fl, wg, ft, tail, knot, eyes, hullG, hullIn, hullMat, sparks, stars, shadow, look: '', head: S.head, S };
}

// 装着点（指南書 44）：親の 部位の ローカル座標に 置いた 空の 入れ物。装備は 装着原点を 0,0,0 に 作って ここへ 足す（attach）
// torso＝体（胴と 頭は 一体の 形）・head＝論理の 頭（首の つけね・帽子や 顔の 物の 親）・wing_R_grip＝右の ひれの 握り（武器）・wing_L_grip・foot_R／foot_L
// head_top 頭の てっぺん（帽子の 下の 面）・face 目の 高さの 顔の 前（めがね・まゆ・ひげ）・neck 首まわり（えり・マフラー）・torso_front 胸〜おなかの 前（前掛けの 上の はし）・back 背中・acc_1／acc_2 装飾品
function rig(g, body, fr, fl, wg, ft) {
  const K = P.sock, head = new T.Group(); head.position.set(0, K.neck, 0); body.add(head);
  const at = (parent, x, y, z, ry = 0) => { const s = new T.Group(); s.position.set(x, y, z); s.rotation.y = ry; parent.add(s); return s; };
  const on = (parent, phi, t, ry = phi, base = 0) => { const p = surf(phi, t, .005); return at(parent, p.x, p.y - base, p.z, ry); };
  const wl = new T.Group(); wl.position.copy(wg.position); fl.add(wl);
  return {
    torso: body, head, wing_R_grip: wg, wing_L_grip: wl, foot_R: ft[0], foot_L: ft[1], sled_mount: at(g, 0, 0, 0),   // ソリは 体でなく 全体（root）に
    head_top: at(head, 0, P.y0 + K.head_top * P.h - K.neck, 0), face: on(head, 0, K.face, 0, K.neck), neck: at(body, 0, K.neck, 0),
    torso_front: on(body, 0, K.torso_front, 0), back: on(body, Math.PI, K.back), acc_1: on(body, -K.acc[0], K.acc[1]), acc_2: on(body, K.acc[0], K.acc[1]),
  };
}
// 装着点に 入れ物を 足して 形を 作る（fn(g)）。tag の ついた 物は dress の ときに 消える。ない 装着点には つけない（顔や 体の まん中に 勝手に つけない）
export function attach(pg, socket, fn, tag = 'dress') {
  const s = pg.S[socket]; if (!s) { console.warn('装着点が ない:', socket); return null; }
  const g = new T.Group(); g.userData[tag] = 1; s.add(g); fn(g); return g;
}
// 確かめ用：装着点に 小さな 色の 点と 前（+z）の 向き
export function showSockets(pg) {
  const C2 = { head_top: 0xff4a4a, face: 0xffd84a, neck: 0x4aff7a, torso_front: 0x4ab8ff, back: 0xb84aff, acc_1: 0xff9a4a, acc_2: 0xff9a4a, wing_R_grip: 0xffffff, wing_L_grip: 0xffffff };
  for (const k in C2) attach(pg, k, g => { bx(g, .05, .05, .05, 0, 0, 0, C2[k], null, false); bx(g, .015, .015, .12, 0, 0, .06, C2[k], null, false); }, 'dbg');
}

const clear = grp => { for (const c of [...grp.children]) { grp.remove(c); if (c.isInstancedMesh) c.dispose(); } };
// 装備の 見た目に する（gear：{ weapon, armor, acc:[a, b] }）。同じなら 作りなおさない
export function dress(pg, gear, bodyId = SAVE.body) {
  const bc = P.bodies[bodyId] || P.bodies.kuro, B = { body: bc, cap: dark(bc, .78) };
  const key = [gear.weapon, gear.armor, ...(gear.acc || []), bc].join();
  if (pg.look === key) return; pg.look = key;
  const lk = gear.look || ARMOR_LOOK[gear.armor] || ARMOR_LOOK.none, sh = pg.shadow;   // look：表に ない 着物（店主の 道着）
  for (const c of [...pg.skin.children]) if (c.isInstancedMesh || c.userData.dress) { pg.skin.remove(c); if (c.isInstancedMesh) c.dispose(); }
  const im = voxMesh(voxels(lk, B), sh); pg.skin.add(im);
  for (const a of [pg.fr, pg.fl]) for (const c of a.children) if (c.userData.skin) c.material = mat(bc);   // ひれも 体の 色
  clear(pg.hullIn); const hull = new T.InstancedMesh(BOX, pg.hullMat, im.count); hull.instanceMatrix = im.instanceMatrix; hull.frustumCulled = false; hull.renderOrder = -1; pg.hullIn.add(hull);
  const add = new T.Group(); add.userData.dress = 1; pg.skin.add(add);
  for (const b of lk.add || []) bx(add, ...b, null, sh);
  for (const [name, o, x, y, z, h, ry, rx] of lk.vol || []) { const g = volPart(name, o, h, sh); g.position.set(x, y, z); g.rotation.set(rx || 0, ry || 0, 0); add.add(g); }   // こまかい 立体の かざり（data/volarmor.js）
  for (const k of ['acc_1', 'acc_2']) for (const c of [...pg.S[k].children]) if (c.userData.dress) pg.S[k].remove(c);
  (gear.acc || []).forEach((id, i) => { const a = id && ACC_LOOK[id]; if (a) attach(pg, i ? 'acc_2' : 'acc_1', g => bx(g, a[0], a[1], a[2], 0, 0, .005, a[3], null, false)); });   // 装飾品は acc_1／acc_2（指南書 44）
  // 旅人：ベルトの 留め具と 腰の ポーチ
  if (lk.belt) {
    const [by, bk] = P.belt, f = surf(0, tOf(by), .01), u = new T.Group(); u.position.set(f.x, f.y, f.z); u.rotation.set(0, 0, Math.atan(bk)); add.add(u);
    bx(u, .1, .1, .05, 0, 0, 0, C.gold, null, false); bx(u, .05, .05, .06, 0, 0, 0, C.belt2, null, false);
    const p = surf(.95, .2, .02), q = new T.Group(); q.position.set(p.x, p.y, p.z); q.rotation.y = p.ry; add.add(q);
    bx(q, .2, .17, .11, 0, 0, .02, C.pouch, null, sh); bx(q, .21, .07, .12, 0, .06, .025, C.belt, null, false); bx(q, .04, .04, .03, 0, .03, .085, C.gold, null, false);
  }
  // マフラーの 尾と むすび目
  clear(pg.tail[1]); for (const c of [...pg.tail[0].children]) if (c !== pg.tail[1]) pg.tail[0].remove(c); clear(pg.knot);
  pg.tail[0].visible = !!lk.scarf;
  if (lk.scarf) {
    const [a, b, ...fr] = P.tail; bx(pg.tail[0], ...a, lk.scarf, null, sh); bx(pg.tail[1], ...b, lk.scarf, null, sh); for (const f of fr) bx(pg.tail[1], ...f, dark(lk.scarf, .85), null, false);
    const kn = surf(1.9, tOf((P.scarf[0] + P.scarf[1]) / 2), .05); bx(pg.knot, .13, .12, .12, kn.x, kn.y, kn.z, dark(lk.scarf, .9), null, sh);
  }
  const kind = GEAR[gear.weapon] ? GEAR[gear.weapon].kind : 'sword', W = WEAPONS[kind];
  clear(pg.wg); for (const k of ['wing_L_grip', 'sled_mount']) for (const c of [...pg.S[k].children]) if (c.userData.dress) pg.S[k].remove(c);
  pg.sled = null;
  if (W.sled) pg.sled = attach(pg, 'sled_mount', g => { for (const b of weaponParts('sled', g, sh, gear.weapon) || []) bx(g, ...b, null, sh); });   // ソリは 足もと（ひれには 持たない）
  else if (W.twin) for (const k of ['wing_R_grip', 'wing_L_grip']) attach(pg, k, g => { for (const b of weaponParts(W.model, g, sh, gear.weapon) || []) bx(g, ...b, null, sh); });   // 手甲は 左右の ひれに
  else for (const b of weaponParts(W.model, pg.wg, sh, gear.weapon) || []) bx(pg.wg, ...b, null, sh);
  pg.wg.rotation.set(W.pose === 'bow' ? Math.PI / 2 : W.kind === 'arc' && W.model!=='voice' && !W.bash && !W.twin && !W.sled ? Math.PI : 0, 0, 0);   // 石弓と 雪玉砲は 先を 前へ（立てて 持たない）   // 石弓と 雪玉砲も 先を ひれの 向きへ（立てて 持たない）
  pg.tip = null;   // 杖の 先の 光（ためで 大きく・game/poses.js）
  if (W.model === 'staff') { const m = sprite(glowTex(), .3, true); m.position.set(.01, .67, .02); m.visible = false; pg.wg.add(m); pg.tip = m; }
  pg.kind = kind; pg.W = W;
}
