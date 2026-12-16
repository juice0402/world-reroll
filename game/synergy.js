// 戦闘と同じ判定を使い、完成した連携、あと一枠の連携の順で見せる。
import { combinations } from './build.js';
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
  nest:'召喚役にはこぺん呼びや女王のしずく。',
  bastion:'バリアは魔法の殻や星晶の守りで張れる。',
  spore:'毒を付けるなら毒針や毒の牙。',
  flare:'燃焼を始めるなら炎の輪や燃えたつ刃。',
  glacier:'凍結には氷の息や凍てつく刃。',
  shell:'回復のきっかけには命の一撃や吸命の小環。',
};
function card({link:l,matches,count,active,bonus}) {
  const {fx,normal,strong}=SYNERGY[l.id];
  const power={def:'防御力',heal:'回復力',hp:'最大HP'}[fx.act.of] || '攻撃力';
  const mark=active ? bonus?'成立＋':'成立' : 'あと'+(matches.length-count)+'枠';
  const sets=[l.skills,l.customs,l.acc].map((ids,i)=>
    `<div class="${matches[i]?'met':''}">${matches[i]?'✓':'○'} ${['スキル','カスタム','装飾品'][i]}　${ids.map(nameOf).join(' / ')}</div>`);
  const rate=fx.every ? fx.every+(fx.ev==='move'?'マス':'回')+'ごと　' : '';
  const extra=fx.act.bar ? '　バリア '+fx.act.bar+'%' : '';
  return `<details class="syCard" ${active?'open':''}><summary><b>${l.name}</b>　${mark}</summary>
    <p>${l.text}</p><small>${rate}再発動 ${fx.cd}秒<br>${power}の ${normal}% → 強化 ${strong}%${extra}</small>
    ${sets.join('')}<div class="${bonus?'met':''}">${bonus?'✓':'○'} 強化　${[...l.kinds.map(k=>WORDS.kind[k]),nameOf(l.armor)].join(' / ')}</div>
    ${tips[l.id] ? `<small>ヒント　${tips[l.id]}</small>` : ''}</details>`;
}
export function linksHtml() {
  return '<div class="syIntro">スキル・カスタム・装飾品を各行から1つずつ装備。武器か防具が合うと強化。</div>'+
    combinations().sort((a,b)=>b.count-a.count || Number(b.bonus)-Number(a.bonus)).map(card).join('');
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
