import assert from 'node:assert/strict';
import { SAVE, calc, combinations } from '../game/build.js';
import { GEAR } from '../game/data/gear.js';
import { techniques } from "../game/data/links/tune.js";
import { SPECIALS,SKILLS,CUSTOMS } from '../game/data/kit.js';
import { LINKS } from '../game/data/synergy.js';
import { SYNERGY } from '../game/data/tune.js';
import { linksHtml, sourceName } from '../game/synergy.js';

const kinds=new Set(),skills=new Set();
let n=0;
for(const l of [...LINKS,...techniques]){
  const src='link_'+l.id, {normal,strong}=l.power || SYNERGY[l.id];
  assert.equal(sourceName(src),l.name);
  assert.equal(GEAR[l.armor].slot,'armor');
  if(l.special)assert(SPECIALS[l.special]);
  for(const id of l.skills||[]){assert(SKILLS[id]&&!skills.has(id),id);skills.add(id)}
  for(const id of l.customs)assert(CUSTOMS[id],id);
  for(const id of l.acc)assert.equal(GEAR[id].slot,'acc');
  const weapon=kind=>Object.keys(GEAR).find(id=>GEAR[id].kind===kind);
  for(const kind of l.kinds){assert(weapon(kind));kinds.add(kind)}
  const other=Object.keys(GEAR).find(id=>GEAR[id].kind&&!l.kinds.includes(GEAR[id].kind));
  const power=s=>calc(s).hooks.filter(h=>h.src===src).map(h=>h.fx.act.pow);
  for(const skill of l.skills||[null])for(const custom of l.customs)for(const acc of l.acc){
    const s={...SAVE,special:l.special||SAVE.special,gear:{weapon:other,armor:null,acc:[null,acc]},skills:[skill],custom:[custom]};
    const before=JSON.stringify(s);
    assert.deepEqual(power(s),[normal]);
    assert.equal(JSON.stringify(s),before);
    for(const kind of l.kinds)assert.deepEqual(power({...s,gear:{...s.gear,weapon:weapon(kind)}}),[strong]);
    assert.deepEqual(power({...s,gear:{...s.gear,armor:l.armor}}),[strong]);
    assert.deepEqual(power({...s,gear:{...s.gear,weapon:weapon(l.kinds[0]),armor:l.armor}}),[strong]);
    if(l.special) assert.deepEqual(power({...s,special:'other'}),[]);
    else assert.deepEqual(power({...s,skills:[]}),[]);
    if(l.group==='一枠'){
      const acc2=acc==='luckyCharm'?'bellCharm':'luckyCharm';
      assert.deepEqual(power({...s,gear:{...s.gear,acc:[acc2,acc]}}),[]);
    }
    assert.deepEqual(power({...s,custom:[]}),[]);
    assert.deepEqual(power({...s,gear:{...s.gear,acc:[null,null]}}),[]);
    assert.deepEqual(power({...s,custom:[null,null,null,null,custom]}),[]);
    assert.deepEqual(power({...s,custom:[null,null,null,null,null,null,custom]}),[normal]);
    n++;
  }
}
assert.equal(kinds.size,new Set(Object.values(GEAR).map(g=>g.kind).filter(Boolean)).size);
assert.equal(new Set(LINKS.map(l=>l.id)).size,Object.keys(SYNERGY).length);
assert(!linksHtml().includes('undefined'));
assert(!combinations().some(c=>c.active));
assert.equal(new Set([...LINKS,...techniques].map(l=>l.id)).size,LINKS.length+techniques.length);
for(const sp in SPECIALS)assert.equal(techniques.filter(l=>l.special===sp).length,2,sp);
assert(!linksHtml(()=>true).includes('undefined'));
console.log(LINKS.length+techniques.length,'連携',n,'通り',kinds.size,'武器種 OK');
const {linkChange,linkSummary}=await import('../game/synergy.js');
assert.match(linkChange(()=>SAVE.custom[0]='sharp'),/雷の切っ先＋/);
assert.equal(linkChange(()=>SAVE.custom[0]='keen'),'');
assert.match(linkSummary(),/雷の切っ先＋/);
assert.equal(linkChange(()=>SAVE.custom[0]=null),'');
const first=new Set(['ironSword','cloth','shock','sharp','luckyCharm']);
const early=linksHtml(id=>first.has(id));
assert.equal(early.match(/<details/g).length,1);
assert.match(early,/雷の切っ先/);
assert.doesNotMatch(early,/雷鼓の環|双剣|会心波|急所ねらい/);
