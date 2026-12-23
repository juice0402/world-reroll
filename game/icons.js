// アイコン：ボクセルの 模型を 小さな 画面で 撮る（ゲームと 同じ 光）。とまる アイコンは 1まいの 絵・回る アイコンは 毎こま 描く（なめらか）
// 撮るのは はじめて 出す ときだけ（おぼえて 使い回す）。模型は data/iconmodels.js・武器は models.js・防具は ペンギンに 着せる
import { still } from './iconFiles.js';
import { T, bx } from '../engine/core.js';
import { WEAPON_MODEL, MINI, DECOR } from './data/models.js';
import { DIMS } from './data/dims.js';
import { WEAPONS } from './data/weapons.js';
import { GEAR } from './data/gear.js';
import { ICON_MODEL, ICON_OF } from './data/iconmodels.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';
import { keeperPortrait } from './keepers.js';
import { foeModel } from './foelook.js';
import { BOSSES } from './data/bosses.js';
import { volMesh } from './volume.js';
import { WICON, VOL_OF, WLOOK } from './data/volumes.js';
import { SHAPES, SPOSE, SDEF, decoOf } from './data/volshapes.js';
import { CUSTOMS, SKILLS } from './data/kit.js';
import { IVAR } from './data/voliconvars.js';
import { MINI_VAR } from './data/iconmodels.js';

const S = 160, BIG = 288;   // 1まいの 大きさ（点）・店主の 似顔絵は 大きく（iPad で ぼやけない ように）
let R = null, scene = null, cam = null, hold = null, stamp;
const CACHE = new Map(), WIDE = { shield: 1, sled: 1, flipper: 1, crossbow: 1, twinblade: 1, axe: 1, hammer: 1, relic: 1 };   // アイコンで 太く しない 武器

function init() {
  R = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  R.debug.checkShaderErrors = false;   // シェーダーの 記録を 毎回 読まない（つまりを へらす）
  R.setPixelRatio(1); R.setSize(S, S, false); R.setClearColor(0x000000, 0);
  stamp = document.createElement('canvas');
  scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xe8f0f8, 0x8c8068, 1.25));
  const sun = new T.DirectionalLight(0xfff0d8, 2.4); sun.position.set(-2, 4, 3); scene.add(sun);
  cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20); cam.position.set(0, 1.3, 4); cam.lookAt(0, 0, 0);
  hold = new T.Group(); scene.add(hold);
}

// こまかい 立体（指南書 47・data/volumes.js）：むき＝左右・上下・かたむき。回すのは いちばん 内がわの 左右（spinIcon）
function volIcon(name, pose, o, glow) {
  const m = volMesh(name, o, glow), yaw = new T.Group(), tilt = new T.Group(), g = new T.Group();
  yaw.add(m); yaw.rotation.y = pose[0]; yaw.userData.base = pose[0];
  tilt.add(yaw); tilt.rotation.order = 'ZXY'; tilt.rotation.set(pose[1] - .3, 0, pose[2]);   // −.3：カメラの 見下ろしの ぶん
  g.add(tilt); g.scale.setScalar(.95 / m.userData.radius); g.userData.yaw = yaw; return g;
}
// 横に 回す（a ラジアン・箱の アイコンは 見ばえの 角度 off を 足す）
export function spinIcon(g, a, off = 0) {
  const y = g.userData.yaw || (g.children[0] && g.children[0].userData.yaw);
  if (y) y.rotation.y = y.userData.base + a; else g.rotation.y = a + off;
}

