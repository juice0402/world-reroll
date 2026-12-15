// 装備まわりの ページ（設定画 20・24・25）：装備 → 変更の 一覧 → くわしく（つけた 姿・数字・比べ・カスタム）→ カスタム
// 解放は お店で。ここは つけるだけ（まだの 物は お店へ 案内）
import { SAVE, HOLE_OWNER, calc } from './build.js';
import { GEAR } from './data/gear.js';
import { CUSTOMS, SPECIALS } from './data/kit.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { lines, actLine, needNotes, wnote } from './describe.js';
import { iconImg, iconSpin } from './icons.js';
import { GY } from './glyphs.js';
import { KEEPER_IDS } from './keepers.js';
import { U, UI, esc, cur, famOf, slotWord, holesOf, listFor, where, removable, dataOf, tagOf, wpnRows, diffOf, diffHtml, shopOf } from './base.js';

const ic = (id, big) => id ? iconImg(id, dataOf(id) && dataOf(id).fx, big ? 'ic big' : 'ic') : `<span class="ic${big ? ' big' : ''} none"></span>`;
const dots = k => holesOf(k).map(h => `<i class="${SAVE.custom[h] ? 'on' : ''}"></i>`).join('');

// 装備：四すみの 枠（右下に カスタムの 点）・まん中に 浮き島の ペンギン・下の 板に スキルと 必殺技・えらんだ 枠・お店
function tile(k, pos) {
  const id = cur(k);
  return `<button type="button" class="glass tile ${pos}" data-a="sel" data-k="${k}">${ic(id, 1)}<b>${slotWord(k)}</b><span class="dots">${dots(k)}</span></button>`;
}
export function gearPage() {
  const sk = [0, 1, 2].map(i => { const k = 'skill' + i, id = SAVE.skills[i]; return `<button type="button" class="card sk" data-a="sel" data-k="${k}">${id ? iconImg(id, null, 'ic') : GY.plus}</button>`; }).join('');
  const k = UI.slot && !UI.slot.startsWith('hole') ? UI.slot : 'weapon', id = cur(k);
  const hs = holesOf(k), cus = hs.length ? `<span class="cmini">${hs.map(h => SAVE.custom[h] ? iconImg(SAVE.custom[h]) : '<i></i>').join('')}</span>` : '';
  return `<div class="gwrap">${tile('weapon', 'tl')}${tile('armor', 'tr')}${tile('acc0', 'bl')}${tile('acc1', 'br')}<div id="st3d" data-m="pen" data-cw=".64"></div></div>
    <div class="pnl">
      <div class="lb"><b>${U.skills}</b><i></i><b class="gt">${WORDS.slot.special}</b></div>
      <div class="skrow">${sk}<span class="vl"></span><button type="button" class="card sk sp" data-a="sel" data-k="special">${iconImg(SAVE.special, null, 'ic')}</button></div>
      <div class="selrow"><span class="ibox">${ic(id, 1)}</span><span class="nt"><b>${id ? esc(nameOf(id)) : U.empty}</b><small>${id ? esc(tagOf(id)) : slotWord(k)}</small></span>${cus}<button type="button" class="glass chgb" data-a="nav" data-p="chg" data-k="${k}">${U.change}${GY.next}</button></div>
      <div class="shops">${KEEPER_IDS.map(s => `<button type="button" class="kp" data-a="nav" data-p="shop" data-id="${s}"><span class="face">${iconImg('keeper:' + s, null, 'ic')}</span><b>${WORDS.shop[s]}</b></button>`).join('')}</div>
    </div>`;
}

