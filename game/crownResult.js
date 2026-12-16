import { T,bx,batch,mat as bxMaterial } from '../engine/core.js';
import { weaponParts } from './volume.js';
import { SAVE } from './build.js';
import { BOSS_MATS } from './data/bosses.js';
import { DIMS } from './data/dims.js';

const colors={...BOSS_MATS,starShard:0xffda66};
for(const d of Object.values(DIMS))for(const it of [d.drop,d.rare])colors[it.id]=it.c;
const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// 装備本体は普段と同じ模型。抱える品は今回持ち帰った素材の色を使う。
export function resultProps(pg){
  const box=new T.Group(),scuffs=new T.Group(),stand=new T.Group();
  pg.body.add(box,scuffs);pg.g.add(stand);
  const gold=0xffcf63,wood=0x814438;
  const parts=[[.55,.23,.32,0,0,0,wood],[.59,.05,.36,0,.1,0,gold],
    [.1,.11,.04,0,.04,.178,gold],[.04,.05,.02,0,.04,.205,0x643424]];
  for(const q of [-1,1])parts.push([.036,.24,.34,q*.2,0,0,gold]);
  batch(parts,box);
  const stones=[-1,0,1].map(i=>bx(box,.13,.14,.13,i*.15,i?.15:.2,0,gold));
  const glint=bx(box,.06,.06,.06,0,.35,0,0xffed96,{emissive:0xffd255});
  for(const q of [-1,1]){
    const mark=bx(scuffs,.085,.024,.025,q*.23,.674,.377,0x725850);
    mark.rotation.set(0,q*.45,q*.35);
    bx(scuffs,.046,.025,.027,q*.24,.63,.38,0x886640);
  }
  box.visible=scuffs.visible=stand.visible=false;
  let last,weapon,age=0;
  return (pose,gear,dt)=>{
    const won=pose==='cheer',lost=pose==='tired';
    box.visible=scuffs.visible=stand.visible=false;
    for(const c of pg.S.wing_L_grip.children)if(c.userData.dress)c.visible=true;
    if(!won&&!lost){last=null;age=0;return;}
    if(last!==SAVE.last){
      last=SAVE.last;age=0;
      const bag=last?.bag||{};
      const rewards=Object.keys(bag).filter(id=>bag[id]>0).sort((a,b)=>bag[b]-bag[a]);
      stones.forEach((m,i)=>{
        m.visible=!!rewards.length;
        m.material=bxMaterial(colors[rewards[i%rewards.length]]??gold);
      });
    }
    age+=dt;
    const t=reduce?.matches||SAVE.opt?.lite?0:age;
    if(weapon!==gear.weapon){
      weapon=gear.weapon;stand.clear();
      for(const b of weaponParts(pg.W.model,stand,false,weapon)||[])bx(stand,...b);
      // 縮小版の描画ライブラリに合わせて、模型が持つ境界を合算。
      stand.position.set(0,0,0);stand.scale.setScalar(1);pg.g.remove(stand);stand.updateMatrixWorld(true);pg.g.add(stand);
      let bounds;
      stand.traverse(o=>{
        if(!o.geometry)return;
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        const part=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        if(bounds)bounds.union(part);else bounds=part;
      });
      const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
      const scale=.92/Math.max(size.x,size.y,size.z,.01);
      for(const obj of stand.children)obj.position.sub(center);
      stand.scale.setScalar(scale);
      stand.position.set(-.92,.01+size.y*scale*.5,-.17);
    }
    stand.visible=!pg.W.sled;pg.wg.visible=false;
    for(const c of pg.S.wing_L_grip.children)if(c.userData.dress)c.visible=false;
    if(won){
      box.visible=true;box.position.set(0,.4+.023*Math.sin(4*t),.5);
      pg.fr.rotation.set(-1.12,-.36,-.1);pg.fl.rotation.set(-1.12,.36,.1);
      for(const [i,m] of stones.entries())m.rotation.set(.22,i+t*.7,.7);
      glint.position.x=.18*Math.cos(t*3);glint.scale.setScalar(.042+.024*Math.cos(t*6));
      if(Math.sin(t*3)>.12){
        pg.eyes.open.visible=pg.eyes.blink.visible=false;pg.eyes.shut.visible=true;
      }
    }else{
      scuffs.visible=true;
      pg.body.rotation.x+=.24+.06*Math.sin(t*2.2);
      pg.fr.rotation.z-=.18;pg.fl.rotation.z+=.18;
    }
  };
}