// 模型を 作る（まん中に・大きさを そろえる）
function build(id, tint) {
  if (VOL_OF[id]) return volIcon(VOL_OF[id][0], VOL_OF[id][1], VOL_OF[id][2], true);
  if (id.startsWith('world:')) return diorama(id.slice(6));
  if (id.startsWith('foe:')) {   // ボスの カード：その 世界の 小さな 島に 予備動作の 形で
    const k = id.slice(4), g = diorama(BOSSES[k] ? BOSSES[k].dim : 'grass'), f = foeModel(k, 'wind'); f.anim(0);
    f.g.scale.multiplyScalar(2.8); f.g.position.y = .02; g.add(f.g); return g;
  }
  if (id.startsWith('keeper:')) { const g = keeperPortrait(id.slice(7)); g.scale.setScalar(1.6); return g; }
  const g = new T.Group(), [kind, c0] = ICON_OF[id] || (ICON_MODEL[id] ? [id, tint] : ['gem', tint]), c = tint != null && !ICON_OF[id] ? tint : c0;
  let span = 1;
  if (kind === 'weapon' || kind.startsWith('weaponOf:')) {
    const w = kind === 'weapon' ? WEAPONS[GEAR[id].kind].model : kind.slice(9), list = WEAPON_MODEL[w];
    if (WICON[w]) return volIcon((WLOOK[id] && WLOOK[id].vol) || WICON[w][0], WICON[w][1], WLOOK[id] ? { ...WICON[w][2], ...WLOOK[id], v: id } : WICON[w][2], false);
    const inner = new T.Group(); for (const b of list) bx(inner, ...b, null, false);
    let y0 = 9, y1 = -9; for (const b of list) { y0 = Math.min(y0, b[4] - b[1] / 2); y1 = Math.max(y1, b[4] + b[1] / 2); }
    inner.position.y = -(y0 + y1) / 2; if (!WIDE[w]) inner.scale.set(1.9, 1, 1.9);   // アイコンでは 少し 太く
    if (w === 'axe' || w === 'hammer' || w === 'relic') y0 -= .12, y1 += .12;   // 頭の 大きい 物は 少し 引いて 撮る
    const tilt = new T.Group(); tilt.add(inner); tilt.rotation.z = w === 'shield' || w === 'sled' || w === 'flipper' ? 0 : -.75; g.add(tilt); span = (y1 - y0) * (w === 'shield' ? 1.1 : .78);
    if (w === 'sled') { tilt.rotation.set(.55, .7, 0); span = 1.05; } else if (w === 'flipper') { tilt.rotation.set(.3, .6, 0); inner.scale.setScalar(2.2); span = .6; } else if (w === 'crossbow') { tilt.rotation.set(.75, .7, 0); span = .78; } else if (w === 'twinblade') tilt.rotation.z = 2.4;   // 平たい ソリと 小さな 手甲
  } else if (kind === 'armor') {
    const pg = buildPenguin(false); dress(pg, { weapon: 'ironSword', armor: id, acc: [] }); pg.noWeapon = true; posePenguin(pg, { t: 0 }); pg.g.position.y = -.74; g.add(pg.g); span = 1.42;   // 帽子や 房まで 入る 大きさ
  } else if (kind === 'mini') {
    for (const b of [...MINI, ...(MINI_VAR[id] || [])]) bx(g, b[0], b[1], b[2], b[3], b[4] - .3, b[5], b[6], null, false); span = .7;
  } else if (SHAPES[kind]) {
    const it = GEAR[id] || CUSTOMS[id] || SKILLS[id], d = it && decoOf(it.cost);   // 素材や ツリーの 点には つけない
    const o = d ? { c: c ?? 0xe2bf6a, d } : { c: c ?? 0xe2bf6a }; if (IVAR[id]) o.iv = id;   // iv：品ごとの 部品（data/voliconvars.js）
    return volIcon(kind, SPOSE[kind] || SDEF, o, false);
  } else {
    for (const b of ICON_MODEL[kind]) { const m = bx(g, b[0], b[1], b[2], b[3], b[4], b[5], b[6] === 'c' ? (c ?? 0xe2bf6a) : b[6], null, false); if (b[7]) m.rotation.z = b[7]; }
    span = 1.05;
  }
  const k = 1.55 / span; g.scale.setScalar(k);
  return g;
}

// 世界の 小さな 浮き島（3択の カードの 絵）：地面・土・その 世界の 木や サボテン
function diorama(dim) {
  const D = DIMS[dim] || DIMS.grass, g = new T.Group();
  const cells = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]];
  cells.forEach(([x, z], i) => {
    bx(g, 1, .3, 1, x, -.15, z, D.top[i % D.top.length], null, false);
    bx(g, .98, .5, .98, x, -.55, z, D.soil[i % D.soil.length], null, false);
    if (Math.abs(x) + Math.abs(z) < 2) bx(g, .8, .7, .8, x * .8, -1.1, z * .8, D.deep, null, false);
  });
  const put = (k, x, z, s = 1) => { for (const [w, h, d, px, py, pz, c] of DECOR[k] || []) bx(g, w * s, h * s, d * s, x + px * s, py * s, z + pz * s, c, null, false); };
  put(D.mount.top[0], .45, -.35, 1.25); put(D.hill.deco[0], -.9, .2, .8);
  if (D.deco[0]) { put(D.deco[0][0], .9, .6); put(D.deco[0][0], -.3, .9); }
  if (D.flora && D.flora.fc.length) for (const [x, z] of [[-.6, -.6], [.2, .8], [1.2, -.2]]) put('flower', x, z);
  g.rotation.x = .12; g.position.y = .2; g.scale.setScalar(.5);
  return g;
}

// 同じ寸法で setSize すると描画バッファが初期化される。店主の大判との切替時だけ変更。
function resize(n) {
  if (R.domElement.width !== n) R.setSize(n, n, false);
}

