// 分身は装備した本人の模型を再利用し、味方の当たり判定は増やさない。
import { ctx } from './state.js';
import { FEST as F } from './data/tune.js';
import { nearest } from './enemies.js';
import { dmgFoe } from './proc.js';
import { boltFx } from './spfx.js';
import { ring } from './fx3d.js';
import { bit } from './bits.js';
import { buildPenguin,dress } from './penguin.js';
import { posePenguin } from './poses.js';
import { audio } from './sound.js';

const pair=[];
export function hideAllies() {
  for (const pg of pair) pg.g.visible=false;
}
function strike(e,mult) {
  dmgFoe(e,ctx.B.S.atk*mult,{src:ctx.B.weapon,origin:'atk',depth:1,noHit:true});
}
export function allies(s,dt) {
  if (!pair.length) for (const side of [-1,1]) {
    const pg=buildPenguin(false);
    pg.sideSign=side;pg.g.scale.setScalar(.75);ctx.scene.add(pg.g);pair.push(pg);
  }
  s.twin-=dt;
  const p=ctx.P.pos;
  for (const pg of pair) {
    if (!pg.g.visible || pg.build!==ctx.B) { dress(pg,ctx.B.gear);pg.build=ctx.B; }
    pg.g.visible=true;
    const x=p.x+pg.sideSign*1.3,z=p.z+.9;
    pg.g.position.set(x,.28+Math.sin(ctx.t*3)*.12,z);
    const e=nearest(x,z,F.range);
    pg.g.rotation.y=e?Math.atan2(e.x-x,e.z-z):ctx.P.face;
    if (e && s.twin<=0) {
      boltFx(x,z,e.x,e.z);strike(e,F.twinDmg);pg.swing=1;
      ring(x,z,.15,.8,.38,0x7bffe9,.8);
    }
    pg.swing=Math.max(0,(pg.swing||0)-dt*4);
    posePenguin(pg,{t:ctx.t,dt,sw:pg.swing,mv:ctx.P.moving,spd:1});
  }
  if (s.twin<=0) s.twin=F.twinGap;
}
export function thunder() {
  const p=ctx.P.pos,e=nearest(p.x,p.z,F.range);
  if (!e) return;
  if (!ctx.lite) for(let i=0;i<28;i++) {
    const y=i*.23;
    bit(e.x+Math.sin(i*.86)*.2,y,e.z,0,-3,0,i%2?0xc494ff:0xfff6bc,.16,.22,0);
  }
  ring(e.x,e.z,.15,1.8,.36,0xc49bff,.85);
  audio.tone('sky-fall',{f:270,f2:48,d:.36,type:'triangle'},.17);
  strike(e,F.thunderDmg);
}
