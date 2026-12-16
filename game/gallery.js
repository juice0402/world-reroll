// 見本の ページ（調整パネルの「見本」・?scene=pose／foe／gear）：ペンギンの ポーズ・敵・武器を 小さな 浮き島に ならべて 見る
// 2列 × 3段。名前は HTML（#gal）。同じ レンダラーで べつの 場面を 描く（拠点の 見本と 同じ やり方）
import { T, bx } from '../engine/core.js';
import { buildPenguin, dress, showSockets } from './penguin.js';
import { buildKeeper, animKeeper } from './keepers.js';
import { posePenguin } from './poses.js';
import { FOES, foeFrames } from './data/foes.js';
import { foeModel } from './foelook.js';
import { WEAPON_MODEL } from './data/models.js';
import { nameOf } from './data/words.js';
import { weaponParts } from './volume.js';

const TRAVELER = { weapon: 'ironSword', armor: 'cloth', acc: [] };
const GT = (() => { const v = new URLSearchParams(location.search).get('gt'); return v == null ? null : +v; })();
const peng = (gear = TRAVELER, ry = -.5) => () => { const pg = buildPenguin(true); dress(pg, gear); pg.g.rotation.y = ry; return pg; };
const loop = (t, len) => (t % len) / len;
const kp = (id, ry) => () => { const pg = buildKeeper(id); showSockets(pg); pg.g.rotation.y = ry; return pg; };
const kpA = (o, t, dt) => animKeeper(o, t, dt);
const gear = w => ({ weapon: w, armor: 'cloth', acc: [] }), wear = a => ({ weapon: 'ironSword', armor: a, acc: [] });
const swing = (o, t, dt) => { const u = loop(t, .9); posePenguin(o, { t, dt, sw: u < .3 ? 1 - u / .3 : 0, ch: u > .5 ? (u - .5) * 2 : 0, side: Math.floor(t / .9) & 1 }); }, idle = (o, t, dt) => posePenguin(o, { t, dt });
// 攻撃の くりかえし（len 秒ごとに 1回：ため ch 0→1 → 攻撃 sw 1→0）
const atk = (len) => (o, t, dt) => { const u = loop(t, len), p = Math.min(1, u * len / .2); posePenguin(o, { t, dt, sw: u * len < .2 ? 1 - p : 0, ch: u * len < .2 ? 0 : (u * len - .2) / (len - .2) }); };
// ページ：[名前, 作る, 動かす(物, t, dt)]
// 帽子や光輪と飛ぶ高さを含めて上の段の名前と重ならないようにする
const lineup = keys => keys.map(k => [FOES[k].name, () => {
  const d = FOES[k], o = foeModel(k);
  const peak = Math.max(...foeFrames(d).flat().map(b => b[4]+b[1]/2)) + (d.look?.fly || 0);
  o.g.scale.setScalar(Math.min(o.g.scale.x, 1.36 / peak));
  return o;
}, (o,t,dt) => o.anim(t,dt)]);
const PAGES = {
  pose: [
    ['待機', peng(), (o, t, dt) => posePenguin(o, { t, dt })],
    ['走る・止まる', peng(), (o, t, dt) => { const u = loop(t, 2.4); posePenguin(o, { t, dt, mv: u < 1.5 / 2.4, spd: 1.3 }); }],
    ['剣', peng(), atk(.8)],
    ['盾', peng(gear('roundShield')), atk(.9)],
    ['杖', peng(gear('oakStaff')), atk(.9)],
    ['弓', peng(gear('shortBow')), atk(.9)],
  ],
  pose2: [
    ['被弾', peng(), (o, t, dt) => { const u = loop(t, 1.4) * 1.4; posePenguin(o, { t, dt, hurt: Math.max(0, 1 - u / .35) }); }],
    ['盾で 受ける', peng(gear('roundShield')), (o, t, dt) => { const u = loop(t, 1.2) * 1.2; posePenguin(o, { t, dt, guard: Math.max(0, 1 - u / .3) }); }],
    ['必殺技', peng(), (o, t, dt) => { const u = loop(t, 2.2) * 2.2; posePenguin(o, { t, dt, ready: u > 1.4, spW: u < .22 ? u / .22 : 0, spR: u >= .22 ? (u - .22) / .6 : 9 }); }],
    ['ダウン → 起きる', peng(TRAVELER, .1), (o, t, dt) => { const u = loop(t, 3.2) * 3.2; if (u < 1.4) posePenguin(o, { t, dt, down: Math.min(1, u * 4) }); else posePenguin(o, { t, dt, pose: 'getup', k: Math.min(1, (u - 1.4) / 1.1) }); }],
    ['帰還', peng(TRAVELER, -.2), (o, t, dt) => posePenguin(o, { t, dt, pose: 'cheer' })],
    ['冒険終了', peng(TRAVELER, -.2), (o, t, dt) => posePenguin(o, { t, dt, pose: 'sit' })],
  ],
  friends: lineup(['shooter','slime','bee','owlMage','fireSpirit','crystalSprite']),
  lords: lineup(['bossBoar','bossFennec','bossGolem','bossFlame','bossSprout','bossPrism']),
  elites: lineup(['queenBee','giantScorp','snowHare','magmaBeetle','greatOwl','prismCrab']),
  foe: ['boar', 'bee', 'scorpion', 'fennec', 'bunny', 'golem'].filter(k => FOES[k]).map(k => [FOES[k].name || k, () => foeModel(k), (o, t, dt) => o.anim(t, dt)]),
  // ボスと 共鳴の 中ボス（?scene=bosses・ならびの ボタンは なし）
  bosses: ['bossBoar', 'bossFennec', 'bossGolem', 'magmaBeetle', 'greatOwl', 'prismCrab'].map(k => [FOES[k].name, () => foeModel(k), (o, t, dt) => o.anim(t, dt)]),
  foe4: ['necro', 'bone', 'bud', 'kiln', 'prism', 'bat'].map(k => [FOES[k].name, () => foeModel(k), (o, t, dt) => o.anim(t, dt)]),
  foe3: ['lavaBeetle', 'fireSpirit', 'leafSprite', 'owlMage', 'crystalCrab', 'crystalSprite'].map(k => [FOES[k].name, () => foeModel(k), (o, t, dt) => o.anim(t, dt)]),
  foe2: [['boar', 'wind', '踏み鳴らす'], ['bee', 'wind', 'ひく'], ['scorpion', 'wind', 'はさみ'], ['scorpion', 'wind2', '尾'], ['fennec', 'wind', 'かまえ'], ['golem', 'wind', '腕上げ']]
    .map(([k, f, n]) => [`${FOES[k].name} ${n}`, () => foeModel(k, f), (o, t, dt) => o.anim(t, dt)]),
  // 大型の動作見本 ?scene=titan／guardian。時刻指定は &gt=秒
  titan: ['bossBoar','bossFennec','bossGolem','bossFlame','bossSprout','bossPrism'].map(k => [FOES[k].name, () => foeModel(k), (o,t) => o.anim(t)]),
  guardian: ['queenBee','giantScorp','snowHare','magmaBeetle','greatOwl','prismCrab'].map(k => [FOES[k].name, () => foeModel(k), (o,t) => o.anim(t)]),
  // 装着点の 確かめ（指南書 44・?scene=rig）：色の 点＝装着点（赤 頭の てっぺん・黄 顔・緑 首・青 胸〜おなかの 前・紫 背中・橙 装飾品・白 握り）
  rig: [['鍛冶ペン 前', kp('smith', -.15), kpA], ['鍛冶ペン 横', kp('smith', -1.45), kpA], ['スキル屋', kp('scholar', -.3), kpA], ['宝石屋', kp('jeweler', -.3), kpA],
    ['師匠', kp('master', -.3), kpA], ['旅人と 装着点', () => { const pg = buildPenguin(true); dress(pg, TRAVELER); showSockets(pg); pg.g.rotation.y = -.6; return pg; }, (o, t, dt) => posePenguin(o, { t, dt })]],
  gear: [
    ['鉄の 剣', () => weapon('sword'), spin], ['鉄の 盾', () => weapon('shield'), spin], ['樫の 杖', () => weapon('staff'), spin], ['木の 弓', () => weapon('bow'), spin],
    ['フリッパー', peng(gear('leatherFlipper')), (o, t, dt) => { const u = loop(t, .5) * .5; posePenguin(o, { t, dt, sw: u < .2 ? 1 - u / .2 : 0, side: Math.floor(t / .5) & 1 }); }],
    ['ソリ', peng(gear('woodSled'), -.9), (o, t, dt) => posePenguin(o, { t, dt, mv: 1, mom: .8 })],
  ],
  // 指南書 40 の 系統（12/16）：かまえと 振り
  gear2: [
    ['双剣', peng(gear('twinBlades'), -0.5), (o, t, dt) => { const u = loop(t, .9); posePenguin(o, { t, dt, sw: u < .3 ? 1 - u / .3 : 0, ch: u > .5 ? (u - .5) * 2 : 0, side: Math.floor(t / .9) & 1 }); }],
    ['聖鈴', peng(gear('bellRelic'), -0.5), (o, t, dt) => { const u = loop(t, .9); posePenguin(o, { t, dt, sw: u < .3 ? 1 - u / .3 : 0, ch: u > .5 ? (u - .5) * 2 : 0, side: Math.floor(t / .9) & 1 }); }],
    ['槍', peng(gear('ironSpear'), -0.5), (o, t, dt) => { const u = loop(t, .9); posePenguin(o, { t, dt, sw: u < .3 ? 1 - u / .3 : 0, ch: u > .5 ? (u - .5) * 2 : 0, side: Math.floor(t / .9) & 1 }); }],
    ['斧', peng(gear('woodAxe'), -0.5), (o, t, dt) => { const u = loop(t, .9); posePenguin(o, { t, dt, sw: u < .3 ? 1 - u / .3 : 0, ch: u > .5 ? (u - .5) * 2 : 0, side: Math.floor(t / .9) & 1 }); }],
    ['ハンマー', peng(gear('ironHammer'), -0.5), (o, t, dt) => { const u = loop(t, .9); posePenguin(o, { t, dt, sw: u < .3 ? 1 - u / .3 : 0, ch: u > .5 ? (u - .5) * 2 : 0, side: Math.floor(t / .9) & 1 }); }],
    ['石弓', peng(gear('woodCrossbow'), -0.9), (o, t, dt) => { const u = loop(t, .9); posePenguin(o, { t, dt, sw: u < .3 ? 1 - u / .3 : 0, ch: u > .5 ? (u - .5) * 2 : 0, side: Math.floor(t / .9) & 1 }); }],
  ],
  // 指南書 40 の さいごの 4系統と、指南書 41 の 防具の のこり（12/16）
  gear3: [['鉄球', peng(gear('steelBall'), -.5), swing], ['投網', peng(gear('fisherNet'), -.5), swing], ['雪玉砲', peng(gear('snowCannon'), -.9), swing], ['魚型ブーメラン', peng(gear('woodFish'), -.5), swing],
    ['無彩の鉄衣', peng(wear('plainIron'), -.4), idle], ['星晶の守衣', peng(wear('starVest'), -.4), idle]],
  wear2: ['fireGuard', 'dawnMail', 'spiritWeave', 'gliderCoat', 'gatherApron'].map(a => [nameOf(a), peng(wear(a), -.4), idle]),
};
export const GAL_PAGES = Object.keys(PAGES);
// 下の ならびの ボタンの 名前（PAGES の ページ ぜんぶ・ここに ない ページは 鍵の まま）。ボタンは labels() が #gal nav に 作る
export const GAL_LABEL = { pose: '動き', pose2: 'しぐさ', foe: '敵', foe3: '敵2', foe4: '敵3', foe2: '予告', friends: 'ざこ', lords: '界主', elites: '中ボス', bosses: 'ボス', titan: '界主の技', guardian: '中ボスの技', rig: '装着点', gear: '武器', gear2: '武器2', gear3: '武器3', wear2: '防具2' };
function weapon(m) {
  const g = new T.Group(), inner = new T.Group(); g.add(inner); for (const b of weaponParts(m, inner, true) || []) bx(inner, ...b, null, true);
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
    for (const c of cells) { c.o.dispose?.(); scene.remove(c.root); } cells.length = 0;
    PAGES[page].forEach(([name, make, upd], i) => {
      const root = new T.Group(), col = i % 2, row = i / 2 | 0; root.position.set((col - .5) * SX, (1 - row) * SY - .3, 0);
      const is = new T.Group(); isle(is); root.add(is);
      const o = make(); root.add(o.g); scene.add(root); cells.push({ root, o, upd, name });
    });
    labels();
  }
  function labels() {
    el = el || document.getElementById('gal'); if (!el) return;
    const nav = el.querySelector('nav'); if (nav && !nav.querySelector('[data-g]')) nav.insertAdjacentHTML('afterbegin', GAL_PAGES.map(k => `<button type="button" data-g="${k}">${GAL_LABEL[k] || k}</button>`).join(''));
    el.querySelector('.cells').innerHTML = cells.map(c => `<b>${c.name}</b>`).join('');
    el.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', b.dataset.g === page));
    const on = el.querySelector('nav .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });   // えらんだ ボタンを 見える 所へ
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
    upd(dt) { if (GT != null) { t = GT; dt = 0; } else t += dt; for (const c of cells) c.upd(c.o, t, dt); },   // ?gt=秒 で 止めて 撮る（確かめ用）
    relabel() { lw = 0; },
  };
}
