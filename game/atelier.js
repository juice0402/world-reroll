import { starButton,mark,wearButton,equippedPreview,isNew,emptyKit } from './shopKit.js';
import { shopOrigin } from './base.js';
import { starLines } from './legendLink.js';
// お店の 新しい 画面（指南書 46・どの お店かは data/shops.js の ui46・広げる 手順は docs/SHOPS.md）：上 36% に 工房・金の タブ・横 1段の 一覧（5こ目からは 横に 送る）・えらんだ 品の 展示（苔の 台座の 上で 回る・指で 回せる）・必要素材・八角の 金の「解放」
// 解放は 店主の 動きの 打点に 合わせる（shops.js の beat・鍛冶屋は 金づち 1.2秒）：押してから 0.42秒 より 先の 打点を 予約 → 待つ 字（words.js の wait・品物の 変更と 再押下は とめる）→ 当たった こまで 1回だけ 解放 → 展示が 0.78秒で 1回転・あたたかい 光と 火花 24。beat 0 は 0.42秒 あと
// 素材を 使うのは 当たった こまの 1回だけ（build.js の unlock）。とちゅうで 画面を はなれたら 何も 使わずに やめる
import { T, batch } from '../engine/core.js';
import { SAVE } from './build.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { lines, wnote, actLine } from './describe.js';
import { GEAR } from './data/gear.js';
import { SPECIALS } from './data/kit.js';
import { SHOP_LOOK } from './data/shops.js';
import { iconImg, iconModel, spinIcon } from './icons.js';
import { GY } from './glyphs.js';
import { CLOCK } from './forge.js';
import { U, UI, esc, dataOf, shopStock, canBuy, render, finishUnlock } from './base.js';

export const ATELIER = new Proxy({}, { get: (_, k) => !!(SHOP_LOOK[k] && SHOP_LOOK[k].ui46) });   // 46 の 形の お店（表を その場で かえても 効く＝点検の 道具が 試しに 広げられる）
const TAB_GY = { weapon: GY.sword, armor: GY.shield, acc: GY.plus, custom: GY.gear, skill: GY.tree, special: GY.burst };   // タブの しるし
const FX = { pend: null, at: 0, from: 0, t: 0, shine: -9, turn: 0, held: null, pid: null, cur: '' };
export const forging = () => !!FX.pend;
export const forgeShow = () => !!FX.pend || FX.t - FX.shine < 1.2;   // 鍛える 演出と 仕上がりの 光の 間（拠点の 描く 回数を へらさない＝thrift.js）
// 次の描画まで待つと、すでに別の店に入り直していることがある。
export function leaveAtelier() {
  FX.pend = FX.held = FX.pid = null;
  FX.shine = -9;
}

// 画面（pageshop.js の shopPage から）
export function atelierPage(sayHtml) {
  hook();
  const tabs = shopStock(UI.shop), ti = Math.min(UI.tab, tabs.length - 1), [, all] = tabs[ti], ids=UI.buyOnly?all.filter(canBuy):all, busy = !!FX.pend;
  const pick = UI.spick && ids.includes(UI.spick) ? UI.spick : ids.find(id => !SAVE.own[id]) || ids[0];

  const tabH = `<div class="atabs">${tabs.map(([t], i) => `<button type="button" class="${i === ti ? 'on' : ''}" data-a="tab" data-i="${i}"${busy ? ' disabled' : ''}>${TAB_GY[t] || ''}<span>${WORDS.tab[t]}</span></button>`).join('')}</div>`;   // タブが 1つでも 段は 出す（5段の 高さの 比が ずれない）
  if(!pick)return `<div id="st3d" class="sst at" data-full="1"></div><div class="pnl shop at">${tabH}${emptyKit}</div>`;
  const d = dataOf(pick), own = !!SAVE.own[pick], cost = d.cost || {};
  const cells = ids.map(id => `<button type="button" class="acell${(GEAR[id]?.cost?.starHeart||GEAR[id]?.crown)?' starGear':''}${id === pick ? ' sel' : ''}" data-a="spick" data-id="${id}" aria-label="${esc(nameOf(id))}" aria-pressed="${id === pick}"${busy ? ' disabled' : ''}>${iconImg(id, dataOf(id).fx)}${mark(id)}${isNew(id)?'<i class="kitNew">新</i>':''}${SAVE.own[id] ? `<span class="ck">${GY.check}</span>` : canBuy(id) ? '<span class="can"></span>' : ''}</button>`).join('');
  const sub = allLines(pick).slice(0, 3).map(l => `<span>${esc(l)}</span>`).join('');
  const [waitL, waitB] = WORDS.wait[UI.shop] || WORDS.wait.smith;
  const miss = Object.keys(cost).find(m => (SAVE.mats[m] || 0) < cost[m]);
  const tip = busy ? waitL : own ? U.unlocked : miss ? fill(U.leftN, { m: nameOf(miss), n: cost[miss] - (SAVE.mats[miss] || 0) }) : '';
  const mats = Object.keys(cost).map(m => { const have = SAVE.mats[m] || 0, short = !own && have < cost[m];
    return `<button type="button" class="amat" data-a="matinfo" data-id="${m}">${iconImg(m)}<span><small>${esc(nameOf(m))}</small><strong class="${short ? 'short' : ''}">${own ? fill(U.usedN, { n: cost[m] }) : `${have} / ${cost[m]}`}</strong></span></button>`; }).join('');
  const preview=own?equippedPreview(pick,shopOrigin()):'';
  const btn = own ? wearButton(pick,shopOrigin())
    : `<button type="button" class="gold oct${canBuy(pick) ? '' : ' off'}" data-a="unlock" data-id="${pick}"${busy ? ' disabled' : ''}>${busy ? waitB : U.unlock}</button>`;
  return `<div id="st3d" class="sst at" data-full="1">${sayHtml}</div>
    <div class="pnl shop at">${tabH}<div class="arow">${cells}</div>
      <div class="ashow"><canvas id="aShow" data-id="${pick}" aria-label="${esc(U.spinHint)}"></canvas><div class="ainfo" data-a="iteminfo" data-id="${pick}"><h3${nameOf(pick).length > 6 ? ' class="lng"' : ''}>${esc(nameOf(pick))}</h3><p>${sub}</p><em class="amore">${U.moreT}</em><span class="atip" role="status">${esc(tip)}</span></div></div>
      ${preview||`<div class="afoot"><div class="lb"><b>${U.needT}</b><i></i></div><div class="acost">${mats}</div></div>`}
      <div class="abtn">${btn}${starButton(pick,busy)}</div></div>`;
}

