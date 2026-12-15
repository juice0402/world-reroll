// 拠点：ホーム（装備・スキルツリー・出撃）→ 装備／スキルツリー。歩きまわらない・NPC なし。画面の 中身は basepages.js
// ここは 枠の 出し入れ・下から 出る 一覧・タップの ふりわけ・成績。解放した 物は すぐ つけられる。ふりなおしは 無料
import { SAVE, save, calc, unlock, canPay, setCustom, pointsLeft, HOLE_OWNER } from './build.js';
import { GEAR, GEAR_IDS } from './data/gear.js';
import { CUSTOMS, SKILLS, SPECIALS, CUSTOM_IDS, SKILL_IDS, SPECIAL_IDS } from './data/kit.js';
import { TREE, NODES } from './data/tree.js';
import { WEAPONS } from './data/weapons.js';
import { BASE8, STAT_IDS, STATS } from './data/stats.js';
import { DIMS } from './data/dims.js';
import { PENGUIN } from './data/models.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { lines, actLine, statText } from './describe.js';
import { sfx } from './sound.js';
import { iconImg } from './icons.js';
import { homePage, gearPage, treePage } from './basepages.js';

export const $ = id => document.getElementById(id), U = WORDS.ui;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = c => '#' + c.toString(16).padStart(6, '0');
const MATS = {}; for (const k in DIMS) { const D = DIMS[k]; MATS[D.drop.id] = D.drop; MATS[D.rare.id] = Object.assign({ rare: 1 }, D.rare); }
let page = 'home', sheetFor = null, O = {};
export const UI = { sel: 'weapon', node: 'a1' };   // 装備で えらんでいる 枠・ツリーで えらんでいる 点
export const basePage = () => page;

export function mountBase(o) {
  O = o;
  $('base').addEventListener('click', onClick);
}
export function showBase(p) { if (p) page = p; $('base').hidden = false; render(); }
export function hideBase() { $('base').hidden = true; closeSheet(); }

// どの 枠か：weapon armor acc0 acc1 skill0〜2 special hole0〜7
export const slotWord = k => k === 'acc0' ? WORDS.slot.acc + '1' : k === 'acc1' ? WORDS.slot.acc + '2' : k.startsWith('skill') ? WORDS.slot.skill + (+k[5] + 1)
  : k.startsWith('hole') ? slotWord(HOLE_OWNER[+k.slice(4)]) + 'の' + U.hole : WORDS.slot[k];
