// 拠点：ページの 切りかえ・タップの ふりわけ・解放と つけかえ・成績。ページの 中身は basepages.js・pagegear.js・pageshop.js
// ページ：home ホーム／gear 装備／chg 変更の 一覧／det くわしく／cus カスタム／tree スキルツリー／shop お店／go 出撃／set 設定
// 素材で 解放するのは お店だけ（12/15 しょーくん）。装備の 画面は つけるだけ。カスタムは 枠に おぼえる
import { SAVE, save, calc, unlock, canPay, setCustom, pointsLeft, HOLE_OWNER } from './build.js';
import { STARTERS } from './data/starter.js';
import { starterPage, previewWeapon } from './starter.js';
import { pageMotion, leaveBase } from './uiMotion.js';
import { slots, snapshot, restorePreset, preview } from './preset.js';
import { pointsAll } from './build.js';
import { relics } from './data/legend.js';
import { availableGear } from './guideRecord.js';
import { TUNE } from './data/tune.js';
import { GEAR, GEAR_IDS } from './data/gear.js';
import { CUSTOMS, SKILLS, SPECIALS, CUSTOM_IDS, SKILL_IDS, SPECIAL_IDS } from './data/kit.js';
import { TREE, NODES } from './data/tree.js';
import { WEAPONS } from './data/weapons.js';
import { linkChange, linkSummary, linksHtml, sourceName } from './synergy.js';
import { BASE8, STAT_IDS, STATS } from './data/stats.js';
import { stocked, nextStock, displayStock } from './catalog.js';
import { DIMS, SPECIAL_MATS } from './data/dims.js';
import { allowed, interval, unlocked } from './difficulty.js';
import { BOSS_MATS } from './data/bosses.js';
import { ROOK } from './data/tune.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { lines, actLine, statText } from './describe.js';
import { sfx, chime } from './sound.js';
import { iconImg } from './icons.js';
import { GY } from './glyphs.js';
import { homePage, goPage, diffPage, setPage, resPage } from './basepages.js';
import { gearPage, chgPage, detPage, cusPage } from './pagegear.js';
import { shopPage, treePage } from './pageshop.js';
import { ATELIER, forgeAt, forging, leaveAtelier, matInfo, itemInfo } from './atelier.js';

export const $ = id => document.getElementById(id), U = WORDS.ui;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const MAT_IDS = []; for (const k in DIMS) for (const m of [DIMS[k].drop.id, DIMS[k].rare.id]) if (!MAT_IDS.includes(m)) MAT_IDS.push(m);
for (const m in BOSS_MATS) MAT_IDS.push(m);   // ボスと 中ボスの 固有の 素材
for (const m in SPECIAL_MATS) MAT_IDS.push(m);   // 星のかけら
const RARE = new Set(Object.values(DIMS).map(D => D.rare.id));
export const UI = { page: 'home', slot: 'weapon', pick: null, hole: 0, cpick: null, shop: 'smith', tab: 0, spick: null, node: 'a1', wk: 'all', said: '', saidT: 0, start: 0, rsel: [], rArm: 0 };
let O = {}, hist = [], lastPage = '', lastKey = '', calmT = 0, calmLast = -1e9;
export const basePage = () => UI.page;
// 2度押しで 決める：1回目で 構え（'arm'）→ 前の 押下から TUNE.armGap 秒 あけた 押下で 決める（'go'）。連打の あいだは 'wait' で 待ちが のびる
export function arm2(o, k) {
  const t = performance.now(); if (!o[k]) { o[k] = o[k + 'L'] = t; return 'arm'; }
  const ok = t - o[k + 'L'] >= TUNE.armGap * 1000; o[k + 'L'] = t; return ok ? 'go' : 'wait';
}
// 画面が かわった あと TUNE.calmSec 秒は タップを 受けない（同じ 所の 連打が 次の 画面の ボタンに とどかない）。
// そのあとも 連打（前の タップから TUNE.mashGap 秒 より 短い）の あいだは 受けない。ふつうに 押しなおせば すぐ 受ける
const calm = () => { calmT = performance.now() + TUNE.calmSec * 1000; calmLast = -1e9; };
function calmed() {
  if (!calmT) return false;
  const t = performance.now(), mash = t - calmLast < TUNE.mashGap * 1000; calmLast = t;
  if (t < calmT || mash) return true;
  calmT = 0; return false;
}