// 静止画の転写先を共有。透過部分にひとつ前の絵を残さない。
function get(id, tint) {
  // 初出撃・通知・選択札・帰還は模型から作成済みの絵を直接参照。
  if (Object.hasOwn(still, id)) return new URL('../assets/icons/' + still[id], import.meta.url).href;
  return renderStill(id, tint);
}
function renderStill(id, tint) {
  const key = id + ':' + (tint ?? '');
  if (CACHE.has(key)) return CACHE.get(key);
  paintStill(id, tint);
  let url = ''; try { url = stamp.toDataURL(); } catch (_) { }
  if (url) CACHE.set(key, url);
  return url;
}
function paintStill(id, tint) {
  if (!R) init();
  const n = id.startsWith('keeper:') ? BIG : S;
  resize(n);
  if (stamp.width !== n) stamp.width = stamp.height = n;
  const g = build(id, tint); hold.add(g);
  spinIcon(g, 0, -.55);
  R.render(scene, cam); hold.remove(g);
  const c = stamp.getContext('2d');
  c.clearRect(0, 0, n, n); c.drawImage(R.domElement, 0, 0);
}

// 店・装備・ツリー用。表示中の DOM だけを小分けに撮影し、PNG 変換を待たずに戻る。
// 同じ品を何度開いても一枚だけ。閉じたページの要素は保持しない。
const pending = new Set();
let scheduled = false;
function scheduleIcons() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(flushIcons);
}
function flushIcons() {
  scheduled = false;
  for (const img of document.querySelectorAll('img[data-still]')) {
    const key = decodeURIComponent(img.dataset.still);
    if (CACHE.has(key)) {
      img.src = CACHE.get(key);
      delete img.dataset.still;
      continue;
    }
    if (pending.has(key) || pending.size >= 4 || img.closest('#base[hidden]')) continue;
    const i = key.lastIndexOf(':'), id = key.slice(0, i), tint = key.slice(i + 1);
    paintStill(id, tint ? Number(tint) : null);
    pending.add(key);
    stamp.toBlob(blob => {
      pending.delete(key);
      if (blob) CACHE.set(key, URL.createObjectURL(blob));
      else CACHE.set(key, renderStill(id, tint ? Number(tint) : null));
      scheduleIcons();
    });
  }
}

// カスタムの 色（効果の 中身で）
const CUSTOM_C = { atk: 0xe8836a, aspd: 0xffd27a, crit: 0xffe28a, critDmg: 0xf2b05a, def: 0x7fa6d8, barrier: 0x9fd8ff, heal: 0x7fc76a, hp: 0xe39aa6, summon: 0xc9b3ff, sumPow: 0xc9b3ff, mspd: 0xa8e0b0, area: 0xf4c88a, pierce: 0xd8dde2, split: 0xd8dde2, dur: 0xc9b3ff, leech: 0xd8644a, cdr: 0x9fe4ff, dmgNone: 0xf4f0e6, dmgFire: 0xff8a40, dmgBolt: 0xffe14a };
function tintOf(id, fx) {
  if (ICON_OF[id]) return null;
  const f = fx && fx[0]; if (!f) return 0xe2bf6a;
  const s = f.s || f.to || (f.act && ({ chain: 'dmgBolt', burn: 'dmgFire', freeze: 'barrier', poison: 'heal', boom: 'heal', nova: 'atk', barrier: 'barrier', heal: 'heal' }[f.act.do]));
  return CUSTOM_C[s] || (f.t === 'vs' ? 0x9fe4ff : 0xe2bf6a);
}
export const iconURL = (id, tint) => get(id, tint);
export const iconModel = (id, fx) => build(id, tintOf(id, fx));   // 展示の 模型（atelier.js）
// HTML：とまった アイコン（cls に big など）・回る アイコン
export function iconImg(id, fx, cls = 'ic') {
  const tint = tintOf(id, fx), key = id + ':' + (tint ?? '');
  const url = Object.hasOwn(still, id) ? get(id, tint) : CACHE.get(key);
  if (url) return `<img class="${cls}" alt="" src="${url}">`;
  scheduleIcons();
  return `<img class="${cls}" alt="" data-still="${encodeURIComponent(key)}">`;
}
export const iconSpin = (id, fx, cls = 'ic big') => `<canvas class="${cls} live" width="${S}" height="${S}" data-icon="${id}" data-tint="${tintOf(id, fx) ?? ''}"></canvas>`;

// 回る アイコン：画面に ある canvas.live に 毎こま 模型を 描く（模型は おぼえる・見えている 物だけ）
const LIVE = new Map();
let liveT = 0;
export function updLiveIcons(dt, root = document) {
  liveT += dt;
  const list = root.querySelectorAll('canvas.live'); if (!list.length) return;
  if (!R) init();
  resize(S);
  for (const cv of list) {
    if (!cv.offsetParent) continue;
    const id = cv.dataset.icon, tint = cv.dataset.tint === '' ? null : +cv.dataset.tint, key = id + ':' + tint;
    let g = LIVE.get(key); if (!g) { g = build(id, tint); LIVE.set(key, g); }
    hold.add(g); spinIcon(g, g.userData.yaw ? Math.sin(liveT * .9) * .7 : liveT * 1.3);
    R.render(scene, cam); hold.remove(g);
    const c2 = cv.getContext('2d'); c2.clearRect(0, 0, S, S); c2.drawImage(R.domElement, 0, 0);
  }
}