export function cur(k) {
  const g = SAVE.gear;
  if (k === 'weapon' || k === 'armor') return g[k];
  if (k.startsWith('acc')) return g.acc[+k[3]];
  if (k.startsWith('skill')) return SAVE.skills[+k[5]];
  if (k === 'special') return SAVE.special;
  return SAVE.custom[+k.slice(4)];
}
function listFor(k) {
  if (k === 'weapon' || k === 'armor') return GEAR_IDS.filter(id => GEAR[id].slot === k);
  if (k.startsWith('acc')) return GEAR_IDS.filter(id => GEAR[id].slot === 'acc');
  if (k.startsWith('skill')) return SKILL_IDS;
  if (k === 'special') return SPECIAL_IDS;
  return CUSTOM_IDS;
}
// ほかの 枠で 使っているか（同じ 物は 1か所だけ）
function where(k, id) {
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
const removable = k => k !== 'weapon' && k !== 'special';
export const dataOf = id => GEAR[id] || CUSTOMS[id] || SKILLS[id] || SPECIALS[id];

const costHtml = cost => Object.keys(cost).map(m => { const have = SAVE.mats[m] || 0, M = MATS[m] || { name: m, c: 0x888888 };
  return `<span class="mt${have >= cost[m] ? '' : ' short'}"><i style="background:${hex(M.c)}"></i>${esc(M.name)} ${have}/${cost[m]}</span>`; }).join('');
export function wpnLines(kind) {
  const W = WEAPONS[kind];
  let s = fill(U.wpn, { kind: WORDS.kind[kind], rate: W.rate, mult: Math.round(W.mult * 100) });
  s += W.kind === 'arc' ? fill(U.reach, { r: W.reach }) : fill(U.range, { r: W.range });
  if (W.pierce) s += fill(U.pierceW, { n: W.pierce });
  return [s];
}
function card(k, id) {
  const d = dataOf(id), own = !!SAVE.own[id], on = cur(k) === id, other = own && where(k, id);
  const info = GEAR[id] && GEAR[id].slot === 'weapon' ? wpnLines(GEAR[id].kind) : SPECIALS[id] ? [fill(U.cdSec, { n: d.cd }), actLine(d.act)] : [];
  const fx = SPECIALS[id] ? [] : lines(d.fx);
  let btn;
  if (!own) btn = canPay(d.cost) ? `<button type="button" data-a="unlock" data-id="${id}">${U.unlock}</button>` : `<span class="st">${U.notEnough}</span>`;
  else if (on) btn = removable(k) ? `<button type="button" class="sub" data-a="off">${U.remove}</button>` : `<span class="st">${U.using}</span>`;
  else btn = `<button type="button" data-a="pick" data-id="${id}">${other ? U.move : U.equip}</button>`;
  return `<div class="it${on ? ' on' : ''}${own ? '' : ' lock'}"><div class="ih">${iconImg(id, d.fx)}<b>${esc(nameOf(id))}</b>${other ? `<small>${fill(U.usedAt, { w: slotWord(other) })}</small>` : ''}</div>` +
    `<ul>${[...info, ...fx].map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="ia">${!own && d.cost ? costHtml(d.cost) : ''}${btn}</div></div>`;
}

function openSheet(k) {
  sheetFor = k; $('sheet').hidden = false;
  if (k === 'stats') { $('sTitle').textContent = U.stats; $('sList').innerHTML = statsHtml(); return; }
  if (k === 'settings') { $('sTitle').textContent = U.settings; $('sList').innerHTML = setHtml(); return; }
  if (k === 'last') { $('sTitle').textContent = U.last; $('sList').innerHTML = SAVE.last ? repHtml(SAVE.last) : `<p class="st">${U.lastNone}</p>`; return; }
  $('sTitle').textContent = slotWord(k);
  $('sList').innerHTML = listFor(k).map(id => card(k, id)).join('');
}
// 設定：からだの 色（えらぶと すぐ 拠点の ペンギンが かわる）
function setHtml() {
  const hx = c => '#' + c.toString(16).padStart(6, '0');
  return `<h4>${U.bodyColor}</h4><div class="sw">${Object.keys(PENGUIN.bodies).map(id => `<button type="button" data-a="body" data-id="${id}" class="${SAVE.body === id ? 'on' : ''}"><i style="background:${hx(PENGUIN.bodies[id])}"></i><span>${WORDS.body[id]}</span></button>`).join('')}</div>`;
}
function closeSheet() { sheetFor = null; $('sheet').hidden = true; }
function statsHtml() {
  const B = calc(), row = k => `<div class="sr"><span>${WORDS.stat[k]}</span><b>${statText(k, B.S[k])}</b></div>`;
  const sp = STAT_IDS.filter(k => !BASE8.includes(k) && B.S[k] !== STATS[k].base);
  return `<div class="sg">${BASE8.map(row).join('')}</div>` + (sp.length ? `<h4>${U.special}</h4><div class="sg">${sp.map(row).join('')}</div>` : '') +
    `<div class="sr"><span>${U.elemRow}</span><b>${WORDS.elem[B.elem]}</b></div>`;
}

function onClick(e) {
  const b = e.target.closest('[data-a]'); if (!b) { if (e.target.id === 'sheet') closeSheet(); return; }
  const a = b.dataset.a, id = b.dataset.id;
  if (a === 'tab') { page = b.dataset.p; sfx('pickCard'); closeSheet(); render(); }
  else if (a === 'slot') { sfx('pickCard'); openSheet(b.dataset.k); }
  else if (a === 'sel') { const k = b.dataset.k; if (UI.sel === k) openSheet(k); else { UI.sel = k; sfx('pickCard'); render(); } }
  else if (a === 'change') { sfx('pickCard'); openSheet(UI.sel); }
  else if (a === 'last') openSheet('last');
  else if (a === 'settings') { sfx('pickCard'); openSheet('settings'); }
  else if (a === 'body') { SAVE.body = id; save(); sfx('pickCard'); openSheet('settings'); }
  else if (a === 'nsel') { UI.node = id; sfx('pickCard'); render(); }
  else if (a === 'take') toggleNode(UI.node);
  else if (a === 'close') closeSheet();
  else if (a === 'stats') openSheet('stats');
  else if (a === 'pick') { put(sheetFor, id); sfx('build'); closeSheet(); render(); }
  else if (a === 'off') { put(sheetFor, null); sfx('swing'); closeSheet(); render(); }
  else if (a === 'unlock') { if (unlock(id)) { put(sheetFor, id); sfx('rare'); O.toast && O.toast(nameOf(id) + ' ' + U.unlock); } closeSheet(); render(); }
  else if (a === 'reset') { SAVE.tree = {}; save(); sfx('swing'); render(); }
  else if (a === 'solo') O.onGo && O.onGo();
}

function toggleNode(id) {
  const n = NODES[id], path = TREE.find(p => p.id === n.path).nodes;
  if (SAVE.tree[id]) { for (const m of path) if (m.i >= n.i) delete SAVE.tree[m.id]; sfx('swing'); }
  else if (n.i > 0 && !SAVE.tree[path[n.i - 1].id]) { O.toast && O.toast(U.locked); return; }
  else if (pointsLeft() < n.pt) { O.toast && O.toast(fill(U.points, { n: pointsLeft() })); return; }
  else { SAVE.tree[id] = 1; sfx('build'); O.toast && O.toast(lines(n.fx).join(' / ')); }
  save(); render();
}

// 描く（中身は basepages.js）
export const matsHtml = () => Object.keys(MATS).filter(m => SAVE.mats[m]).map(m => `<span class="mt"><i style="background:${hex(MATS[m].c)}"></i>${esc(MATS[m].name)} ${SAVE.mats[m]}</span>`).join('');
export function render() {
  for (const p of ['home', 'gear', 'tree']) $('p_' + p).hidden = p !== page;
  $('base').dataset.p = page;
  $('bTitle').textContent = page === 'home' ? '' : U[page === 'tree' ? 'treeT' : 'gear'];
  $('bMats').innerHTML = matsHtml();
  if (page === 'home') homePage(); else if (page === 'gear') gearPage(); else treePage();
}
// 成績（戦いの あと・拠点の 出撃で 前回の 分）
export function summarize(R, run) {
  const dmg = Object.entries(R.dmg).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, Math.round(v)]);
  const fires = Object.entries(R.fires).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return Object.assign({ dmg, fires, kills: R.kills, healed: Math.round(R.healed), barrier: Math.round(R.barrier), capped: R.capped, deep: R.deep }, run);
}
export function repHtml(r) {
  const K = U.rk, row = (a, b) => `<div class="sr"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
  return `<div class="rep"><p class="st">${fill(U.roll, { n: r.roll })}・${fill(U.kills, { n: r.kills })}・${fill(U.got, { n: r.got })}</p>` +
    `<h5>${K.dmg}</h5><div class="sg">${r.dmg.map(([k, v]) => row(nameOf(k), v)).join('')}</div>` +
    (r.fires.length ? `<h5>${K.fires}</h5><div class="sg">${r.fires.map(([k, v]) => row(nameOf(k), v + '回')).join('')}</div>` : '') +
    `<div class="sg">${row(K.healed, r.healed)}${row(K.barrier, r.barrier)}${row(K.capped, r.capped + '回')}</div></div>`;
}
// ペンギンを 置く 画面の 所（base3d の view へ）
export function stageRect() {
  const el = page === 'home' ? $('hStage') : page === 'gear' ? $('bStage') : null, h = window.innerHeight;
  if (!el) return [h * .4, h * .5, false];
  const r = el.getBoundingClientRect();
  return r.height > 0 ? [r.top + r.height * .5, r.height, true, r.width * (page === 'home' ? .4 : 1)] : [h * .4, h * .5, false];
}
