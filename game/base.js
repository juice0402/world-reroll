// 拠点：メニューは 3つ（装備・ツリー・出撃）。歩きまわらない・NPC なし。装備の 画面は ペンギンが 主役（まわりに 枠）
// 解放した 物は すぐ つけられる。ふりなおしは 無料。字は data/words.js・効果の 文は describe.js
import { SAVE, save, calc, unlock, canPay, setCustom, pointsLeft, HOLE_OWNER } from './build.js';
import { GEAR, GEAR_IDS } from './data/gear.js';
import { CUSTOMS, SKILLS, SPECIALS, CUSTOM_IDS, SKILL_IDS, SPECIAL_IDS } from './data/kit.js';
import { TREE, NODES } from './data/tree.js';
import { WEAPONS } from './data/weapons.js';
import { BASE8, STAT_IDS, STATS } from './data/stats.js';
import { DIMS } from './data/dims.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { lines, actLine, statText } from './describe.js';
import { sfx } from './sound.js';

const $ = id => document.getElementById(id), U = WORDS.ui;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = c => '#' + c.toString(16).padStart(6, '0');
const MATS = {}; for (const k in DIMS) { const D = DIMS[k]; MATS[D.drop.id] = D.drop; MATS[D.rare.id] = Object.assign({ rare: 1 }, D.rare); }
let page = 'gear', sheetFor = null, O = {};
export const basePage = () => page;

export function mountBase(o) {
  O = o;
  $('bTabs').innerHTML = ['gear', 'tree', 'go'].map(p => `<button type="button" data-a="tab" data-p="${p}">${U[p]}</button>`).join('');
  $('base').addEventListener('click', onClick);
}
export function showBase(p) { if (p) page = p; $('base').hidden = false; render(); }
export function hideBase() { $('base').hidden = true; closeSheet(); }

// どの 枠か：weapon armor acc0 acc1 skill0〜2 special hole0〜7
const slotWord = k => k === 'acc0' ? WORDS.slot.acc + '1' : k === 'acc1' ? WORDS.slot.acc + '2' : k.startsWith('skill') ? WORDS.slot.skill + (+k[5] + 1)
  : k.startsWith('hole') ? slotWord(HOLE_OWNER[+k.slice(4)]) + 'の' + U.hole : WORDS.slot[k];