export function mountBase(o) {
  O = o; $('base').addEventListener('click', onClick); $('pause').addEventListener('click', onClick);
  for (const el of [$('base'), $('pause')]) el.addEventListener('input', onRange);
}
// つまみ（効果音・スティックの 濃さ）：動かすと すぐ うつす
function onRange(e) {
  const t = e.target; if (t.dataset.a !== 'range') return;
  SAVE.opt = Object.assign({}, SAVE.opt, { [t.dataset.k]: +t.value }); save(); t.style.setProperty('--p', ((t.value - t.min) / (t.max - t.min) * 100).toFixed(0) + '%');
  O.onOpt && O.onOpt(true);
}
export function showBase(p) { if (p) { UI.page = p; hist = []; } $('base').hidden = false; calm(); render(); }
export function hideBase() { leaveAtelier(); lastPage = ''; leaveBase(); $('base').hidden = true; closeSheet(); }

// どの 枠か：weapon armor acc0 acc1 skill0〜2 special hole0〜7
export const famOf = k => k.startsWith('acc') ? 'acc' : k.startsWith('skill') ? 'skill' : k.startsWith('hole') ? 'custom' : k;
export const slotWord = k => k === 'acc0' ? WORDS.slot.acc + '1' : k === 'acc1' ? WORDS.slot.acc + '2' : k.startsWith('skill') ? WORDS.slot.skill + (+k[5] + 1)
  : k.startsWith('hole') ? slotWord(HOLE_OWNER[+k.slice(4)]) + 'の' + U.hole : WORDS.slot[k];
