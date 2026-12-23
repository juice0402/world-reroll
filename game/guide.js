import { GUIDE } from './data/guide.js';
import { recorded, progress, titles, equipped, wear, newTitles, recentTitleIds, markRead, notSaved, titleName } from './guideRecord.js';
import { SAVE } from './build.js';
import { inspect, stopArt, thumbnail, updateArt } from './guideArt.js';
import { sfx } from './sound.js';

const tabs = {foes:'敵図鑑',mats:'素材図鑑',titles:'称号'};
const icon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/><path d="M6 8l3 1M6 12l3 1M16 5v7l2-2 1 1V4"/></svg>';
export function guideButton() {
  return '<button type="button" id="openGuide" class="glass">'+icon+'図鑑'+(newTitles().length ? '<i></i>' : '')+'</button>';
}
let dialog, tab, selected, list, observer, pending, frame;
const num = n => String(n+1).padStart(2,'0');
const count = key => key==='titles' ? titles().filter(t=>t.open).length : progress(key);
const entries = key => key==='titles' ? titles() : GUIDE[key];
const small = () => matchMedia('(prefers-reduced-motion: reduce)').matches || SAVE.opt?.lite;
const unknown = `<span class="gdMystery" role="img" aria-label="未発見">
  <svg viewBox="0 0 20 22" aria-hidden="true">
    <path fill="#aa6d37" d="M4 5h4v4H4zm8 2h4v4h-2v2h-2v2H8v-4h4zm-4 11h4v4H8z"/>
    <path fill="currentColor" d="M6 1h8v2h2v6h-2v2h-2v3H8V9h2V7h2V5H8v2H4V3h2zm2 15h4v4H8z"/>
    <path fill="#fff4d3" d="M6 1h8v1H6zM4 3h2v1H4zm4 13h4v1H8z"/>
  </svg></span>`;

// 固有素材の入手先からも、未討伐の相手は名前の代わりに出現条件を案内する。
function hintFor(e) {
  if (!e.source || recorded('foes',e.source)) return e.how;
  return GUIDE.foes.find(f=>f.id===e.source).how;
}

