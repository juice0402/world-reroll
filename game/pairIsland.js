// 同じ島とカメラを使う。相手の模型は初回の合流で作り、以後は使い回す。
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';
import { PENGUIN, ARMOR_LOOK, ACC_LOOK } from './data/models.js';
import { GEAR } from './data/gear.js';
import { link } from './net/link.js';

const valid=(table,id)=>typeof id==='string' && Object.hasOwn(table,id);
function outfit(pg,look) {
  const g=look?.gear;
  dress(pg,{
    weapon:valid(GEAR,g?.weapon) && GEAR[g.weapon].slot==='weapon' ? g.weapon : 'ironSword',
    armor:valid(ARMOR_LOOK,g?.armor) ? g.armor : 'none',
    acc:Array.isArray(g?.acc) ? g.acc.slice(0,2).filter(id=>valid(ACC_LOOK,id)) : []
  },valid(PENGUIN.bodies,look?.body) ? look.body : 'kuro');
}
const clamp=n=>Math.min(1,Math.max(0,n));
const ease=n=>1-(1-clamp(n))**3;
const arc=n=>4*clamp(n)*(1-clamp(n));
function badge(el,x,y,ppu) {
  const dx=Math.round(x*Math.max(ppu,85)), dy=Math.round(y*ppu);
  if(el.visitX!==dx) { el.visitX=dx; el.style.setProperty('--seat-x',dx+'px'); }
  if(el.visitY!==dy) { el.visitY=dy; el.style.setProperty('--seat-y',dy+'px'); }
}

export function makeVisit(island,me) {
  let other,room='',previous,age=0,reduced=false;
  return (dt,t,ppu)=>{
    const el=document.getElementById('st3d');
    const code=el?.dataset.room;
    if(!code) {
      if(room) { me.g.position.x=0; if(other) other.g.visible=false; room=''; }
      return;
    }
    const joined=el.children.length===2;
    if(code!==room || (joined && !other?.g.visible)) {
      age=0;
      reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    room=code;
    if(other) other.g.visible=joined;
    const base=1.97+island.position.y;
    if(!joined) {
      me.g.position.x=0;
      badge(el.children[0],0,base,ppu);
      return;
    }
    if(!other) {
      other=buildPenguin(true); other.g.name='pairVisitor'; island.add(other.g);
      other.g.scale.setScalar(1.14);
    }
    const look=link.mate()?.look;
    if(previous!==look || !other.W) { outfit(other,look); previous=look; }
    // 先に場所をあけ、相手が右から跳び乗る。着地に合わせてお互いにあいさつ。
    age=reduced?2:Math.min(2,age+Math.min(dt,.08));
    const hop=clamp((age-.12)/.58), settle=clamp((age-.7)/.22);
    const hello=arc((age-.87)/.68), turn=1-ease((age-.94)/.62);
    me.g.scale.setScalar(1.14);
    me.g.position.set(-.69*ease(age/.44),.16*arc(age/.44)+.1*arc((age-.77)/.34),0);
    me.g.rotation.y=.17+.78*turn+.09*Math.sin(t*.8);
    me.fl.rotation.z+=hello*(1.1+.33*Math.sin(age*21));
    other.g.position.set(.69+3.4*(1-hop)**2,.94*arc(hop)+.14*arc(settle),0);
    other.g.rotation.y=-.18-.86*turn+.09*Math.sin(t*.75);
    posePenguin(other,{t:t+1.8,dt,hold:true});
    other.body.rotation.z+=.14*arc(hop)-.09*arc(settle);
    other.fl.rotation.z+=arc(hop)+hello*(1.1+.33*Math.cos(age*21));
    badge(el.children[0],me.g.position.x,base+me.g.position.y,ppu);
    const tag=el.children[1];
    if (age<1 || tag.style.opacity!=='1') tag.style.opacity=String(clamp((age-.69)/.21));
    badge(tag,.69,base+other.g.position.y,ppu);
  };
}
