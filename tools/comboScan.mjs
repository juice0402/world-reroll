// 決定的な組み合わせを作り、実際のビルド計算で検証。戦闘用の高負荷候補も残す。
import assert from 'node:assert/strict';
import {SAVE,calc,pointCap,pointsUsed,combinations} from '../game/build.js';
import {TREE,allowed,prune} from '../game/data/tree.js';
import {GEAR} from '../game/data/gear.js';
import {SKILLS,CUSTOMS,SPECIALS} from '../game/data/kit.js';
import {stars} from '../game/data/legendSets.js';
import {LINKS} from '../game/data/synergy.js';
import {techniques} from '../game/data/links/tune.js';
let seed=72023;
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const pick=a=>a[Math.floor(rnd()*a.length)];
const slot=k=>Object.keys(GEAR).filter(id=>GEAR[id].slot===k);
const weapons=slot('weapon'),armor=slot('armor'),accessories=slot('acc');
const skills=Object.keys(SKILLS),customs=Object.keys(CUSTOMS),specials=Object.keys(SPECIALS);
const recipes=[...LINKS,...techniques];
const axes=[];
for(const [i,p] of TREE.entries())for(const q of TREE.slice(i+1))
  for(const x of [4,12])for(const y of [4,12])axes.push([[p,x],[q,y]]);
function fill(a,pool,n){
  const ids=new Set(a.filter(Boolean));
  while(ids.size<n)ids.add(pick(pool));
  return [...ids].slice(0,n);
}
function full(pair){
  const t=SAVE.tree={};
  for(const [p,start] of pair){
    for(const j of [0,1,2,3,start,start+pick([1,2]),start+3,start+4,start+pick([5,6]),start+7])t[p.nodes[j].id]=1;
  }
  const list=TREE.flatMap(p=>p.nodes).filter(n=>!n.crown&&!t[n.id]);
  // 一点ずつ、前提の揃った点から選ぶ。奥義を取った枝以外にも伸ばす。
  let left=pointCap()-pointsUsed();
  while(left){
    const n=pick(list.filter(n=>n.pt<=left&&!t[n.id]&&allowed(n,t,[])));
    assert(n);t[n.id]=1;left-=n.pt;
  }
  assert.deepEqual(prune(t,pointCap()),t);
  return t;
}
const variants=axes.map(pair=>Array.from({length:5},()=>full(pair)));
const peaks={},top={},seen=new Set(),allKeys=new Set(),links=new Set();
let total=0;
function test(b){
  const {weapon,armor,acc,skills,custom,special,tree}=b;
  const s={gear:{weapon,armor,acc},skills,custom,special,tree};
  const B=calc(s),S=B.S;
  total++;
  const active=combinations(s).filter(o=>o.active);
  active.forEach(o=>links.add(o.link.id));
  for(const id of [weapon,armor,...acc,...skills,...custom,special,...Object.keys(tree)])if(id)allKeys.add(id);
  function finite(o){
    for(const x of Object.values(o)){
      if(typeof x==='number')assert(Number.isFinite(x),weapon);
      else if(x&&typeof x==='object')finite(x);
    }
  }
  finite(B);
  assert(B.spCd>0&&S.atk>0&&S.hp>0&&S.aspd>0);
  for(const {fx} of B.hooks){
    if(['move','tick','lowhp'].includes(fx.ev))assert(fx.every>0);
    if(fx.ev==='kill')assert(fx.cd>0);
  }
  const shots=['bolt','nestbox'].includes(B.W.kind)||B.W.shot||B.W.lob;
  const metrics={links:active.length,hooks:B.hooks.length,
    split:shots?(1+S.split)*(1+S.pierce)*S.aspd:0,
    rapid:S.aspd*B.W.rate,army:S.summon,range:S.area,
    chain:B.hooks.filter(h=>['kill','status','hit','crit'].includes(h.fx.ev)).length,
    spam:B.hooks.reduce((v,h)=>v+Number(['shot','wave','multi','strike','nova','chain','boom'].includes(h.fx.act.do)),0)};
  for(const [k,v] of Object.entries(metrics))if(v>(peaks[k]??-1)){
    peaks[k]=v;top[k]=b;
  }
  seen.add(GEAR[weapon].kind);
}
for(const [i,weapon] of weapons.entries())for(let j=0;j<axes.length;j++)for(let k=0;k<5;k++){
  const l=recipes[(i*axes.length*5+j*5+k)%recipes.length],star=stars[weapon];
  const one=l.group==='一枠',link=k!==0;
  const acc=fill([link&&pick(l.acc),star?.[5]],accessories,one?1:2);
  if(one)acc.push(null);
  const b={weapon,armor:link&&l.armor||pick(armor),acc,
    skills:fill([link&&!l.special&&pick(l.skills),star?.[3]],skills,3),
    custom:fill([link&&pick(l.customs),star?.[4]],customs,one?6:8),
    special:link&&l.special||pick(specials),tree:variants[j][k]};
  if(one)b.custom.push(null,null);
  assert(GEAR[b.armor]?.slot==='armor'&&b.skills.every(id=>SKILLS[id])&&b.custom.every(id=>!id||CUSTOMS[id]));
  test(b);
}
for(const id of [...weapons,...armor,...accessories,...skills,...customs,...specials,...TREE.flatMap(p=>p.nodes.map(m=>m.id))])assert(allKeys.has(id),id);
assert.equal(links.size,recipes.length);
console.error({total,weapons:weapons.length,pairs:axes.length,weaponKinds:seen.size,recipes:links.size,profiles:Object.keys(top)});
if(process.argv.includes('--json'))console.log(JSON.stringify({top,trees:variants.map(v=>v[0]),weapons}));