export const holesOf = k => HOLE_OWNER.map((o, h) => o === k ? h : -1).filter(h => h >= 0);
export function cur(k) {
  const g = SAVE.gear;
  if (k === 'weapon' || k === 'armor') return g[k];
  if (k.startsWith('acc')) return g.acc[+k[3]];
  if (k.startsWith('skill')) return SAVE.skills[+k[5]];
  if (k === 'special') return SAVE.special;
  return SAVE.custom[+k.slice(4)];
}
export function listFor(k) {
  return allFor(k).filter(id=>stocked(id,SAVE));
}
function allFor(k) {
  const f = famOf(k);
  if (f === 'weapon' || f === 'armor' || f === 'acc') return GEAR_IDS.filter(id => GEAR[id].slot === f && availableGear(id,SAVE));
  return f === 'skill' ? SKILL_IDS : f === 'special' ? SPECIAL_IDS : CUSTOM_IDS;
}
// ほかの 枠で 使っているか（同じ 物は 1か所だけ）
export function where(k, id) {
  const fam = k.startsWith('acc') ? ['acc', SAVE.gear.acc] : k.startsWith('skill') ? ['skill', SAVE.skills] : k.startsWith('hole') ? ['hole', SAVE.custom] : null;
  if (!fam) return null; const i = fam[1].indexOf(id); return i >= 0 && fam[0] + i !== k ? fam[0] + i : null;
}
function put(k, id) {
  const g = SAVE.gear;
  if (k === 'weapon' || k === 'armor') g[k] = id;
  else if (k.startsWith('acc')) { const j = g.acc.indexOf(id); if (id && j >= 0) g.acc[j] = null; g.acc[+k[3]] = id; }
  else if (k.startsWith('skill')) { const j = SAVE.skills.indexOf(id); if (id && j >= 0) SAVE.skills[j] = null; SAVE.skills[+k[5]] = id; }
  else if (k === 'special') SAVE.special = id;
  else setCustom(+k.slice(4), id);
  save();
}
export const removable = k => k !== 'weapon' && k !== 'special';
export const dataOf = id => GEAR[id] || CUSTOMS[id] || SKILLS[id] || SPECIALS[id];
// どの お店で 解放するか
export const shopOf = id => GEAR[id] ? (GEAR[id].slot === 'acc' ? 'jeweler' : 'smith') : CUSTOMS[id] ? 'jeweler' : SKILLS[id] ? 'scholar' : 'master';
export const SHOP_TABS = {
  get smith() {
    const weapons = listFor('weapon');
    if (availableGear(relics[0],SAVE)) weapons.sort((a,b)=>Number(relics.includes(b))-Number(relics.includes(a)));
    return [['weapon', weapons], ['armor', listFor('armor')]];
  },
  scholar: [['skill', SKILL_IDS]], jeweler: [['acc', GEAR_IDS.filter(id => GEAR[id].slot === 'acc')], ['custom', CUSTOM_IDS]], master: [['special', SPECIAL_IDS]],
};
// 店のタブ構成は固定。入場ごとに到達記録から品ぞろえを作り直す。
export function nextDelivery(shop) {
  return nextStock(SHOP_TABS[shop].map(([tab])=>[tab,allFor(tab)]),SAVE);
}
export function shopStock(shop) {
  return SHOP_TABS[shop].map(([tab,ids])=>[tab,displayStock(ids,SAVE)]);
}
// みじかい 説明（名前の 下の 1行）
export function tagOf(id) {
  const d = dataOf(id); if (!d) return '';
  if (SPECIALS[id]) return fill(U.cdSec, { n: d.cd });
  const l = lines(d.fx)[0] || '';
  return GEAR[id] && GEAR[id].slot === 'weapon' ? WORDS.kind[GEAR[id].kind] + (l ? '・' + l : '') : l;
}
// 武器の 数字（行に）
export function wpnRows(kind) {
  const W = WEAPONS[kind], r = [[U.kind, WORDS.kind[kind]], [U.rate, fill(U.rateV, { n: W.rate })], [U.mult, fill(U.multV, { n: Math.round(W.mult * 100) })], [U.reachT, fill(U.reachV, { n: W.kind === 'arc' ? W.reach : W.range })]];
  if(kind==='gemspit')r.push(['貫通で跳弾追加','分裂で破裂強化']);
  if(kind==='choir'){r[1][0]='鈴を鳴らす速さ';r[2][0]='こぺんの一撃';}
  if(kind==='nestbox'){r[1][0]='1台の速さ';r.push(['設置',ROOK.nest.life+'秒・最大'+ROOK.nest.max+'台']);}
  if(kind==='voice')r.push(['こだま',ROOK.voice.beat+'回ごと']);
  if (W.pierce) r.push([U.pierceT, W.pierce]); return r;
}
export function wpnLines(kind) {
  const W = WEAPONS[kind];
  let s = fill(U.wpn, { kind: WORDS.kind[kind], rate: W.rate, mult: Math.round(W.mult * 100) });
  s += W.kind === 'arc' ? fill(U.reach, { r: W.reach }) : fill(U.range, { r: W.range });
  if (W.pierce) s += fill(U.pierceW, { n: W.pierce });
  return [s];
}
// 素材の カード（アイコン・名前・持っている数／いる数）
export const matCard = (m, need) => { const have = SAVE.mats[m] || 0, ok = need == null || have >= need;
  const src = !ok && WORDS.from[m] ? `<em class="src">${esc(fill(WORDS.fromT, { w: WORDS.from[m] }))}</em>` : '';   // たりない ときは 入手先
  return `<div class="mc${ok ? '' : ' short'}${RARE.has(m) ? ' rare' : ''}">${iconImg(m)}<span><small>${esc(nameOf(m))}</small><b>${need == null ? have : `${have}/${need}`}</b>${src}</span></div>`; };
// 比べる：今と、k に id を つけた とき（ふえた・へった ステータス）
export function diffOf(k, id) {
  const f = famOf(k); if (f === 'custom' || f === 'special') return [];
  const S1 = JSON.parse(JSON.stringify(SAVE));
  if (k === 'weapon' || k === 'armor') S1.gear[k] = id; else if (f === 'acc') { const j = S1.gear.acc.indexOf(id); if (j >= 0) S1.gear.acc[j] = null; S1.gear.acc[+k[3]] = id; }
  else { const j = S1.skills.indexOf(id); if (j >= 0) S1.skills[j] = null; S1.skills[+k[5]] = id; }
  const a = calc().S, b = calc(S1).S, out = [];
  for (const s of STAT_IDS) { const d = b[s] - a[s]; if (Math.abs(d) > .05) out.push([s, d]); }
  return out.sort((x, y) => BASE8.includes(y[0]) - BASE8.includes(x[0])).slice(0, 4);
}
export const diffHtml = list => list.length ? list.map(([s, d]) => `<span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${esc(WORDS.stat[s])} ${statText(s, Math.abs(d))}</span>`).join('') : `<span class="st">${U.same}</span>`;

