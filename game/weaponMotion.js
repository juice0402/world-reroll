// 手元を攻撃判定の向きに合わせる。装備を持ち替えても前のフレームからの回転を足さない。
import { RHYTHM as H } from './data/tune.js';

const ease=t=>1-(1-Math.min(1,t))**3;
const mix=(a,b,t)=>a+(b-a)*t;
export function weaponMotion(pg,s,tw){
  const {body,fr,fl,wg,W}=pg;
  if(!W)return tw;
  const sw=s.sw||0, ch=s.ch||0, p=1-sw;
  const prep=sw?0:Math.max(0,(ch-H.draw)/(1-H.draw));
  const snap=ease(p/H.snap), easeOut=1-ease(Math.max(0,p-H.snap)/(1-H.snap));
  const hit=sw?snap*easeOut:0;
  const finish=sw>0 && pg.cmb===0;
  // 長物は歩行中も先端が地面を突き抜けない角度に保つ。
  if(!sw && !s.hold && (W.tip||W.cleave||W.quake||W.exec)){
    fr.rotation.x=Math.min(fr.rotation.x,-1.27);
    if(W.tip)fr.rotation.z*=.55;
  }
  if(!sw&&!ch)return tw;
  switch(W.model){
    case 'sword':
      // 右から、左から、三段目は大回転。
      if(sw && pg.cmb===2){ fr.rotation.y*=-1; tw*=-1; }
      if(finish){
        body.position.y+=.095*Math.sin(Math.PI*p);
        tw+=Math.PI*2*(p*p*(3-2*p));
      }
      break;
    case 'greatsword':
      // 肩で受け、重心を落として腰から払い切る。
      body.scale.y-=.09*prep;
      body.rotation.z+=.22*(prep-hit);
      fr.rotation.x=mix(fr.rotation.x,-2.55,prep);
      fr.rotation.y*=1-.72*prep;
      fr.rotation.z-=.24*prep;
      fl.rotation.x-=.86*prep;
      tw+=.34*prep-.72*hit;
      break;
    case 'hammer':
      // 跳ね返りを手元にだけ残す。
      body.scale.y-=.13*hit;
      body.scale.x+=.1*hit;
      fr.rotation.x-=.29*Math.sin(Math.PI*Math.max(0,p-.3)/.7)*sw;
      fl.rotation.z+=.64*hit;
      break;
    case 'spear': {
      // 正面に穂先を置き、引いて突く。横薙ぎの軌道を使わない。
      const k=sw?1-ease(Math.max(0,p-.54)/.46):prep;
      fr.rotation.set(mix(-1.27,-1.57-body.rotation.x,k),.12*k,-.24*(1-k));
      wg.position.y+=.13*prep-.11*hit;
      body.position.z+=.24*hit-.08*prep;
      fl.rotation.x+=.86*hit;
      tw=.2*prep-.13*hit;
      break;
    }
    case 'axe': {
      const wind=sw?(1-snap):prep;
      fr.rotation.x=mix(fr.rotation.x,-2.17,wind);
      fr.rotation.z-=.62*wind;
      body.rotation.z+=.32*wind-.36*hit;
      body.rotation.x+=.22*hit;
      tw+=.23*wind;
      break;
    }
    case 'ironball': {
      // 充填率が一周の位相。発射直後の0と次の1を同じ位置にする。
      const a=ch*Math.PI*2;
      fr.rotation.set(-1.31+.21*Math.sin(a),-.62,-.46);
      fl.rotation.z+=.62;
      body.rotation.z+=.13*Math.cos(a);
      tw=a;
      break;
    }
    case 'twinblade': {
      const side=s.side?1:-1, lead=s.side?fl:fr, rear=s.side?fr:fl;
      const slash=sw?(1-2*snap)*easeOut:prep;
      lead.rotation.y+=side*.88*slash;
      lead.rotation.z+=side*(.38*prep-.46*hit);
      rear.rotation.y+=side*.49*hit;
      body.rotation.z+=side*.23*hit;
      tw=side*.48*slash;
      break;
    }
    case 'flipper':
      if(finish){
        fr.rotation.x=fl.rotation.x=-1.36-.5*hit;
        fr.rotation.z=-.21; fl.rotation.z=.21;
        body.position.z+=.3*hit;body.scale.z+=.16*hit;tw=0;
      }
      break;
    case 'shield':
      body.position.z+=.15*hit;
      fl.rotation.z+=.49*hit;
      break;
    case 'staff':
      if(finish){body.rotation.x-=.27*hit;fl.rotation.z+=.72*hit;}
      break;
    case 'relic':
      fr.rotation.x=-.92-.92*ch-.45*sw;
      fl.rotation.x-=.9*(prep+hit);
      wg.rotation.set(-fr.rotation.x-.15*sw,-fr.rotation.y,-fr.rotation.z,'ZYX');
      body.position.y+=.1*(prep+hit);
      tw=0;
      break;
    case 'net':
      fr.rotation.y+=.87*(prep-hit);
      wg.rotation.y=-fr.rotation.y;
      fl.rotation.z+=.8*hit;
      tw+=.53*(prep-hit);
      break;
    case 'boomerang':
      fr.rotation.y+=.98*(prep-hit);
      wg.rotation.y=-fr.rotation.y;
      body.rotation.z-=.26*hit;
      tw+=.62*(prep-hit);
      break;
    case 'bow':
      if(!s.mv){body.scale.y-=.048*prep;tw+=.19*prep;body.position.z-=.09*hit;}
      break;
    case 'crossbow':
      tw=0;fl.rotation.x=-1.22;fl.rotation.y=-.37;
      body.position.z-=.19*hit;body.rotation.x-=.16*hit;
      break;
    case 'cannon':
      fr.rotation.x-=.5*prep;
      body.rotation.x-=.43*hit;body.position.y+=.15*hit;
      break;
  }
  return tw;
}