// 選択中の模型だけが動く。一覧の撮影は見えているものから1こま1枚。
function stopIcons() {
  observer?.disconnect(); cancelAnimationFrame(frame); frame=0; pending=new Set();
}
function thumbnails(rows) {
  stopIcons();
  function next() {
    frame=0;
    const slot = pending.values().next().value;
    if (!slot || !dialog.open) return;
    pending.delete(slot); observer.unobserve(slot);
    slot.replaceChildren(thumbnail(rows[+slot.dataset.art]));
    if (pending.size) frame=requestAnimationFrame(next);
  }
  observer=new IntersectionObserver((changes,source)=>{
    if (source!==observer) return;
    for (const item of changes) {
      if (item.isIntersecting) pending.add(item.target);
      else pending.delete(item.target);
    }
    if (!frame && pending.size) frame=requestAnimationFrame(next);
  },{root:list});
  for (const el of list.querySelectorAll('[data-art]')) observer.observe(el);
}
function detail() {
  const e=GUIDE[tab][selected], n=recorded(tab,e.id), mat=tab==='mats';
  const hidden=!n && e.mystery, hint=hintFor(e);
  const got = mat ? '所持 '+(SAVE.mats[e.id]||0) : (e.id==='chest'?'開封 ':'撃破 ')+n;
  dialog.querySelector('.gdDetail').innerHTML = `
    <div class="gdArt">${hidden ? unknown : '<canvas class="ic"></canvas>'}<small>No. ${num(selected)}</small></div>
    <div class="gdAbout">${hint===hidden ? '' : '<small>'+hint+'</small>'}<h2>${hidden || e.name}</h2>
    <b>${n ? '◆ '+(mat?'発見済み　':'')+got : '◇ 未発見'}</b></div>
    <div class="gdPlace"><strong>${mat?'入手先':'出現先'}</strong><span>${e.where.join('・')}</span></div>
    ${n ? '<p>'+e.text+'</p>' : ''}`;
  dialog.querySelector('.gdDetail').scrollTop=0;
  if (hidden) stopArt();
  else inspect(e,dialog.querySelector('.gdArt canvas'),small());
  for (const b of list.children) b.setAttribute('aria-pressed',String(+b.dataset.index===selected));
}
// 未獲得の特別な称号だけ、答えや達成数を伏せる。条件判定は元のまま。
const clues={
  bone:['夜の呼び声','呼び主を倒す前に、小さな骨たちに何度も会おう。'],
  echo:['そろいの景色','左右が同じ景色になったら、まだ見ぬ主を探そう。'],
  star:['空からの贈り物','流れ星が地面に届いたら、消える前に近づいてみよう。'],
  rareHunter:['三つの足跡','いつもと違う姿を追おう。同じ相手ばかりでは足りない。'],
  keeper:['最後の灯り','灯籠が並ぶ庭で、ひときわ大きな羽音を追って。'],
};
const clue=t=>!t.open && clues[t.id];
function titlePanel(rows) {
  const t=rows[selected], active=equipped()===t.id, hint=clue(t);
  dialog.querySelector('.gdDetail').scrollTop=0;
  dialog.querySelector('.gdDetail').innerHTML=`
    <div class="gdMedal"><small>${active?'装着中':t.open?'獲得済み':'未獲得'}</small>
    <h2>${hint?'？？？':t.name}</h2><span>${hint?hint[1]:t.goal}</span>
    <button type="button" class="${t.open?'gold':''}" data-wear="${t.id}" ${t.open?'':'disabled'}>${active?'称号を外す':t.open?'称号をつける':hint?'秘密の称号':Math.min(t.value,t.need)+' / '+t.need}</button></div>`;
  for (const b of list.children) {
    const i=+b.dataset.index;
    b.setAttribute('aria-pressed',String(i===selected));
    if (b.querySelector('em')) b.querySelector('em').textContent=equipped()===rows[i].id?'装着中':'獲得';
  }
}
function show(key,prizes=false) {
  tab=key;
  const rows=entries(key), isTitle=key==='titles';
  const recent=prizes?recentTitleIds():[];
  const first=recent[0] || newTitles()[0] || equipped();
  selected=isTitle ? Math.max(0,rows.findIndex(t=>t.id===first)) : 0;
  dialog.dataset.tab=key;
  dialog.querySelector('.gdTabs').innerHTML=Object.keys(tabs).map(k=>`
    <button type="button" data-tab="${k}" aria-pressed="${k===key}">${tabs[k]}<small>${count(k)} / ${entries(k).length}</small>${k==='titles' && newTitles().length?'<i></i>':''}</button>`).join('');
  list.scrollTop=0; dialog.querySelector('.gdDetail').scrollTop=0;
  stopIcons(); stopArt();
  list.innerHTML=rows.map((e,i)=>{
    const hint=isTitle && clue(e);
    const found= isTitle ? e.open : recorded(key,e.id)>0;
    if (!found && e.mystery) return `<button type="button" data-index="${i}">${unknown}
      <span><small>No. ${num(i)}　${e.mystery}</small><b>${e.where.join('・')}</b></span></button>`;
    return `<button type="button" data-index="${i}" class="${found?'found':''}${recent.includes(e.id)?' gdRecent':''}">
      ${isTitle ? '<span class="gdGem">'+(found?'◆':'◇')+'</span>' : '<span data-art="'+i+'"></span>'}
      <span><small>${hint?hint[0]:isTitle?e.goal:'No. '+num(i)}</small><b>${hint?'？？？':e.name}</b></span>
      ${isTitle ? found?'<em></em>':hint?'<small>手がかり</small>':'<small>'+e.value+'/'+e.need+'</small>' : found?'<em>◆</em>':''}</button>`;
  }).join('');
  if (isTitle) {
    titlePanel(rows);
    list.children[selected].scrollIntoView({block:'nearest'});
    markRead(); dialog.querySelector('.gdTabs i')?.remove();
  } else { detail(); thumbnails(rows); }
  status();
}
function status() {
  dialog.querySelector('footer').textContent=notSaved() ? '保存できません。今回の変更はこの画面を閉じるまで有効です。' :
    tab==='titles' ? '装着中　'+(titleName(equipped()) || 'なし') : tab==='foes' ? '◆  倒すと記録　・　冒険終了時に更新' : '◆  拾うと記録　・　持ち帰れなくても残ります';
}
export function mountGuide() {
  dialog=document.createElement('dialog');
  dialog.id='fieldGuide'; dialog.setAttribute('aria-label','冒険図鑑');
  dialog.innerHTML=`<section><header>${icon}<h1>冒険図鑑</h1><button type="button" aria-label="図鑑を閉じる" data-close>×</button></header>
    <nav class="gdTabs"></nav><div class="gdBody"><div class="gdDetail" aria-live="polite"></div>
    <div class="gdList"></div></div><footer></footer></section>`;
  document.body.append(dialog);
  list=dialog.querySelector('.gdList');
  document.getElementById('base').addEventListener('click',e=>{
    const b=e.target.closest('#openGuide,[data-prizes]');
    if (!b || dialog.open) return;
    sfx('tap'); dialog.showModal(); show(b.id?'foes':'titles',!b.id);
  });
  dialog.addEventListener('close',()=>{
    stopIcons(); stopArt(); dialog.querySelector('.gdDetail').replaceChildren(); list.replaceChildren();
    document.querySelector('#openGuide i')?.remove();
    if (newTitles().length) document.getElementById('openGuide')?.insertAdjacentHTML('beforeend','<i></i>');
    const badge=document.getElementById('homeTitle');
    if (badge) { badge.textContent=titleName(equipped()); badge.hidden=!badge.textContent; }
    sfx('back');
  });
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (!b || b.disabled) return;
    const a=b.dataset;
    if ('close' in a) { dialog.close(); return; }
    if (a.tab) { show(a.tab); dialog.querySelector('[data-tab="'+tab+'"]').focus({preventScroll:true}); }
    if (a.index!=null) {
      selected=+a.index;
      if (tab==='titles') titlePanel(titles());
      else detail();
    }
    if (a.wear) {
      if (wear(equipped()===a.wear?'':a.wear)) { titlePanel(titles()); status(); sfx('equip'); }
    } else sfx('tap');
  });
}

// 図鑑の背面ではホームの3D描画を休む。
export function guideFrame(dt) {
  if (!dialog?.open) return false;
  updateArt(dt); return true;
}
