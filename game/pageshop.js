// お店（設定画 21・22）と スキルツリー（20 の 縦5本）
// お店：上に 工房の 舞台と 店主（3D・ひとこと）・タブ・一覧・えらんだ 物・必要素材・解放（解放は ここだけ）
// ツリー：5本の 道を 下から 上へ・ひし形の 点（道ごとの 色）・取得ずみ／えらんでいる／取れる／まだ を 見た目で 分ける
import { SAVE, pointsLeft, pointsAll, expNext } from './build.js';
import { TUNE } from './data/tune.js';
import { TREE, NODES } from './data/tree.js';
import { SPECIALS } from './data/kit.js';
import { PATH_C } from './data/iconmodels.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { lines, actLine, wnote } from './describe.js';
import { GEAR } from './data/gear.js';
import { iconImg, iconSpin } from './icons.js';
import { GY } from './glyphs.js';
import { U, UI, esc, dataOf, tagOf, matCard, nextDelivery, shopStock, canBuy } from './base.js';
import { ATELIER, atelierPage } from './atelier.js';
import { SHOP_LOOK } from './data/shops.js';

const hex = c => '#' + c.toString(16).padStart(6, '0');

export function shopPage() {
  const id0 = UI.shop, tabs = shopStock(id0), ti = Math.min(UI.tab, tabs.length - 1), [, ids] = tabs[ti];
  const pick = UI.spick && ids.includes(UI.spick) ? UI.spick : ids.find(id => !SAVE.own[id]) || ids[0];
  // 店主の ひとこと（指南書 44）：控えめな 1行の 字幕。お店に 入った とき・解放した ときだけ すっと 出て 数秒で 消える（えらぶ たびには 出さない）
  const next=nextDelivery(id0);
  const say = UI.said && performance.now() - UI.saidT < 4000 ? WORDS.hello[id0][1]
    : next ? `次の入荷は ROLL ${String(next).padStart(2,'0')} だよ` : WORDS.hello[id0][0], sk = id0 + '|' + say + '|' + (UI.said ? UI.saidT : 0), fresh = UI.sayKey !== sk; UI.sayKey = sk;
  const sayH = fresh ? `<span class="say" role="status">${esc(say)}</span>` : '';
  if (ATELIER[id0]) return atelierPage(sayH);   // 指南書 46 の 形（data/shops.js の ui46）
  const tabH = tabs.length > 1 ? `<div class="seg big">${tabs.map(([t], i) => `<button type="button" class="${i === ti ? 'on' : ''}" data-a="tab" data-i="${i}">${WORDS.tab[t]}</button>`).join('')}</div>` : '';
  const cells = ids.map(id => { const own = !!SAVE.own[id];
    return `<button type="button" class="card cell sm${id === pick ? ' sel' : ''}${own ? ' own' : ''}" data-a="spick" data-id="${id}">${iconImg(id, dataOf(id).fx)}<b>${esc(nameOf(id))}</b>${own ? `<span class="ck">${GY.check}</span>` : canBuy(id) ? '<span class="can"></span>' : ''}</button>`; }).join('');
  const d = dataOf(pick), own = !!SAVE.own[pick], cost = d.cost || {};
  const sub = SPECIALS[pick] ? `<small>${esc(actLine(d.act))}</small><small class="cd">${GY.redo}${fill(U.cdSec, { n: d.cd })}</small>` : [wnote(GEAR, pick), ...lines(d.fx).slice(0, 2)].filter(Boolean).map(l => `<small>${esc(l)}</small>`).join('');
  const need = own ? `<p class="st okm">${GY.check}${U.unlocked}</p>` : `<div class="lb"><b>${U.needT}</b><i></i></div><div class="mgrid">${Object.keys(cost).map(m => matCard(m, cost[m])).join('')}</div>`;
  const btn = own ? `<button type="button" class="glass" data-a="wear" data-id="${pick}">${U.wear}${GY.next}</button>`
    : `<button type="button" class="gold${canBuy(pick) ? '' : ' off'}" data-a="unlock" data-id="${pick}">${U.unlock}</button>`;
  return `<div id="st3d" class="sst"${SHOP_LOOK[id0].stage ? ' data-full="1"' : ''}>${sayH}</div>
    <div class="pnl shop">${tabH}<div class="grid g4 scroll${ids.length > 8 ? ' more' : ''}">${cells}</div>
      <div class="dh"><span class="ibox">${iconSpin(pick, d.fx)}</span><span class="nt"><b>${esc(nameOf(pick))}</b>${sub}</span></div>
      ${need}<div class="drow1">${btn}</div></div>`;
}

export function treePage() {
  const left = pointsLeft(), all = pointsAll();
  const cols = TREE.map(p => {
    const c = hex(PATH_C[p.id]);
    const nodes = p.nodes.slice().reverse().map(n => {
      const on = SAVE.tree[n.id], can = !on && (n.i === 0 || SAVE.tree[p.nodes[n.i - 1].id]);
      return `<button type="button" class="nd ${on ? 'on' : can ? 'open' : 'lock'}${UI.node === n.id ? ' sel' : ''}" data-a="nsel" data-id="${n.id}"><span class="dia">${iconImg(n.id, null, 'ic')}</span>${n.pt > 1 ? `<em>${n.pt}</em>` : ''}</button>`;
    }).join('');
    const lit = p.nodes.filter(n => SAVE.tree[n.id]).length;
    return `<div class="tcol${p.id === (NODES[UI.node] || NODES.a1).path ? ' cur' : ''}" style="--c:${c};--lit:${Math.max(0, lit - 1) / 3}"><div class="tnodes">${nodes}</div><b class="tpath">${WORDS.path[p.id]}</b></div>`;
  }).join('');
  const n = NODES[UI.node] || NODES.a1, taken = SAVE.tree[n.id], c = hex(PATH_C[n.path]);
  const nxt = all >= TUNE.spMax ? U.maxPt : fill(U.nextPt, { n: expNext() });
  return `<div class="tcols">${cols}</div><p class="tnext">${nxt}</p>
    <div class="pnl"><div class="dh"><span class="dia big" style="--c:${c}">${iconSpin(n.id, null)}</span><span class="nt"><small>${fill(U.step, { p: WORDS.path[n.path], n: n.i + 1 })}${n.pt > 1 ? '・' + fill(U.pt, { n: n.pt }) : ''}</small><b>${esc(WORDS.node[n.id] || lines(n.fx)[0])}</b>${lines(n.fx).slice(WORDS.node[n.id] ? 0 : 1).map(l => `<small>${esc(l)}</small>`).join('')}</span></div>
    <div class="drow"><button type="button" class="glass" data-a="reset">${GY.redo}${U.reset}</button><button type="button" class="gold${taken ? ' off' : ''}${!taken && left < n.pt ? ' dim' : ''}" data-a="take">${taken ? U.drop : U.take}</button></div></div>`;
}
