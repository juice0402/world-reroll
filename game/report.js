import { readyStar,starred } from './shopKit.js';
// 詳細は開いたときだけ組み立てる。旧記録は保存された上位分のみで合計や比率を推測しない。
import { recordOf, deliveries, specialMat } from './results.js';
import { WORDS, nameOf } from './data/words.js';
import { sourceName } from './synergy.js';
import { iconImg } from './icons.js';
import { GY } from './glyphs.js';
import { esc, shopOf } from './base.js';

export function shopNews(r) {
  const items=deliveries(r);
  if (!items.length) return '';
  const n=items.filter(it=>readyStar(it.id)).length;
  return `<button type="button" class="glass rsNews"  data-a="news"><small>${n?'★ 解放可能':'お店'}</small><b>${n||items.length}品</b>${GY.next}</button>`;
}
export function newsList(r) {
  return deliveries(r).sort((a,b)=>Number(readyStar(b.id))-Number(readyStar(a.id))).map(({id,ready,fresh})=>
    `<button class="glass rsGood" data-a="toshop" data-id="${id}"><i class="rsIcon"></i>
      <span><small>${starred(id)?'★ ':''}${WORDS.shop[shopOf(id)]}${fresh?' ・ 新入荷':''}</small>${esc(nameOf(id))}</span>
      ${ready?'<b>解放可能</b>':''}${GY.next}</button>`).join('');
}
// 初めて深く潜った回も、一覧全品の3Dアイコンを一度に作らない。
let observer;
export function watchGoods(list) {
  observer?.disconnect();
  observer=null;
  if (!list) return;
  const paint=el=>{el.innerHTML=iconImg(el.parentElement.dataset.id);};
  if (globalThis.IntersectionObserver) {
    observer=new IntersectionObserver((entries,self)=>{
      for (const {target,isIntersecting} of entries) if (isIntersecting && self===observer) {
        self.unobserve(target);
        paint(target);
      }
    },{root:list});
  }
  for (const el of list.querySelectorAll('.rsIcon')) observer?observer.observe(el):paint(el);
}
const row=(key,value)=>`<div class="sr"><span>${esc(key)}</span><b>${esc(value)}</b></div>`;
const number=v=>v>0 && v<.5?'1未満':Math.round(v||0).toLocaleString('ja-JP');
const fold=(title,html)=>html?`<details><summary>${title}</summary>${html}</details>`:'';

function review(d) {
  const {end,loss,victory}=d;
  const lines=[];
  if (end) {
    const fall=end.why==='fall';
    lines.push(row(fall?'転落':'最後の一撃',fall?'足場の崩落':loss?.last||'HP切れ'));
    if (end.boss) lines.push(row(end.boss.name,'残りHP '+end.boss.left+'%'));
  }
  if (victory && Number.isFinite(victory.time)) {
    const sec=Math.round(victory.time);
    lines.push(row(victory.name,'討伐 '+Math.floor(sec/60)+'分'+sec%60+'秒'));
  }
  return lines.length?'<section class="rsRecap">'+lines.join('')+'</section>':'';
}

export function repHtml(r) {
  const K=WORDS.ui.rk, d=recordOf(r);
  const bag=Object.keys(r.bag||{}).filter(m=>r.bag[m]>0);
  const hits=d?.hits||r.dmg||[];
  const damage=hits.map(([id,v])=>{
    const ratio=d?.total?100*v/d.total:0;
    const share=ratio?(ratio<1?'＜1':Math.round(ratio))+'%　':'';
    return `<div class="rsHit" style="--share:${ratio}%">${row(sourceName(id),share+number(v))}</div>`;
  });
  const common=row('技・装備の回復',number(r.healed))+row(K.barrier,number(r.barrier));
  const top=d?row('総ダメージ',number(d.total))+row('最大の一撃',number(d.best)):
    row('到達ロール',r.roll)+row(K.kills,r.kills);
  const taken=d?.loss;
  const worst=taken && [...taken.sources].sort((a,b)=>b[1]-a[1])[0];
  return `<div class="rep rsReport">${d?review(d):''}
    <div class="sg">${top}${common}</div>
    ${damage.length?'<h5>ダメージ内訳</h5>'+damage.slice(0,3).join('')+fold('ほかの攻撃',damage.slice(3).join('')):''}
    ${worst?'<h5>最もHPを削られた攻撃</h5>'+row(worst[0],number(worst[1])):''}
    ${d?fold('冒険の記録',row('到達ロール',r.roll)+row(K.kills,r.kills)+row('被ダメージ',number(taken?.total))):''}
    ${fold('発動回数・連鎖',(r.fires||[]).map(([id,n])=>row(sourceName(id),n+'回')).join('')+row(K.capped,r.capped+'回'))}
    ${fold('持ち帰った素材',bag.length?`<div class="mgrid">${bag.map(m=>`<div class="mc${specialMat(m)?' rare':''}">${iconImg(m)}<span><small>${esc(nameOf(m))}</small><b>+${r.bag[m]}</b></span></div>`).join('')}</div>`:'')}
  </div>`;
}