// 変更の 一覧（24 左）：いま つけている 物・種類の タブ（武器）・一覧・えらんだ 物の 欄
export function chgPage() {
  const k = UI.slot, f = famOf(k), now = cur(k);
  let ids = listFor(k);
  const kinds = f === 'weapon' ? [...new Set(ids.map(id => GEAR[id].kind))] : [];
  if (f === 'weapon' && UI.wk !== 'all') ids = ids.filter(id => GEAR[id].kind === UI.wk);
  const pick = UI.pick && ids.includes(UI.pick) ? UI.pick : ids.includes(now) ? now : ids[0] || now;   // 下の 欄は いま 見えて いる 一覧の 中から
  const tabs = kinds.length ? `<div class="wtabs"><button type="button" class="${UI.wk === 'all' ? 'on' : ''}" data-a="wk" data-k="all">${GY.tree}<span>${U.all}</span></button>${kinds.map(kd => { const rep = listFor(k).find(id => GEAR[id].kind === kd); return `<button type="button" class="${UI.wk === kd ? 'on' : ''}" data-a="wk" data-k="${kd}">${iconImg(rep, null, 'ic')}<span>${WORDS.kind[kd]}</span></button>`; }).join('')}</div>` : '';
  const cells = ids.map(id => { const own = !!SAVE.own[id], other = own && where(k, id);
    return `<button type="button" class="card cell${id === pick ? ' sel' : ''}${own ? '' : ' lock'}" data-a="pick" data-id="${id}">${ic(id, 1)}<b>${esc(nameOf(id))}</b>${id === now ? `<em>${U.equipped}</em>` : other ? `<em class="o">${slotWord(other)}</em>` : ''}${own ? '' : `<span class="lk">${GY.lock}</span>`}</button>`; }).join('');
  const foot = pick ? pickBar(k, pick, now) : '';
  return `<div class="curbar card">${ic(now)}<span class="gl2">${U.equipped}</span><b>${now ? esc(nameOf(now)) : U.empty}</b></div>${tabs}<div class="grid g3 scroll">${cells}</div>${foot}`;
}
function pickBar(k, id, now) {
  const own = !!SAVE.own[id], d = diffOf(k, id);
  const btn = !own ? `<button type="button" class="glass" data-a="toshop" data-id="${id}">${fill(U.toShop, { s: WORDS.shop[shopOf(id)] })}</button>`
    : id === now ? (removable(k) ? `<button type="button" class="glass" data-a="off">${U.remove}</button>` : `<button type="button" class="gold off" disabled>${U.equipped}</button>`)
    : `<button type="button" class="gold" data-a="equip" data-id="${id}">${U.doEquip}</button>`;
  return `<div class="pnl pick"><div class="dh"><span class="ibox">${iconSpin(id, dataOf(id).fx)}</span><span class="nt"><b>${esc(nameOf(id))}</b><small>${esc(tagOf(id))}</small>
    ${own ? (id !== now && d.length ? `<span class="diff">${diffHtml(d)}</span>` : '') : `<small class="lkm">${GY.lock}${fill(U.lockedAt, { s: WORDS.shop[shopOf(id)] })}</small>`}</span></div>
    <div class="drow"><button type="button" class="glass" data-a="see" data-id="${id}">${U.see}</button>${btn}</div></div>`;
}

// くわしく（24 右）：つけた 姿（装備）か 大きな アイコン・数字の 行・装備時の 比較・カスタム 2つ・装備する
export function detPage() {
  const k = UI.slot, f = famOf(k), id = UI.pick, d = dataOf(id), own = !!SAVE.own[id], now = cur(k);
  const gearSlot = f === 'weapon' || f === 'armor' || f === 'acc';
  const rows = [];
  if (GEAR[id] && GEAR[id].slot === 'weapon') { rows.push(...wpnRows(GEAR[id].kind)); if (wnote(GEAR, id)) rows.push(['', wnote(GEAR, id)]); }
  if (SPECIALS[id]) rows.push([U.cdSec.replace(' {n}秒', ''), d.cd + '秒'], ['', actLine(d.act)]);
  for (const l of lines(d.fx)) rows.push(['', l]);
  for (const l of needNotes(d.fx, calc(SAVE))) rows.push(['', '※ ' + l]);   // 条件が たりない 効果
  const diff = own && id !== now ? diffOf(k, id) : [];
  const hs = gearSlot ? holesOf(k) : [];
  const cus = hs.length ? `<div class="lb"><b>${U.custom}</b><i></i></div><div class="cus2">${hs.map((h, i) => { const c = SAVE.custom[h]; return `<button type="button" class="card cslot" data-a="cus" data-k="${k}" data-h="${i}">${c ? iconImg(c) : `<span class="pl">${GY.plus}</span>`}<b>${c ? esc(nameOf(c)) : U.unset}</b></button>`; }).join('')}</div>` : '';
  const btn = !own ? `<button type="button" class="gold" data-a="toshop" data-id="${id}">${fill(U.toShop, { s: WORDS.shop[shopOf(id)] })}</button>`
    : id === now ? `<button type="button" class="gold off" disabled>${U.equipped}</button>` : `<button type="button" class="gold" data-a="equip" data-id="${id}">${U.doEquip}</button>`;
  return `<div id="st3d" ${gearSlot ? 'data-m="pen"' : ''} class="dst">${gearSlot ? '' : `<span class="bigic">${iconSpin(id, d.fx, 'ic huge')}</span>`}</div>
    <div class="pnl">
      <div class="dh"><span class="ibox">${iconSpin(id, d.fx)}</span><span class="nt"><b>${esc(nameOf(id))}</b><small>${esc(tagOf(id))}</small></span></div>
      <div class="rows">${rows.map(([a, b]) => `<div class="rw">${a ? `<span>${esc(a)}</span><b>${esc(b)}</b>` : `<p>${esc(b)}</p>`}</div>`).join('')}</div>
      ${diff.length ? `<div class="cmp"><span>${U.cmp}</span><span class="diff">${diffHtml(diff)}</span></div>` : ''}
      ${cus}<div class="drow1">${btn}</div>
    </div>`;
}