// 品の 説明の 行（ぜんぶ）。展示の 右は はじめの 3行まで・あふれたら「全文」の 印（updAtelier）→ タップで シートに 全文
const allLines = id => { const d = dataOf(id); return (SPECIALS[id] ? [actLine(d.act), fill(U.cdSec, { n: d.cd })] : [wnote(GEAR, id), ...lines(d.fx), ...starLines(id,SAVE)]).filter(Boolean); };
export const itemInfo = id => `<div class="amatI">${iconImg(id, dataOf(id).fx, 'ic big')}${allLines(id).map(l => `<p>${esc(l)}</p>`).join('')}</div>`;

// 素材を タップ：名前・入手先（全文）・持っている 数（base.js の シート）
export function matInfo(m) {
  const from = WORDS.from[m] ? fill(WORDS.fromT, { w: WORDS.from[m] }) : '';
  return `<div class="amatI">${iconImg(m, null, 'ic big')}<p>${esc(from)}</p><p>${fill(U.haveN, { n: SAVE.mats[m] || 0 })}</p></div>`;
}

// 解放を 押した（base.js の doUnlock から・素材の たりるかは もう 見た）
export function forgeAt(id) {
  if (FX.pend) return;
  UI.spick = id;   // 解放した 品を えらんだ まま（つぎの 品へ 飛ばない）
  const p = SHOP_LOOK[UI.shop].beat;   // 打点の 周期（鍛冶屋は 金づち 1.2秒・forge.js の CLOCK）
  FX.pend = id; FX.from = FX.t; FX.at = p ? Math.ceil((CLOCK.t + .42) / p) * p : Infinity;
  render();
}

