// ペンギンの 形（設定画 17：たまご型・紫がかった 黒・顔の 白・きりっとした 目）。戦いの 主人公・拠点の 見本・アイコン・ポーズの 見本で 同じ
// 体は ボクセルを InstancedMesh 1つで（表面の 箱だけ）。顔・ひれ・足・マフラーの 尾は 箱。装備が 見た目に 出る（dress）
// 部品：g（全体）> body（ゆれる・かたむく）> skin（体の ボクセル と 顔）・fr 右の ひれ（武器 wg）・fl 左の ひれ・ft 足 2つ・tail マフラーの 尾
// ポーズは game/poses.js（部品の 回転だけ）
import { T, bx, BOX, mat } from '../engine/core.js';
import { PENGUIN as P, WEAPON_MODEL, ARMOR_LOOK, ACC_LOOK } from './data/models.js';
import { GEAR } from './data/gear.js';
import { WEAPONS } from './data/weapons.js';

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
function bodyCol(x, y, z) {
  const t = tOf(y), r = rad(t) || .01, a = Math.abs(Math.atan2(x / r, (z - zc(t)) / (r * P.D)));
  if (t < .05) return C.white;                                         // おしりの 下の 白（うしろから 見える）
  const [bA, bT, bW] = P.belly, fb = bA * Math.sqrt(Math.max(0, 1 - ((t - bT) / bW) ** 2));
  if (a < fb) return C.white;
  const [fT, fA, fM, fE, fK] = P.face;
  if (t > fT && a < fA && t < (a < .13 ? fM : fE + fK * (a - .13))) return a > .55 && a < .85 && t > .585 && t < .655 ? C.cheek : C.white;
  return t > .8 ? C.cap : C.body;
}

// 体の ボクセル（look：{ scarf 色, belt }）→ [x, y, z, 色, 大きさ] の 並び。同じ 見た目は おぼえる
const VOX = new Map();
function voxels(look) {
  const key = (look.scarf || 0) + '|' + !!look.belt;
  if (VOX.has(key)) return VOX.get(key);
  const v = P.v, n = Math.ceil((P.R + .1) / v), top = Math.ceil(P.h * 1.06 / v), L = [];
  const [sy0, sy1, sg] = P.scarf, [by, bk, bw] = P.belt;
  for (let j = 0; j < top; j++) for (let i = -n; i < n; i++) for (let k = -n; k < n; k++) {
    const x = (i + .5) * v, y = P.y0 + (j + .5) * v, z = (k + .5) * v, h = hash(i, j, k);
    if (inside(x, y, z)) {
      if (inside(x + v, y, z) && inside(x - v, y, z) && inside(x, y + v, z) && inside(x, y - v, z) && inside(x, y, z + v) && inside(x, y, z - v)) continue;   // 中の 箱は いらない
      let c = bodyCol(x, y, z), s = 1;
      if (look.scarf && y > sy0 && y < sy1) c = y < sy0 + v ? dark(look.scarf, .8) : look.scarf;
      else if (look.belt && Math.abs(y - (by + bk * x)) < bw) { c = Math.abs(y - (by + bk * x)) > bw * .55 ? C.belt2 : C.belt; s = 1.12; }
      L.push([x, y, z, shade(c, h), s]);
    } else if (look.scarf && y > sy0 && y < sy1 && inside(x, y, z, sg)) L.push([x, y, z, shade(y < sy0 + v ? dark(look.scarf, .8) : look.scarf, h), 1]);   // マフラーの 輪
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
const sprite = (tex, s, add) => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); m.scale.set(s, s, 1); return m; };