// ページの 行き来
export function nav(p, patch) { hist.push(UI.page); UI.page = p; Object.assign(UI, patch || {}); sfx('tap'); closeSheet(); render(); }
function back() { UI.page = hist.pop() || 'home'; sfx('back'); closeSheet(); render(); }

const TITLE = { diff: () => U.diffT, gear: () => U.gear, chg: () => fill(U.chgT, { s: WORDS.tab[famOf(UI.slot)] }), det: () => fill(U.detT, { s: WORDS.tab[famOf(UI.slot)] }), cus: () => U.cusT, tree: () => U.treeT, shop: () => WORDS.shop[UI.shop], go: () => U.goT, set: () => U.setT };
let starter = STARTERS[0], previewGear;
const PAGES = { starter: starterPage, diff: diffPage, res: resPage, home: homePage, gear: gearPage, chg: chgPage, det: detPage, cus: cusPage, tree: treePage, shop: shopPage, go: goPage, set: setPage };
let action = null, lastShop;
export function render() {
  if (lastPage === 'shop' && (UI.page !== 'shop' || lastShop !== UI.shop)) leaveAtelier();
  lastShop = UI.shop;
  const p = UI.page, b = $('base'); b.dataset.p = p; b.dataset.forge = p === 'shop' && UI.shop === 'smith' ? 'yes' : 'no'; $('app').classList.toggle('athome', p === 'home');
  $('bTitle').textContent = TITLE[p] ? TITLE[p]() : '';
  $('bX').innerHTML = p === 'tree' ? `<span class="ptx">${U.pts}<b>${pointsLeft()}</b></span>` : p === 'gear' ? `<button type="button" class="mini" data-a="stats">${GY.stats}<span>能力・連携</span></button>`
    : p === 'shop' ? `<button type="button" class="mini" data-a="mats">${iconImg('leaf')}<span>${U.mats}</span></button>` : '';
  if (p === 'diff' && unlocked(SAVE.unlock) >= interval * 3) {
    const topRoll = unlocked(SAVE.unlock);
    $('bX').innerHTML = `<button type="button" class="mini glass" data-a="diff" data-n="${topRoll}">${U.highest} ${topRoll}</button>`;
  }
  if (p === 'gear') $('bX').insertAdjacentHTML('afterbegin', `<button type="button" class="mini" data-a="presets">${GY.redo}<span>${U.presetT}</span></button>`);
  // 同じ ページ・同じ タブで えらび直す ときは 一覧の 送り位置を そのまま（下の 品を えらんでも 先頭に もどらない）
  const pg = $('bpage'), SC = '.scroll,.pnl,.arow,#sList', key = [p, UI.shop, UI.tab, UI.wk, UI.slot, UI.hole].join(':');
  const keep = key === lastKey ? [...pg.querySelectorAll(SC)].map(e => [e.scrollTop, e.scrollLeft]) : null, top = b.scrollTop;
  pg.innerHTML = PAGES[p]();
  if (p === 'starter') {
    previewGear = { ...SAVE.gear, weapon: starter.id };
    previewWeapon(pg, starter);
  }
  if (keep) { pg.querySelectorAll(SC).forEach((e, i) => { if (keep[i]) [e.scrollTop, e.scrollLeft] = keep[i]; }); b.scrollTop = top; } else if (p !== lastPage) b.scrollTop = 0;
  if (p === 'diff') {
    const row = pg.querySelector('.tierRows'), active = row.querySelector('.sel');
    const y = active.offsetTop - row.scrollTop;
    if (!keep || y < 0 || y + active.offsetHeight > row.clientHeight)
      row.scrollTop = active.offsetTop - (row.clientHeight - active.offsetHeight) / 2;
  }
  const sel = pg.querySelector('.arow .sel'); if (sel) { const row = sel.parentNode, l = sel.offsetLeft - row.offsetLeft; if (l < row.scrollLeft || l + sel.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = l - (row.clientWidth - sel.offsetWidth) / 2; }   // えらんだ 品は 一覧の 見える 所に
  lastKey = key;
  pageMotion(p,p !== lastPage,action?.a === 'back',action);
  lastPage = p;
}

// どこに 3D を 描くか（main.js の 1こまで 見る）：mode・ぼかし・置く 所・着せる 装備
export function stageInfo() {
  const p = UI.page, el = $('st3d'), h = window.innerHeight;
  const mode = p === 'shop' ? 'shop:' + UI.shop : el && el.dataset.m === 'pen' ? 'pen' : 'none';
  // お店は 工房を くっきり・まわりの 景色は うすく やわらかく（全体を 強く ぼかさない・指南書 43）
  const won = p === 'res' && SAVE.last && SAVE.last.ok;   // 帰還成功は 晴れて ぴょん・冒険終了は 夕方で すわる
  const blur = p === 'res' ? (won ? 'soft' : 'dusk') : p === 'starter' || p === 'home' || p === 'go' || p === 'diff' || p === 'set' || p === 'shop' ? 'soft' : 'deep', pose = p === 'res' ? (won ? 'cheer' : 'tired') : '';
  let gear = p === 'starter' ? previewGear : SAVE.gear;
  if (p === 'det' && UI.pick && GEAR[UI.pick]) { const k = UI.slot; gear = JSON.parse(JSON.stringify(SAVE.gear)); if (k.startsWith('acc')) gear.acc[+k[3]] = UI.pick; else gear[k] = UI.pick; }
  if (!el || mode === 'none') return { mode: 'none', blur, cy: h * .4, hh: h * .5, cw: 300, gear, pose };
  const r = el.getBoundingClientRect();
  if (el.dataset.full) {   // 指南書 46：工房は 画面の 上 36%（720 以下は 34%）・見本と 同じ 大きさ（よこ 4.22 か 高さ 1.39 分の 3.03 の 広い 方）。下の 画面の 形に よらず どの お店も 同じ わく（data/shops.js の stage）
    const b = h * (h <= 720 ? .34 : .36), ppu = r.width / Math.max(4.22, 3.03 * r.width / b);
    return { mode, blur, cy: b / 2 + .13 * ppu, hh: ppu * 3.47 / .98 + 1, cw: ppu * 5.08 / .96, gear, pose };
  }
  return { mode, blur, cy: r.top + r.height * (mode === 'pen' ? .56 : .5), hh: r.height, cw: r.width * (+el.dataset.cw || 1), gear, pose };
}

// 解放（お店で）：素材を はらって 店主が よろこぶ・きらきら
function doUnlock(id, btn) {
  if (forging()) return;
  if (ATELIER[UI.shop] && canBuy(id)) { forgeAt(id); return; }   // 指南書 46：金づちの 一打に 合わせて（atelier.js）
  finishUnlock(id, btn);
}
// 素材を はらって 解放（1回だけ）。quiet：展示が 回るので 店主の ぴょんと きらきらは なし
export function finishUnlock(id, btn, quiet) {
  if (!unlock(id)) { sfx('hurt'); toast(U.short); render(); return false; }
  chime(); if (!quiet) { O.react && O.react(); burst(btn); } else O.turn && O.turn(); UI.said = 1; UI.saidT = performance.now();
  toast(fill(U.gotIt, { n: nameOf(id) })); render(); return true;
}
export function toast(s) { const t = $('btoast'); t.textContent = s; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); }
function burst(el) {
  const r = (el || $('bpage')).getBoundingClientRect(), box = $('burst');
  for (let i = 0; i < 16; i++) { const s = document.createElement('i'), a = i / 16 * Math.PI * 2, d = 50 + Math.random() * 50; s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 20}px`; box.appendChild(s); setTimeout(() => s.remove(), 800); }
}

export function cancelRescuePrompt() {
  if (!UI.rArm) return;
  UI.rArm = 0;
  if (UI.page === 'res' && SAVE.pend) render();
}

function onClick(e) {
  if (e.currentTarget.hidden) return;
  if (calmed()) return;
  const b = e.target.closest('[data-a]'); if (!b) { if (e.target.id === 'sheet') closeSheet(); return; }
  action = { ...b.dataset };
  queueMicrotask(() => { action = null; });
  const a = b.dataset.a, id = b.dataset.id, k = b.dataset.k;
  if (UI.page === 'starter' && e.currentTarget === $('base')) {
    if (a === 'tryWeapon') {
      const w = STARTERS.find(o => o.id === id);
      if (w && w !== starter) { starter = w; previewGear.weapon = w.id; previewWeapon($('bpage'), w); sfx('tap'); }
    } else if (a === 'firstGo') {
      put('weapon', starter.id); sfx('equip'); O.onGo(0);
    }
    return;
  }
  if (a === 'back') back();
  else if (a === 'nav') nav(b.dataset.p, b.dataset.p === 'shop' ? { shop: id, tab: 0, spick: null, said: '', sayKey: '' } : b.dataset.p === 'chg' ? { slot: k, pick: cur(k), wk: 'all' } : null);
  else if (a === 'sel') { UI.slot = k; nav('chg', { pick: cur(k), wk: 'all' }); }
  else if (a === 'pick') { UI.pick = id; sfx('tap'); render(); }
  else if (a === 'see') nav('det', { pick: id || UI.pick });
  else if (a === 'equip') { const msg=linkChange(()=>put(UI.slot,id)); sfx('equip'); toast(msg||nameOf(id)); if (UI.page === 'det') back(); else render(); }
  else if (a === 'off') { put(UI.slot, null); sfx('back'); render(); }
  else if (a === 'wk') { UI.wk = k; sfx('tap'); render(); }
  else if (a === 'cus') nav('cus', { slot: k, hole: +b.dataset.h || 0, cpick: null });
  else if (a === 'hole') { UI.hole = +b.dataset.h; UI.cpick = null; sfx('tap'); render(); }
  else if (a === 'cpick') { UI.cpick = UI.cpick === id ? null : id; sfx('tap'); render(); }
  else if (a === 'cset') { const msg=linkChange(()=>setCustom(holesOf(UI.slot)[UI.hole],id)); if(msg) toast(msg); UI.cpick = null; sfx('equip'); render(); }
  else if (a === 'coff') { setCustom(holesOf(UI.slot)[UI.hole], null); UI.cpick = null; sfx('back'); render(); }
  else if (a === 'toshop') nav('shop', { shop: shopOf(id), tab: Math.max(0, SHOP_TABS[shopOf(id)].findIndex(t => t[1].includes(id))), spick: id, said: '', sayKey: '' });
  else if (forging() && (a === 'tab' || a === 'spick' || a === 'unlock')) return;   // 仕上げの 一打の あいだは 変えない
  else if (a === 'tab') { UI.tab = +b.dataset.i; UI.spick = null; sfx('tap'); render(); }
  else if (a === 'spick') { UI.spick = id; sfx('tap'); render(); }
  else if (a === 'unlock') doUnlock(id, b);
  else if (a === 'wear') { const f = GEAR[id] ? (GEAR[id].slot === 'acc' ? 'acc0' : GEAR[id].slot) : SKILLS[id] ? 'skill0' : SPECIALS[id] ? 'special' : null; if (f) nav('chg', { slot: f, pick: id, wk: 'all' }); else nav('cus', { slot: 'weapon', hole: 0, cpick: id }); }
  else if (a === 'nsel') { UI.node = id; sfx('tap'); render(); }
  else if (a === 'take') toggleNode(UI.node, b);
  else if (a === 'reset') { SAVE.tree = {}; save(); sfx('back'); render(); }
  else if (a === 'links') openSheet('links');
  else if (a === 'stats') openSheet('stats');
  else if (a === 'mats') openSheet('mats');
  else if (a === 'matinfo') openSheet('mat', id);
  else if (a === 'iteminfo') openSheet('item', id);
  else if (a === 'last') openSheet('last');
  else if (a === 'close') closeSheet();
  else if (a === 'body') { SAVE.body = id; save(); sfx('tap'); O.onOpt && O.onOpt(); render(); }
  else if (a === 'opt') { SAVE.opt = Object.assign({}, SAVE.opt, { [k]: +b.dataset.v }); save(); O.onOpt && O.onOpt(); sfx('tap'); render(); }
  else if (a === 'greet' && UI.page === 'home' && O.greet()) sfx('tap');
  else if (a === 'practice' && UI.page === 'gear') { sfx('equip'); O.practice(); }
  else if (a === 'solo') { sfx('equip'); O.onGo && O.onGo(allowed(UI.start, SAVE.unlock) ? UI.start : 0); }
  else if (a === 'diff') { const n = +b.dataset.n; if (allowed(n, SAVE.unlock)) { UI.start = n; sfx('tap'); render(); } else { toast(U.bossLock2); sfx('hurt'); } }
  else if (a === 'rpick') { if (!SAVE.pend?.bag[k]) return; const s = UI.rsel || (UI.rsel = []), i = s.indexOf(k); if (i >= 0) s.splice(i, 1); else if (s.length < SAVE.pend.slots) s.push(k); else { toast(fill(U.rFull, { n: SAVE.pend.slots })); sfx('hurt'); return; } UI.rArm = 0; sfx('tap'); render(); }
  else if (a === 'rkeep') keepRescue(b);
  else if (['psave','pload','pconfirm'].includes(a)) preset(a, +b.dataset.i);
  else if (a === 'presets') openSheet('presets');
  else if (a === 'home') { sfx('back'); showBase('home'); }
  else if (a === 'pback') O.onPauseBack && O.onPauseBack();
  else if (a === 'pair') toast(U.pairSoon);
}

// 救済枠：えらんだ 素材を 持ちかえる（えらべる 数より 少ない ときは もう一度 押して 確定・えらばなかった 物は なくなる）
function keepRescue(btn) {
  const P = SAVE.pend; if (!P) return; const s = (UI.rsel || []).filter(m => P.bag[m]);
  const short = s.length < Math.min(P.slots, Object.keys(P.bag).length);
  if (short) { const r = arm2(UI, 'rArm'); if (r === 'arm') { sfx('warn'); render(); } if (r !== 'go') return; }   // 連打では 決まらない（素材を なくさない）
  const kept = {}; for (const m of s) { SAVE.mats[m] = (SAVE.mats[m] || 0) + P.bag[m]; kept[m] = P.bag[m]; }
  if (SAVE.last) { const lost = {}; for (const m in P.bag) if (!kept[m]) lost[m] = P.bag[m]; Object.assign(SAVE.last, { bag: kept, lost, got: Object.values(kept).reduce((a, b) => a + b, 0) }); }   // lost は 持ちかえれなかった 分だけ
  SAVE.pend = null; UI.rsel = []; UI.rArm = 0; save(); chime(); burst(btn); calm(); render();
}
// プリセット（3つ）：装備・カスタム・スキル・必殺技・ツリーを まとめて 保存／呼び出す（解放して いない 物は 呼び出さない）
function preset(a, i) {
  if(!slots.includes(i))return;
  const sets=SAVE.presets ||= [null,null,null];
  if(a==='psave' && sets[i]){
    $('sList').innerHTML=`<div class="setAsk"><h4>プリセット ${i+1} を上書きしますか？</h4>
      <p>${esc(nameOf(sets[i].gear.weapon))} → ${esc(nameOf(SAVE.gear.weapon))}</p>
      <button class="glass" data-a="presets">やめる</button>
      <button class="gold" data-a="pconfirm" data-i="${i}">上書きする</button></div>
      <h4>新しく保存する構成</h4>${preview(SAVE,esc)}<h4>現在の保存内容</h4>${preview(sets[i],esc)}`;
    calm();$('sList').scrollTop=0;
    return;
  }
  const before=snapshot(SAVE), old=sets[i];
  if(a==='pload'){
    const error=restorePreset(SAVE,i,pointsAll());
    if(error){toast(U[error]);sfx('hurt');return;}
  }else sets[i]=before;
  if(save()===false){
    sets[i]=old;Object.assign(SAVE,before);
    toast('保存できませんでした。空き容量を確認してね');sfx('hurt');return;
  }
  if(a==='pload'){sfx('equip');render();closeSheet();}
  else {chime();openSheet('presets');}
  toast(fill(a==='pload'?U.pLoaded:U.pSaved,{n:i+1}));
}

function toggleNode(id, btn) {
  const n = NODES[id], path = TREE.find(p => p.id === n.path).nodes;
  if (SAVE.tree[id]) { for (const m of path) if (m.i >= n.i) delete SAVE.tree[m.id]; sfx('back'); }
  else if (n.i > 0 && !SAVE.tree[path[n.i - 1].id]) { toast(U.locked); sfx('hurt'); return; }
  else if (pointsLeft() < n.pt) { toast(fill(U.points, { n: pointsLeft() })); sfx('hurt'); return; }
  else { SAVE.tree[id] = 1; chime(); burst(btn); toast(lines(n.fx).join(' / ')); }
  save(); render();
}

// 下から 出る 板（ステータス・素材・前回の 成績）
function openSheet(k, id) {
  $('sList').scrollTop = 0;
  if (k === 'links') {
    $('sheet').hidden = false; sfx('tap');
    $('sTitle').textContent = '装備の連携';
    $('sList').innerHTML = linksHtml();
    return;
  }
  $('sheet').hidden = false; sfx('tap');
  const T = { stats: U.stats, mats: U.matsT, last: U.lastT, presets: U.presetT, mat: id && nameOf(id), item: id && nameOf(id) }[k]; $('sTitle').textContent = T;
  $('sList').innerHTML = k === 'mat' ? matInfo(id) : k === 'item' ? itemInfo(id) : k === 'stats' ? statsHtml() : k === 'mats' ? `<div class="mgrid">${MAT_IDS.map(m => matCard(m)).join('')}</div>` : k === 'presets' ? presetHtml() : SAVE.last ? repHtml(SAVE.last) : `<p class="st">${U.lastNone}</p>`;
}
function closeSheet() { $('sheet').hidden = true; }
function presetHtml() {
  const L = SAVE.presets || [];
  return '<small class="setHint">装備・カスタム・スキル・必殺技・ツリーをまとめて保存</small>'+slots.map(i=>{
    const p=L[i];
    return `<section class="card setSlot"><header><b>${fill(U.pName,{n:i+1})}</b>
      <button class="glass" data-a="psave" data-i="${i}">${U.pSave}</button>
      <button class="gold" data-a="pload" data-i="${i}" ${p?'':'disabled'}>${U.pLoad}</button></header>
      ${p?`<details><summary>${iconImg(p.gear.weapon,null,'ic')}${iconImg(p.special,null,'ic')}<span>${esc(nameOf(p.gear.weapon))}</span><em>詳細</em></summary>${preview(p,esc)}</details>`:`<small>${U.pEmpty}</small>`}
    </section>`;
  }).join('');
}
function statsHtml() {
  const B = calc(), row = k => `<div class="sr"><span>${WORDS.stat[k]}</span><b>${statText(k, B.S[k])}</b></div>`;
  const sp = STAT_IDS.filter(k => !BASE8.includes(k) && B.S[k] !== STATS[k].base);
  return linkSummary() + `<div class="sg">${BASE8.map(row).join('')}</div>` + (sp.length ? `<h4>${U.special}</h4><div class="sg">${sp.map(row).join('')}</div>` : '') +
    `<div class="sr"><span>${U.elemRow}</span><b>${WORDS.elem[B.elem]}</b></div>`;
}
// 成績（戦いの あと・出撃の 前回の 分）
export function summarize(R, run) {
  const dmg = Object.entries(R.dmg).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, Math.round(v)]);
  const fires = Object.entries(R.fires).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return Object.assign({ dmg, fires, kills: R.kills, healed: Math.round(R.healed), barrier: Math.round(R.barrier), capped: R.capped, deep: R.deep }, run);
}
export function repHtml(r) {
  const K = U.rk, row = (a, b) => `<div class="sr"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
  const bag = r.bag ? Object.keys(r.bag).filter(m => r.bag[m] > 0) : [];
  return `<div class="rep"><div class="big3"><span><small>${U.roll.replace(' {n}', '')}</small><b>${r.roll}</b></span><span><small>${K.kills}</small><b>${r.kills}</b></span><span><small>${U.mats}</small><b>${r.got}</b></span></div>` +
    (bag.length ? `<div class="mgrid">${bag.map(m => `<div class="mc${RARE.has(m) ? ' rare' : ''}">${iconImg(m)}<span><small>${esc(nameOf(m))}</small><b>+${r.bag[m]}</b></span></div>`).join('')}</div>` : '') +
    (r.dmg.length ? `<h5>${K.dmg}</h5><div class="sg">${r.dmg.map(([k, v]) => row(sourceName(k), v)).join('')}</div>` : '') +
    (r.fires.length ? `<h5>${K.fires}</h5><div class="sg">${r.fires.map(([k, v]) => row(sourceName(k), v + '回')).join('')}</div>` : '') +
    `<div class="sg">${row(K.healed, r.healed)}${row(K.barrier, r.barrier)}${row(K.capped, r.capped + '回')}</div></div>`;
}
export const canBuy = id => stocked(id,SAVE) && canPay(dataOf(id).cost);
export { actLine };