function cur(k) {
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
const dataOf = id => GEAR[id] || CUSTOMS[id] || SKILLS[id] || SPECIALS[id];

const costHtml = cost => Object.keys(cost).map(m => { const have = SAVE.mats[m] || 0, M = MATS[m] || { name: m, c: 0x888888 };
  return `<span class="mt${have >= cost[m] ? '' : ' short'}"><i style="background:${hex(M.c)}"></i>${esc(M.name)} ${have}/${cost[m]}</span>`; }).join('');
function wpnLines(kind) {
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
  return `<div class="it${on ? ' on' : ''}${own ? '' : ' lock'}"><div class="ih"><b>${esc(nameOf(id))}</b>${other ? `<small>${fill(U.usedAt, { w: slotWord(other) })}</small>` : ''}</div>` +
    `<ul>${[...info, ...fx].map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="ia">${!own && d.cost ? costHtml(d.cost) : ''}${btn}</div></div>`;
}

function openSheet(k) {
  sheetFor = k; $('sheet').hidden = false;
  if (k === 'stats') { $('sTitle').textContent = U.stats; $('sList').innerHTML = statsHtml(); return; }
  $('sTitle').textContent = slotWord(k);
  $('sList').innerHTML = listFor(k).map(id => card(k, id)).join('');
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
  else if (a === 'close') closeSheet();
  else if (a === 'stats') openSheet('stats');
  else if (a === 'pick') { put(sheetFor, id); sfx('build'); closeSheet(); render(); }
  else if (a === 'off') { put(sheetFor, null); sfx('swing'); closeSheet(); render(); }
  else if (a === 'unlock') { if (unlock(id)) { put(sheetFor, id); sfx('rare'); O.toast && O.toast(nameOf(id) + ' ' + U.unlock); } closeSheet(); render(); }
  else if (a === 'node') toggleNode(id);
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

// 描く
export function render() {
  for (const b of $('bTabs').children) b.classList.toggle('on', b.dataset.p === page);
  for (const p of ['gear', 'tree', 'go']) $('p_' + p).hidden = p !== page;
  $('bMats').innerHTML = Object.keys(MATS).filter(m => SAVE.mats[m]).map(m => `<span class="mt"><i style="background:${hex(MATS[m].c)}"></i>${esc(MATS[m].name)} ${SAVE.mats[m]}</span>`).join('') || `<span class="st">${U.noMats}</span>`;
  if (page === 'gear') gearPage(); else if (page === 'tree') treePage(); else goPage();
}
function slotHtml(k) {
  const id = cur(k), holes = HOLE_OWNER.map((o, h) => o === k ? h : -1).filter(h => h >= 0);
  return `<div class="slot"><button type="button" class="sb" data-a="slot" data-k="${k}"><small>${slotWord(k)}</small><b>${id ? esc(nameOf(id)) : U.empty}</b></button>` +
    holes.map(h => { const c = SAVE.custom[h]; return `<button type="button" class="hole${c ? ' on' : ''}${id ? '' : ' off'}" data-a="slot" data-k="hole${h}"><i></i>${c ? esc(nameOf(c)) : U.free}</button>`; }).join('') + '</div>';
}
function gearPage() {
  $('gL').innerHTML = slotHtml('weapon') + slotHtml('armor');
  $('gR').innerHTML = slotHtml('acc0') + slotHtml('acc1');
  $('gSk').innerHTML = [0, 1, 2].map(i => { const id = SAVE.skills[i]; return `<button type="button" class="sk" data-a="slot" data-k="skill${i}"><small>${slotWord('skill' + i)}</small><b>${id ? esc(nameOf(id)) : U.empty}</b></button>`; }).join('') +
    `<button type="button" class="sk sp" data-a="slot" data-k="special"><small>${WORDS.slot.special}</small><b>${esc(nameOf(SAVE.special))}</b></button>`;
  const B = calc();
  $('gSt').innerHTML = `<div class="sg">${BASE8.map(k => `<div class="sr"><span>${WORDS.stat[k]}</span><b>${statText(k, B.S[k])}</b></div>`).join('')}</div><button type="button" class="sub" data-a="stats">${U.detail}</button>`;
}
function treePage() {
  const left = pointsLeft();
  $('p_tree').innerHTML = `<div class="thead"><b>${fill(U.points, { n: left })}</b><small>${fill(U.exp, { n: SAVE.exp })}</small><button type="button" class="sub" data-a="reset">${U.reset}</button></div>` +
    `<div class="tcols">${TREE.map(p => `<div class="tcol"><div class="tnodes">${p.nodes.slice().reverse().map(n => {
      const on = SAVE.tree[n.id], can = n.i === 0 || SAVE.tree[p.nodes[n.i - 1].id];
      return `<button type="button" class="nd ${on ? 'on' : can ? 'can' : 'lock'}" data-a="node" data-id="${n.id}">${n.pt > 1 ? `<em>${fill(U.pt, { n: n.pt })}</em>` : ''}${WORDS.node[n.id] ? esc(WORDS.node[n.id]) : lines(n.fx).map(esc).join('<br>')}</button>`;
    }).join('')}</div><b class="tpath">${WORDS.path[p.id]}</b></div>`).join('')}</div>`;
}
function goPage() {
  $('p_go').innerHTML = `<div class="gobox"><h4>${U.last}</h4>${SAVE.last ? repHtml(SAVE.last) : `<p class="st">${U.lastNone}</p>`}<button type="button" class="big" data-a="solo">${U.solo}</button><p class="st">${U.pair}</p></div>`;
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
  const r = $('bStage').getBoundingClientRect(), h = window.innerHeight;
  return page === 'gear' && r.height > 0 ? [r.top + r.height / 2, r.height, true, r.width] : page === 'go' ? [h * .27, h * .4, true, window.innerWidth * .5] : [h * .4, h * .5, false];
}