// 顔（目・ハイライト・眉・くちばし）と ダウンの 目（へ）
function face(skin, sh) {
  const [eA, eT, eW, eH, tilt, hl, hx = 0, fw = 1] = P.eye, open = new T.Group(), shut = new T.Group(); skin.add(open); skin.add(shut); shut.visible = false;
  for (const sg of [-1, 1]) {
    const s = surf(sg * eA, eT, .02), e = new T.Group(); e.position.set(s.x, s.y, s.z); e.rotation.set(0, s.ry * fw, sg * tilt); open.add(e);   // fw：目の 向き（1＝顔の 面に そう・0＝まっすぐ 前）
    bx(e, eW, eH, .06, 0, 0, 0, C.eye, null, false);
    bx(e, hl, hl, .02, hx * (eW / 2 - hl / 2 - .004), eH / 2 - hl / 2 - .006, .035, 0xffffff, null, false);   // 白い ハイライト（上の まん中＝こっちを 見る。外がわや 片がわに よせると よそを 向いて 見える）
    if (P.brow) {   // 眉（細く 少しだけ かたむける）
      const [bl, bh, bt, bdt] = P.brow, b = surf(sg * (eA - .02), eT + bdt, .025), w = new T.Group(); w.position.set(b.x, b.y, b.z); w.rotation.set(0, b.ry, sg * bt); open.add(w);
      bx(w, bl, bh, .06, 0, 0, 0, C.cap, null, false);
    }
    const d = new T.Group(); d.position.set(s.x, s.y, s.z); d.rotation.set(0, s.ry, 0); shut.add(d);
    bx(d, .065, .025, .05, -.026, -.01, 0, C.eye, null, false).rotation.z = .55; bx(d, .065, .025, .05, .026, -.01, 0, C.eye, null, false).rotation.z = -.55;   // 「へ」
  }
  const k = surf(0, .655, .02), bk = new T.Group(); bk.position.set(k.x, k.y, k.z); skin.add(bk);
  bx(bk, .2, .06, .12, 0, .01, .03, C.beak, null, sh); bx(bk, .12, .045, .08, 0, -.035, .04, C.beak2, null, false);
  return { open, shut };
}

export function buildPenguin(shadow = true) {
  const g = new T.Group(), body = new T.Group(), skin = new T.Group(); g.add(body); body.add(skin);
  const arm = (sg) => { const a = new T.Group(); a.position.set(sg * P.sh[0], P.sh[1], P.sh[2]); a.rotation.order = 'YXZ'; for (const b of P.fl) bx(a, ...b, C.body, null, shadow); body.add(a); return a; };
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
  return { g, body, skin, fr, fl, wg, ft, tail, knot, eyes, hullG, hullIn, hullMat, sparks, stars, shadow, look: '' };
}

const clear = grp => { for (const c of [...grp.children]) { grp.remove(c); if (c.isInstancedMesh) c.dispose(); } };
// 装備の 見た目に する（gear：{ weapon, armor, acc:[a, b] }）。同じなら 作りなおさない
export function dress(pg, gear) {
  const key = [gear.weapon, gear.armor, ...(gear.acc || [])].join();
  if (pg.look === key) return; pg.look = key;
  const lk = ARMOR_LOOK[gear.armor] || ARMOR_LOOK.none, sh = pg.shadow;
  for (const c of [...pg.skin.children]) if (c.isInstancedMesh || c.userData.dress) { pg.skin.remove(c); if (c.isInstancedMesh) c.dispose(); }
  const im = voxMesh(voxels(lk), sh); pg.skin.add(im);
  clear(pg.hullIn); const hull = new T.InstancedMesh(BOX, pg.hullMat, im.count); hull.instanceMatrix = im.instanceMatrix; hull.frustumCulled = false; hull.renderOrder = -1; pg.hullIn.add(hull);
  const add = new T.Group(); add.userData.dress = 1; pg.skin.add(add);
  for (const b of lk.add || []) bx(add, ...b, null, sh);
  (gear.acc || []).forEach((id, i) => { const a = id && ACC_LOOK[id]; if (!a) return; const s = surf(i ? .32 : -.32, .43, .01); bx(add, a[0], a[1], a[2], s.x, s.y, s.z, a[3], null, false).rotation.y = s.ry; });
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
  clear(pg.wg); for (const b of WEAPON_MODEL[W.model]) bx(pg.wg, ...b, null, sh);
  pg.wg.rotation.set(W.kind === 'arc' && !W.bash ? Math.PI : 0, 0, 0);
  pg.kind = kind; pg.W = W;
}