// カスタム（25）：つける 装備・穴 2つ・共通カスタムの 一覧・えらんだ 物の 欄（えらばない ときは 発動効果）
export function cusPage() {
  const k = UI.slot, gid = cur(k), hs = holesOf(k), h = hs[UI.hole] ?? hs[0], here = SAVE.custom[h];
  const slots = hs.map((hh, i) => { const c = SAVE.custom[hh]; return `<button type="button" class="card cslot${i === UI.hole ? ' sel' : ''}" data-a="hole" data-h="${i}">${c ? iconImg(c) : `<span class="pl">${GY.plus}</span>`}<b>${c ? esc(nameOf(c)) : U.unset}</b>${c ? GY.redo : ''}</button>`; }).join('');
  const cells = Object.keys(CUSTOMS).map(id => { const own = !!SAVE.own[id], at = SAVE.custom.indexOf(id);
    const mark = at === h ? `<span class="ck">${GY.check}</span>` : at >= 0 ? `<em class="o">${slotWord(HOLE_OWNER[at])}</em>` : '';
    return `<button type="button" class="card cell sm${UI.cpick === id ? ' sel' : ''}${own ? '' : ' lock'}" data-a="cpick" data-id="${id}">${iconImg(id)}<b>${esc(nameOf(id))}</b>${mark}${own ? '' : `<span class="lk">${GY.lock}</span>`}</button>`; }).join('');
  let foot;
  if (UI.cpick) {
    const id = UI.cpick, own = !!SAVE.own[id], on = id === here;
    const btn = !own ? `<button type="button" class="gold" data-a="toshop" data-id="${id}">${fill(U.toShop, { s: WORDS.shop.jeweler })}</button>`
      : on ? `<button type="button" class="glass" data-a="coff">${U.remove}</button>` : `<button type="button" class="gold" data-a="cset" data-id="${id}">${U.set}</button>`;
    foot = `<div class="dh"><span class="ibox">${iconSpin(id, null)}</span><span class="nt"><b>${esc(nameOf(id))}</b>${lines(CUSTOMS[id].fx).map(l => `<small>${esc(l)}</small>`).join('')}</span></div><div class="drow1">${btn}</div>`;
  } else {
    const fxs = hs.map(hh => SAVE.custom[hh]).filter(Boolean);
    foot = `<div class="lb"><b>${U.fxT}</b><i></i></div>${fxs.length ? fxs.map(c => `<div class="fxr">${iconImg(c)}<b>${esc(nameOf(c))}</b><span>${esc(lines(CUSTOMS[c].fx).join(' / '))}</span></div>`).join('') : `<p class="st">${U.unset}</p>`}
      <p class="whole">${gid ? U.whole : slotWord(k) + '：' + U.empty}</p><div class="drow1"><button type="button" class="gold" data-a="back">${U.done}</button></div>`;
  }
  return `<div class="ctop"><span class="bigic">${gid ? iconSpin(gid, dataOf(gid).fx, 'ic huge') : '<span class="ic huge none"></span>'}</span><b>${gid ? esc(nameOf(gid)) : slotWord(k)}</b></div>
    <div class="cus2">${slots}</div><div class="lb"><b>${U.common}</b><i></i></div><div class="grid g3 scroll">${cells}</div><div class="pnl pick">${foot}</div>`;
}
