import { stars } from './data/legendSets.js';
import { STAR_POWER, STAR_STEP } from './data/tune.js';
import { nameOf } from './data/words.js';
import { line } from './describe.js';

// 1区分につき1段。何も着けていない枠の石は数えない。
export function resonance(id,s){
  const [, , , skill,custom,acc]=stars[id];
  const owners=[id,s.gear.armor,...s.gear.acc];
  const match=[s.skills.includes(skill),s.custom.some((c,i)=>c===custom&&!!owners[i>>1]),s.gear.acc.includes(acc)];
  const count=match.filter(Boolean).length;
  return {ids:[skill,custom,acc],match,count,factor:STAR_STEP**count};
}
export function starEffects(id,s){
  const {count,factor}=resonance(id,s);
  const [base,extra]=STAR_POWER[id];
  const list=base.map(f=>{
    if(f.t!=='on'||!count)return f;
    const key=f.act.do==='summon'?'sec':'pow';
    return {...f,act:{...f.act,[key]:Math.round(f.act[key]*factor*10)/10}};
  });
  if(count===3)list.push(extra);
  return list;
}
export function starLines(id,s){
  if(!stars[id])return [];
  const {ids,match,count,factor}=resonance(id,s);
  const stat=id==='dawnStaff'||id==='denBell'?'召喚時間':'固有効果';
  return [`星の共鳴 ${count}/3 ・ ${stat} ×${factor.toFixed(2)}`,
    ...ids.map((k,i)=>(match[i]?'◆ ':'◇ ')+['スキル','カスタム','装飾品'][i]+'　'+nameOf(k)),
    (count===3?'発動中':'3つで追加')+'　'+line(STAR_POWER[id][1])];
}
