// 拠点の 画面の 中身（ホーム・装備・スキルツリー）。枠や 一覧の 動きは base.js
import { SAVE, calc, pointsLeft, HOLE_OWNER } from './build.js';
import { GEAR } from './data/gear.js';
import { SPECIALS } from './data/kit.js';
import { TREE, NODES } from './data/tree.js';
import { BASE8 } from './data/stats.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { lines, actLine, statText } from './describe.js';
import { iconImg, iconSpin } from './icons.js';
import { $, U, esc, UI, cur, slotWord, dataOf, wpnLines } from './base.js';

const holesOf = k => HOLE_OWNER.map((o, h) => o === k ? h : -1).filter(h => h >= 0);

export function homePage() {
  $('p_home').innerHTML = `<div id="hStage"></div>
    <div class="hbtns"><button type="button" class="gl hb" data-a="tab" data-p="gear">${iconImg('ironSword')}<span>${U.gear}</span></button>
    <button type="button" class="gl hb" data-a="tab" data-p="tree">${iconImg('odd')}<span>${U.treeT}</span></button></div>
    <button type="button" class="gold go" data-a="solo">${U.go2}<i>→</i></button>
    <div class="hfoot"><span class="hl2"><button type="button" class="lnk" data-a="last">${U.last}</button><button type="button" class="lnk" data-a="settings">${U.settings}</button></span><span class="st">${U.pair}</span></div>`;
}

// 装備：四すみに 枠（右上に カスタムの しるし）・まん中に ペンギン・下に スキル・えらんだ 枠の くわしい 欄
function tile(k, pos) {
  const id = cur(k), d = id && dataOf(id), hs = holesOf(k);
  const badges = hs.map(h => { const c = SAVE.custom[h]; return c ? `<span class="bd">${iconImg(c, dataOf(c).fx)}</span>` : '<span class="bd none"></span>'; }).join('');
  return `<button type="button" class="gl tile ${pos}${UI.sel === k ? ' on' : ''}" data-a="sel" data-k="${k}">${id ? (UI.sel === k ? iconSpin(id, d.fx) : iconImg(id, d.fx, 'ic big')) : '<span class="ic big none"></span>'}<b>${slotWord(k)}</b><span class="bds">${badges}</span></button>`;
}
export function gearPage() {
  const sk = [0, 1, 2].map(i => { const k = 'skill' + i, id = SAVE.skills[i]; return `<button type="button" class="sk${UI.sel === k ? ' on' : ''}" data-a="sel" data-k="${k}">${id ? iconImg(id) : '<span class="ic none"></span>'}</button>`; }).join('');
  $('p_gear').innerHTML = `<div class="gwrap">${tile('weapon', 'tl')}${tile('armor', 'tr')}${tile('acc0', 'bl')}${tile('acc1', 'br')}<div id="bStage"></div></div>
    <div class="gl skrow"><b class="lb">${U.skills}</b>${sk}<button type="button" class="sk sp${UI.sel === 'special' ? ' on' : ''}" data-a="sel" data-k="special">${iconImg(SAVE.special)}<small>${WORDS.slot.special}</small></button></div>
    <div class="gl det">${detail()}</div>`;
}
function detail() {
  const k = UI.sel, id = cur(k), d = id && dataOf(id);
  let info = [];
  if (d) info = GEAR[id] && GEAR[id].slot === 'weapon' ? [...wpnLines(GEAR[id].kind), ...lines(d.fx)] : SPECIALS[id] ? [fill(U.cdSec, { n: d.cd }), actLine(d.act)] : lines(d.fx);
  const hs = holesOf(k);
  const cust = hs.length ? `<div class="dv"><span>${U.custom}</span></div><div class="cus">${hs.map(h => { const c = SAVE.custom[h]; return `<button type="button" class="gl chip${c ? '' : ' none'}${id ? '' : ' off'}" data-a="slot" data-k="hole${h}">${c ? iconImg(c, dataOf(c).fx) : '<span class="ic none"></span>'}<span>${c ? esc(nameOf(c)) : U.free}</span></button>`; }).join('')}</div>` : '';
  return `<div class="dh"><span class="gl ibox">${id ? iconSpin(id, d.fx) : '<span class="ic big none"></span>'}</span><div class="dt"><small>${slotWord(k)}</small><b>${id ? esc(nameOf(id)) : U.empty}</b>${info.slice(0, 3).map(l => `<p>${esc(l)}</p>`).join('')}</div></div>
    ${cust}<div class="drow"><button type="button" class="gl lnk" data-a="stats">${U.status}</button><button type="button" class="gold" data-a="change">${U.change}</button></div>`;
}

// スキルツリー：5本の 道を 下から 上へ（まるい 点）・えらんだ 点の くわしい 欄と 取得／振り直し
export function treePage() {
  const left = pointsLeft();
  const cols = TREE.map(p => `<div class="tcol"><div class="tnodes">${p.nodes.slice().reverse().map(n => {
    const on = SAVE.tree[n.id], can = n.i === 0 || SAVE.tree[p.nodes[n.i - 1].id], short = WORDS.node[n.id] || lines(n.fx)[0];
    return `<button type="button" class="nd ${on ? 'on' : can ? 'can' : 'lock'}${UI.node === n.id ? ' sel' : ''}" data-a="nsel" data-id="${n.id}"><span class="orb">${iconImg(p.id)}</span><small>${esc(short)}</small></button>`;
  }).join('')}</div><b class="tpath">${WORDS.path[p.id]}</b></div>`).join('');
  const n = NODES[UI.node] || NODES.a1, taken = SAVE.tree[n.id];
  $('p_tree').innerHTML = `<div class="gl pts">${U.pts}<b>${left}</b><small>${fill(U.exp, { n: SAVE.exp })}</small></div>
    <div class="tcols">${cols}</div>
    <div class="gl det"><div class="dh"><span class="gl ibox round">${iconSpin(n.path, null)}</span><div class="dt"><small>${fill(U.step, { p: WORDS.path[n.path], n: n.i + 1 })}${n.pt > 1 ? '・' + fill(U.pt, { n: n.pt }) : ''}</small><b>${esc(WORDS.node[n.id] || lines(n.fx)[0])}</b>${lines(n.fx).map(l => `<p>${esc(l)}</p>`).join('')}</div></div>
    <div class="drow"><button type="button" class="gl lnk" data-a="reset">↻ ${U.reset}</button><button type="button" class="gold${taken ? ' off' : ''}" data-a="take">${taken ? U.drop : U.take}</button></div></div>`;
}
export const statLine = () => { const B = calc(); return BASE8.map(k => `${WORDS.stat[k]} ${statText(k, B.S[k])}`).join(' ・ '); };