// 展示の 3D（べつの 小さな レンダラーで 描いて、画面の canvas に 写す。canvas は 画面を 作り直す たびに かわるので）
let R2 = null, scene, cam, hold, flash, bits, size = '';
const MODELS = new Map();
function init() {
  R2 = new T.WebGLRenderer({ alpha: true, antialias: true });
  R2.debug.checkShaderErrors = false;   // シェーダーの 記録を 毎回 読まない（つまりを へらす）
  R2.setPixelRatio(1); R2.setClearColor(0x000000, 0);
  scene = new T.Scene(); cam = new T.OrthographicCamera();
  const key = new T.DirectionalLight(0xffefdb, 2.35); key.position.set(-3, 4, 3);
  scene.add(key, new T.HemisphereLight(0xfff5ee, 0xb48f88, 1.55));
  flash = new T.PointLight(0xffbc4a, 0, 4); flash.position.set(0, .4, 1.3);
  hold = new T.Group(); scene.add(stand(), flash, hold);
  const box = new T.BoxGeometry(.035, .035, .035);
  bits = Array.from({ length: 24 }, (_, i) => { const b = new T.Mesh(box, new T.MeshBasicMaterial({ color: i % 2 ? 0xffda75 : 0xfff1cf })); b.visible = false; scene.add(b); return b; });
}
// 苔の 台座（石の 段と 苔・小さな 花）
function stand() {
  const g = new T.Group(), b = [];
  for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) {
    const r = Math.hypot(x, z * 1.24), n = (x * 13 + z * 7 + 80) % 5; if (r > 4.35) continue;
    b.push([.194, .15 + n * .02, .194, x * .196, -.91 - n * .01, z * .196, [0x776d6d, 0xc1a68b, 0x998576, 0x897876, 0xb8a497][n]]);
    if (r > 2.7 && n < 3) b.push([.19, .042, .19, x * .196, -.814, z * .196, [0x849237, 0x79903e, 0xb0b950][n]]);
    if (r > 3.3 && n === 1) b.push([.053, .13, .05, x * .196, -.74, z * .196, 0x96ad41], [.07, .056, .07, x * .196, -.66, z * .196, 0xffcb4a]);
  }
  batch(b, g); return g;
}
function modelOf(id) {
  let g = MODELS.get(id); if (g) return g;
  g = new T.Group(); const m = iconModel(id, dataOf(id).fx); m.scale.multiplyScalar(.8); g.add(m); MODELS.set(id, g); return g;   // 台座の 上に 浮く 大きさ
}

// 1こま（main.js から・拠点の とき）
export function updAtelier(dt) {
  FX.t += dt;
  if (FX.pend) {
    if (UI.page !== 'shop' || !ATELIER[UI.shop]) FX.pend = null;   // 画面を はなれた：何も 使わずに やめる
    else if (CLOCK.t >= FX.at || (FX.at === Infinity && FX.t - FX.from >= .42) || FX.t - FX.from > 2) { const id = FX.pend; FX.pend = null; if (finishUnlock(id, null, true)) FX.shine = FX.t; }   // 当たった こま（工房が 止まって いても 2秒で）
  }
  const cv = document.getElementById('aShow'); if (!cv || !cv.offsetParent) return;
  const tx = cv.parentNode.querySelector('.ainfo p'); if (tx && !tx.dataset.c) { tx.dataset.c = 1; tx.parentNode.classList.toggle('cut', allLines(cv.dataset.id).length>3 || tx.scrollHeight > tx.clientHeight + 2); }   // 説明が あふれた：全文の 印
  if (!R2) init();
  const k = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  if (size !== w + 'x' + h) { size = w + 'x' + h; R2.setSize(w, h, false); }
  const a = w / h, cw = Math.max(2.04, 2.24 * a), y = -.035;
  Object.assign(cam, { left: -cw / 2, right: cw / 2, top: cw / a / 2, bottom: -cw / a / 2, near: .1, far: 50 }); cam.position.set(0, y + 2.12, 10); cam.lookAt(0, y, 0); cam.updateProjectionMatrix();
  const id = cv.dataset.id; if (FX.cur !== id) { hold.clear(); hold.add(modelOf(id)); FX.cur = id; FX.turn = 0; if (!FX.pend) FX.shine = -9; }
  const m = hold.children[0], age = FX.t - FX.shine, burst = Math.max(0, 1 - age / .78);
  spinIcon(m, FX.turn + .34 * Math.sin(FX.t * 1.24) + Math.PI * 2 * (1 - burst * burst), -.32);
  m.position.y = .065 + .027 * Math.sin(2 * FX.t) + .125 * Math.sin(burst * Math.PI);
  flash.intensity = burst * burst * 15;
  bits.forEach((b, i) => { b.visible = burst > 0; if (!b.visible) return; const an = i * 2.4, r = .22 + age * (1 + i % 5 * .22); b.position.set(Math.sin(an) * r, -.36 + age * (2 + i % 7 * .5) - age * age * 4, Math.cos(an) * r); b.scale.setScalar(burst * 1.6); });
  R2.render(scene, cam);
  const c2 = cv.getContext('2d'); c2.clearRect(0, 0, w, h); c2.drawImage(R2.domElement, 0, 0);
}

// 展示を 指で 回す（よこ 1点で 0.023 ラジアン・たての 送りは じゃましない）
let hooked = false;
function hook() {
  if (hooked) return; hooked = true;
  document.addEventListener('pointerdown', e => { if (e.target.id === 'aShow') { FX.held = e.clientX; FX.pid = e.pointerId; } });
  document.addEventListener('pointermove', e => { if (FX.held !== null && e.pointerId === FX.pid) { FX.turn += (e.clientX - FX.held) * .023; FX.held = e.clientX; } });
  const up = e => { if (e.pointerId === FX.pid) FX.held = null; };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
}
