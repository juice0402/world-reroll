// 箱を生成するときに中身も決め、出現便で共有。撃破まで再抽選しない。
import { BOXES,GIFTS,CHEST as C } from './data/battle/chests.js';
import { free } from './field.js';
import { announce } from './festivalHud.js';
import { ctx } from './state.js';

export function fillChest(e,rnd,child=false,rainbow=false,keep=null){
  const roll=rnd()*100;
  const tier=keep?3:Math.max(rainbow?3:0,BOXES.findIndex(b=>roll<b[1]));
  const mimic=keep?keep.mimic:rnd()<C.chance;
  const pool=Object.keys(GIFTS).filter(id=>!child || id!=='fate');
  const gifts=[];
  for(let i=0;i<BOXES[tier][3]+Number(mimic);i++){
    const weight=id=>GIFTS[id][tier+1];
    let pick=rnd()*pool.reduce((sum,id)=>sum+weight(id),0);
    const j=pool.findIndex(id=>(pick-=weight(id))<0);
    gifts.push(...pool.splice(j,1));
  }
  e.box={tier,mimic,child,gifts};
  e.pal=BOXES[tier][2];
}
export function upgradeChest(e){
  if(e.box.tier<3){
    const b=e.box;
    // 昇格しても逃走の有無と子箱の制限は変えない。
    fillChest(e,ctx.rnd,b.child,true,b);
    e.boxChanged=true;
  }
}
export function surprise(e){
  if(ctx.puppet || !e.box.mimic || e.run || ctx.R?.phase!=='hunt')return false;
  e.hp=e.max; e.run=C.chase; e.boxChanged=true;
  e.psn=e.brn=e.frz=e.kx=e.kz=0;
  if(ctx.fest)announce(ctx.fest,'core','逃げる宝箱！ 追いつけ！');
  return true;
}
export function runChest(e,dt,p){
  e.vx=e.vz=e.kx=e.kz=0;
  if(!e.run || e.frz>0)return;
  e.run=Math.max(0,e.run-dt);
  if(!e.run){e.hp=0;e.dead=0;return;}
  const a=Math.atan2(e.z-p.pos.z,e.x-p.pos.x);
  for(let i=0;i<6;i++){
    const dir=a+C.turn*(i%2?1:-1)*Math.ceil(i/2);
    const x=Math.cos(dir),z=Math.sin(dir);
    if(!free(e.x+C.step*x,e.z+C.step*z,.3))continue;
    e.vx=x*C.speed;e.vz=z*C.speed;break;
  }
}
export const escaping=e=>e.run>C.chase-C.grace;
