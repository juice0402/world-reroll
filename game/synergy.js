// 戦闘と同じ判定を使い、完成した連携、あと一枠の連携の順で見せる。
import { GEAR } from './data/gear.js';
import { combinations, dataOf } from './build.js';
import { LINKS } from './data/synergy.js';
import { SYNERGY } from './data/tune.js';
import { WORDS, nameOf } from './data/words.js';

const names = new Map(LINKS.map(link=>['link_'+link.id,link.name]));
export const sourceName = id => names.get(id) || nameOf(id);
export function linkSummary() {
  const ready=combinations().filter(c=>c.active);
  const text=ready.length ? ready.map(c=>c.link.name+(c.bonus?'＋':'')).join('・') : '組み合わせを見る';
  return `<button type="button" data-a="links" class="glass syOpen"><b>連携</b>　${text}　›</button>`;
}
// 条件のある追撃は、別枠で起点を用意する遊び方も伝える。
const tips={
  nest:['callPen','queenNectar'], bastion:['shell','starGuard'], spore:['venomNeedle','venomFang'],
  flare:['emberAura','flameEdge'], glacier:['frostBreath','frostEdge'], shell:['lifeStrike','lifeRing'],
};
function card({link:l,matches,count,active,bonus},kinds,visible) {
  const sets=[l.skills,l.customs,l.acc].map(ids=>ids.filter(visible));
  if(sets.some(ids=>!ids.length)) return '';
  const gear=l.kinds.filter(k=>kinds.has(k)).map(k=>WORDS.kind[k]);
  if(visible(l.armor)) gear.push(nameOf(l.armor));
  const hints=(tips[l.id]||[]).filter(visible).map(nameOf);
  const {fx,normal,strong}=SYNERGY[l.id];
  const power={def:'防御力',heal:'回復力',hp:'最大HP'}[fx.act.of] || '攻撃力';
  const mark=active ? bonus?'成立＋':'成立' : 'あと'+(matches.length-count)+'枠';
  const rows=sets.map((ids,i)=>
    `<div class="${matches[i]?'met':''}">${matches[i]?'✓':'○'} ${['スキル','カスタム','装飾品'][i]}　${ids.map(nameOf).join(' / ')}</div>`);
  const rate=fx.every ? fx.every+(fx.ev==='move'?'マス':'回')+'ごと　' : '';
  const extra=fx.act.bar ? '　バリア '+fx.act.bar+'%' : '';
  return `<details class="syCard" ${active?'open':''}><summary><b>${l.name}</b>　${mark}</summary>
    <p>${l.text}</p><small>${rate}再発動 ${fx.cd}秒<br>${power}の ${normal}% ${gear.length ? `→ 強化 ${strong}%` : ''}${extra}</small>
    ${rows.join('')}${gear.length ? `<div class="${bonus?'met':''}">${bonus?'✓':'○'} 強化　${gear.join(' / ')}</div>` : ''}
    ${hints.length ? `<small>起点の例　${hints.join(' / ')}</small>` : ''}</details>`;
}
export function linksHtml(visible=dataOf) {
  const kinds=new Set(Object.keys(GEAR).filter(visible).map(id=>GEAR[id].kind));
  return '<div class="syIntro">スキル・カスタム・装飾品を各行から1つずつ装備。武器か防具が合うと強化。</div>'+
    combinations().sort((a,b)=>b.count-a.count || Number(b.bonus)-Number(a.bonus)).map(c=>card(c,kinds,visible)).join('');
}

// 装備変更のときだけ。戦闘中は連携ごとの通知を重ねない。
export function linkChange(change) {
  const before=combinations();
  change();
  const gained=combinations().filter((c,i)=>c.active&&(!before[i].active || (c.bonus&&!before[i].bonus)));
  if(!gained.length) return '';
  const first=gained[0];
  return '連携　'+first.link.name+(first.bonus?'＋':'')+(gained.length>1?' ほか'+(gained.length-1)+'件':'');
}
