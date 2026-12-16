// 胴を基準に道具を置き、左右のひれを接点へ向ける。道具の大きさはひれの伸縮から独立。
import { T } from '../engine/core.js';
import { ROOK_HOLD as H } from './data/tune.js';

const down = new T.Vector3(0,-1,0), delta = new T.Vector3(), inverse = new T.Quaternion();
function smooth(x) {
  const u = Math.min(1,Math.max(0,x));
  return u*u*(3-2*u);
}
// 3つの箱を曲線に沿ってつなぎ、肩から直接胸を貫くのを防ぐ。
const bend=new T.Vector3(), start=new T.Vector3(), end=new T.Vector3();
function reach(arm,x,y,z) {
  delta.set(x,y,z).sub(arm.position);
  const length=delta.length(), side=Math.sign(arm.position.x);
  arm.quaternion.setFromUnitVectors(down,delta.normalize());
  inverse.copy(arm.quaternion).invert();
  const curve=smooth((H.side-Math.abs(x))/H.side)*smooth(z/H.front);
  bend.set(side*H.out*curve,0,H.round*curve).applyQuaternion(inverse);
  start.set(0,0,0);
  for (const m of arm.children) if (m.userData.skin) {
    const rest = m.userData.restGrip ||= [m.position.y,m.scale.y,m.position.z];
    const t=Math.min(1,(rest[1]/2-rest[0])/H.tip);
    end.copy(bend).multiplyScalar(4*t*(1-t));
    end.y-=t*length;
    m.position.lerpVectors(start,end,.5);
    delta.subVectors(end,start);
    m.scale.y=delta.length()+H.seam;
    m.quaternion.setFromUnitVectors(down,delta.normalize());
    start.copy(end);
  }
}
export function releaseGrip(pg) {
  if (!pg.rookGrip) return;
  for (const arm of [pg.fr,pg.fl]) for (const m of arm.children) {
    const rest = m.userData.restGrip;
    if (rest) { m.position.set(0,rest[0],rest[2]); m.scale.y=rest[1]; m.quaternion.identity(); }
  }
  pg.wg.scale.setScalar(1);
  if (pg.W?.model===pg.rookGrip) pg.wg.rotation.set(0,0,0);
  pg.rookGrip = null;
}
function place(pg,x,y,z,pitch=0,roll=0) {
  const {wg,fr}=pg;
  inverse.copy(fr.quaternion).invert();
  wg.position.set(x,y,z).sub(fr.position).applyQuaternion(inverse);
  wg.rotation.set(pitch,0,roll);
  wg.quaternion.premultiply(inverse);
}
export function carry(pg,model,ch,sw,w,dt) {
  const {body,fr,fl,wg}=pg, beak=pg.eyes.beak;
  pg.rookGrip=model;
  const p=1-sw, step=w*H.bob;
  // 次のためは攻撃中にも進む。振り終わりで現在のため姿勢に合流する。
  const release=smooth(sw/H.recover);
  const target=Math.max(release,smooth((ch-H.start)/(H.ready-H.start)));
  // 敵が射程に入った瞬間の初撃には、ためがない。手元だけは滑らかに運ぶ。
  const prev=pg.L.gripModel===model && dt ? pg.L.lift : target;
  const lift=Math.abs(target-prev)<=dt*H.liftSpeed ? target : prev+Math.sign(target-prev)*dt*H.liftSpeed;
  pg.L.lift=lift;
  pg.L.gripModel=model;
  if (model==='choir') {
    // 輪を中心に振り子のように揺らし、鈴の顔を前に。
    const ring=H.loop, swing=Math.sin(p*Math.PI*2)*sw;
    const x=-H.side, y=H.bellY+lift*H.raise+step, z=H.bellZ+lift*H.forward;
    const angle=H.ring*swing+step*H.sway;
    reach(fr,x,y,z);
    place(pg,x+ring*Math.sin(angle),y-ring*Math.cos(angle),z,0,angle);
    fl.rotation.z+=H.cheer*lift;
    body.position.y+=H.hop*lift;
    return;
  }
  if (model==='nestbox') {
    // 巣箱の設置間隔は通常攻撃と独立。設置成功時の振りだけでしゃがむ。
    const lower=smooth(p/H.lower)*release;
    const width=wg.children[0].children[0].scale.x*H.wall*H.boxScale;
    const y=H.boxY-H.drop*lower+step, z=H.boxZ;
    body.position.y-=H.squat*lower;
    body.rotation.x+=H.bend*lower;
    reach(fr,-width,y,z-H.back);
    reach(fl,width,y,z-H.back);
    place(pg,0,y,z,-body.rotation.x);
    // 放したあとは両ひれを戻しながら次の巣箱を取り出す。
    wg.scale.setScalar(H.boxScale*(1-smooth((p-H.putDown)/(H.lower-H.putDown))+smooth((p-H.hide)/H.show)));
    wg.visible=!pg.noWeapon && wg.scale.x>0;
    return;
  }
  const spit=model==='gemspit', puff=sw?0:lift*lift;
  const open=Math.sin(Math.PI*Math.min(1,p*H.open));
  beak.scale.set(1+H.wide*puff,1+H.high*puff,1+H.lip*open);
  beak.children[1].rotation.x=open*H.jaw;
  beak.children[1].position.y-=open*H.gap;
  body.scale.x+=H.chest*puff;
  body.scale.z+=H.breath*puff;
  body.rotation.x+=H.inhale*puff-H.recoil*open;
  if (spit) {
    const x=-H.side*(1-lift), y=H.gemY+(beak.position.y-H.core-H.gemY)*lift+step*(1-lift);
    const z=H.gemZ+(beak.position.z+H.stone-H.gemZ)*lift+H.arc*Math.sin(lift*Math.PI);
    reach(fr,x-H.edge*lift,y,z-H.edge*lift);
    place(pg,x,y,z);
    wg.scale.setScalar(sw && p>H.hide ? smooth(1-lift/H.refill) : 1-smooth((lift-H.swallow)/(1-H.swallow)));
    wg.visible=!pg.noWeapon && wg.scale.x>0;
    fl.rotation.z+=H.flare*open;
  } else {
    // 体の横から前を回って両ひれで支える。吹き口の奥行きは実物の最背面。
    const x=-H.side*(1-lift), y=H.voiceY+(beak.position.y-H.inletY-H.voiceY)*lift+step*(1-lift);
    const z=H.voiceZ+(beak.position.z+H.inletZ-H.voiceZ)*lift+H.arc*Math.sin(lift*Math.PI);
    const join=smooth((lift-H.join)/(1-H.join));
    reach(fr,x-H.grip*lift,y-H.handleY*lift,z);
    if (join>0) {
      delta.copy(down).multiplyScalar(H.tip).applyQuaternion(fl.quaternion).add(fl.position);
      delta.lerp(end.set(H.grip,y-H.handleY,z),join);
      reach(fl,delta.x,delta.y,delta.z);
    }
    place(pg,x,y,z,H.tilt*(1-lift));
  }
}
