// 見本の ページ（調整パネルの「見本」・?scene=pose／foe／gear）：ペンギンの ポーズ・敵・武器を 小さな 浮き島に ならべて 見る
// 2列 × 3段。名前は HTML（#gal）。同じ レンダラーで べつの 場面を 描く（拠点の 見本と 同じ やり方）
import { T, bx } from '../engine/core.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';
import { FOES } from './data/foes.js';
import { foeModel } from './foelook.js';
import { WEAPON_MODEL } from './data/models.js';

const TRAVELER = { weapon: 'ironSword', armor: 'cloth', acc: [] };
const peng = (gear = TRAVELER, ry = -.5) => () => { const pg = buildPenguin(true); dress(pg, gear); pg.g.rotation.y = ry; return pg; };
const loop = (t, len) => (t % len) / len;
// ページ：[名前, 作る, 動かす(物, t, dt)]
const PAGES = {
  pose: [
    ['待機', peng(), (o, t, dt) => posePenguin(o, { t, dt })],
    ['よちよち', peng(), (o, t, dt) => posePenguin(o, { t, dt, mv: 1, wt: t })],
    ['踏みこみ攻撃', peng(), (o, t, dt) => { const u = loop(t, 1.1); posePenguin(o, { t, dt, sw: u < .45 ? 1 - u / .45 : 0 }); }],
    ['ダウン', peng(TRAVELER, .1), (o, t, dt) => posePenguin(o, { t, dt, down: 1 })],
    ['必殺技の 準備', peng(), (o, t, dt) => posePenguin(o, { t, dt, ready: 1 })],
    ['ぐるっと', peng(TRAVELER, 0), (o, t, dt) => { o.g.rotation.y = t * .9; posePenguin(o, { t, dt }); }],
  ],
  foe: ['boar', 'bee', 'scorpion', 'fennec', 'bunny', 'golem'].filter(k => FOES[k]).map(k => [FOES[k].name || k, () => foeModel(k), (o, t, dt) => o.anim(t, dt)]),
  gear: [
    ['鉄の 剣', () => weapon('sword'), spin], ['鉄の 盾', () => weapon('shield'), spin], ['樫の 杖', () => weapon('staff'), spin], ['木の 弓', () => weapon('bow'), spin],
    ['盾を 持つ', peng({ weapon: 'roundShield', armor: 'cloth', acc: [] }), (o, t, dt) => posePenguin(o, { t, dt })],
    ['杖を 持つ', peng({ weapon: 'oakStaff', armor: 'cloth', acc: [] }), (o, t, dt) => posePenguin(o, { t, dt, sw: Math.max(0, 1 - loop(t, 1.4) * 3) })],
  ],
};
export const GAL_PAGES = Object.keys(PAGES);
function weapon(m) {
  const g = new T.Group(), inner = new T.Group(); g.add(inner); for (const b of WEAPON_MODEL[m]) bx(inner, ...b, null, true);
  let y0 = 9, y1 = -9; for (const b of WEAPON_MODEL[m]) { y0 = Math.min(y0, b[4] - b[1] / 2); y1 = Math.max(y1, b[4] + b[1] / 2); }
  const k = Math.min(1.6, 1.25 / (y1 - y0)); inner.scale.setScalar(k); inner.position.y = .25 - y0 * k; if (m !== 'shield') inner.rotation.z = -.35;
  return { g };
}
function spin(o, t) { o.g.rotation.y = Math.sin(t * .8) * .9; o.g.position.y = Math.sin(t * 1.6) * .03; }

export function makeGallery(bg) {
  const scene = new T.Scene(); scene.background = bg;
  scene.add(new T.HemisphereLight(0xdde8f3, 0x8c8068, 1.15));
  const sun = new T.DirectionalLight(0xffe8c8, 2.6); sun.position.set(-4, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -7; sc.right = sc.top = 7; sc.near = 1; sc.far = 30; sc.updateProjectionMatrix();
  scene.add(sun); scene.add(sun.target);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 80); cam.position.set(0, 4.2, 12); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const SX = 2.6, SY = 2.95, cells = [];
  let page = '', t = 0, el = null, lw = 0, lh = 0;
  const isle = (g) => {   // 小さな 浮き島（3×3）
    const R = [-1, 0, 1]; for (const x of R) for (const z of R) { bx(g, .5, .16, .5, x * .5, -.08, z * .5, (x + z) % 2 ? 0x86a95a : 0x7ea052, null, false); bx(g, .46, .3, .46, x * .5, -.31, z * .5, 0x8a6a48, null, false); }
    bx(g, .9, .26, .9, 0, -.58, 0, 0x7a5c3e, null, false);
  };
  function open(p) {
    page = PAGES[p] ? p : 'pose'; t = 0; lw = 0;
    for (const c of cells) scene.remove(c.root); cells.length = 0;
    PAGES[page].forEach(([name, make, upd], i) => {
      const root = new T.Group(), col = i % 2, row = i / 2 | 0; root.position.set((col - .5) * SX, (1 - row) * SY - .3, 0);
      const is = new T.Group(); isle(is); root.add(is);
      const o = make(); root.add(o.g); scene.add(root); cells.push({ root, o, upd, name });
    });
    labels();
  }
  function labels() {
    el = el || document.getElementById('gal'); if (!el) return;
    el.querySelector('.cells').innerHTML = cells.map(c => `<b>${c.name}</b>`).join('');
    el.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', b.dataset.g === page));
  }
  return {
    scene, cam, open, cells, page: () => page,
    view(w, h, top, bot) {   // 上 top・下 bot の あいだに 2列 × 3段
      const ppu = Math.min(w / (2 * SX + .4), (h - top - bot) / (3 * SY + .2));
      const midY = (top - bot) / 2 / ppu;   // 画面の まん中から 少し 下へ
      cam.left = -w / 2 / ppu; cam.right = w / 2 / ppu; cam.top = h / 2 / ppu + midY; cam.bottom = -h / 2 / ppu + midY; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      if (el && (w !== lw || h !== lh)) {   // 名前の 場所（島の 下）
        lw = w; lh = h; const v = new T.Vector3();
        el.querySelectorAll('.cells b').forEach((b, i) => { const c = cells[i]; if (!c) return; v.set(c.root.position.x, c.root.position.y - .95, 0).project(cam); b.style.left = (v.x + 1) / 2 * w + 'px'; b.style.top = (1 - v.y) / 2 * h + 'px'; });
      }
    },
    upd(dt) { t += dt; for (const c of cells) c.upd(c.o, t, dt); },
    relabel() { lw = 0; },
  };
}
