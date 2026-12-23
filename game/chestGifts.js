import { GROW } from './data/tree/tune.js';
// 開封の確定は既存の撃破台帳に任せる。世界に出す物と範囲攻撃は進行役だけ。
import { BOXES,CHEST as C,GIFTS } from './data/battle/chests.js';
import { DIMS,SPECIAL_MATS } from './data/dims.js';
import { ctx } from './state.js';
import { spawnItem } from './drops.js';
import { foes,spawnFoe,foesNear } from './enemies.js';
import { treasurePicker } from './outerTreasure.js';
import { announce } from './festivalHud.js';
import { spawnSummon } from './summon.js';
import { dmgFoe,freeze } from './proc.js';
import { frostFx,starFx,marchFx } from './spfx.js';

function fortune(s,e){
  const pick=treasurePicker(foes,null,ctx.P.down&&ctx.marks?ctx.marks[1].pos:ctx.P.pos);
  for(let i=0;i<C.children;i++){
    const p=pick('chest',s.rnd());
    if(p)spawnFoe('chest',p.dim,p.x,p.z,null,i*.12,'child');
    else spawnItem(e.x,e.z,DIMS[e.dim].rare);
  }
}
export function openChest(s,e){
  const b=e.box;
  if(!b || e.opened)return;
  e.opened=true;
  const build=ctx.B;
  if(build?.flags?.gold)build.goldBonus=Math.min(GROW.boxes*GROW.gold,(build.goldBonus||0)+GROW.gold);
  // 崩壊途中やボス戦では強化の時計がない。時間制の枠はその世界の希少素材へ。
  if(!s){
    for(const id of b.gifts){
      if(id==='king')spawnItem(e.x,e.z,SPECIAL_MATS.starShard,true,C.king);
      else spawnItem(e.x,e.z,DIMS[e.dim].rare,true,id==='gems'?C.gems:1);
    }
    return;
  }
  const a=s.active,p=ctx.P;
  const boost=(id,t=C.duration)=>a[id]=Math.max(a[id]||0,t);
  for(const id of b.gifts){
    announce(s,'core',BOXES[b.tier][0]+'箱・'+GIFTS[id][0]);
    switch(id){
      case 'rage': boost('rage');break;
      case 'bolt': boost('thunder');break;
      case 'slow': boost('sandClock',C.slowTime);break;
      case 'triple': for(const k of C.triple)boost(k);break;
      case 'reset': p.spT=p.spCut=0;break;
      case 'flock':
        if(!p.down){
          for(let i=0;i<C.birds;i++)spawnSummon(C.duration,'atk',C.birds);
          if(!ctx.lite)marchFx(p.pos.x,p.pos.z);
        }
        break;
      case 'ice':
        frostFx(e.x,e.z,C.radius);
        if(!ctx.puppet)(s.iceQueue??=[]).push([e.x,e.z]);
        break;
      case 'stars': s.stars=C.starCount;s.starT=0;break;
      case 'king': spawnItem(e.x,e.z,SPECIAL_MATS.starShard,true,C.king);break;
      case 'gems': spawnItem(e.x,e.z,DIMS[e.dim].rare,true,C.gems);break;
      case 'fate': if(!ctx.puppet && !b.child)fortune(s,e);break;
    }
  }
}
// 撃破処理の途中で別の撃破を起こさない。星は重なっても一度に1発。
export function tickGifts(s,dt){
  if(s.iceQueue?.length){
    const list=s.iceQueue;s.iceQueue=null;
    if(!ctx.puppet)for(const [x,z] of list)foesNear(x,z,C.radius,e=>{
      if(!e.d.loot&&!e.fall)freeze(e,C.freeze,1,'atk');
    });
  }
  if(!s.stars || (s.starT-=dt)>0)return;
  s.starT=C.gap;s.stars--;
  const p=ctx.P.down&&ctx.marks?ctx.marks[1].pos:ctx.P.pos;
  let target,dist=Infinity;
  foesNear(p.x,p.z,C.radius,(e,d)=>{
    if(!e.d.loot&&!e.fall&&d<dist){target=e;dist=d;}
  });
  const x=target?.x??p.x+Math.cos(s.stars)*C.area,z=target?.z??p.z+Math.sin(s.stars)*C.area;
  if(!ctx.lite)starFx(x,z,s.stars);
  if(!ctx.puppet)foesNear(x,z,C.area,e=>{
    if(!e.d.loot&&!e.fall)dmgFoe(e,ctx.B.S.atk*C.damage,{src:ctx.B.weapon,origin:'atk',depth:1,noHit:true});
  });
}
