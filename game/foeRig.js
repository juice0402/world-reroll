// 大型個体だけ1体1描画。戦場と見本が同じ姿勢・同じ部品を使う。
import { T, BOX } from '../engine/core.js';
import { RIG } from './data/tune.js';
import { shape } from './data/foeRigShapes.js';
import { pose } from './foeRigPose.js';

const white=new T.Color(0xffffff), cold=new T.Color(0xaff0ff), toxic=new T.Color(0x98d05c);
const tint=new T.Color(), colors=new Map(), matrix=new T.Matrix4();
const material=new T.MeshStandardMaterial({roughness:.83});
function create(key, demo=false) {
  const g=new T.Group(), scale=RIG.scale[key][demo?1:0];
  let n=0;
  pose(key,{mode:'walk',step:0,t:0},name=>{ n+=shape(name).length; });
  const mesh=new T.InstancedMesh(BOX,material,n);
  mesh.castShadow=true; mesh.receiveShadow=true; mesh.frustumCulled=false;
  mesh.scale.setScalar(scale); g.add(mesh);
  let i=0,lastTint='',flash,ice,poison,paint;
  function part(name,m) {
    for(const [x,y,z,w,h,d,col] of shape(name)) {
      matrix.set(m[0]*w,m[3]*h,m[6]*d,m[9]+m[0]*x+m[3]*y+m[6]*z,
        m[1]*w,m[4]*h,m[7]*d,m[10]+m[1]*x+m[4]*y+m[7]*z,
        m[2]*w,m[5]*h,m[8]*d,m[11]+m[2]*x+m[5]*y+m[8]*z,0,0,0,1);
      mesh.setMatrixAt(i,matrix);
      if(paint) {
        if(!colors.has(col)) colors.set(col,new T.Color(col));
        tint.copy(colors.get(col));
        if(ice||poison) tint.lerp(ice?cold:toxic,.45);
        mesh.setColorAt(i,tint.lerp(white,flash));
      }
      i++;
    }
  }
  function update(s,f=0,frz=false,psn=false) {
    i=0;flash=f;ice=frz;poison=psn;
    const token=f+'/'+frz+'/'+psn;
    paint=token!==lastTint; lastTint=token;
    pose(key,s,part);
    mesh.count=i; mesh.instanceMatrix.needsUpdate=true;
    if(paint) mesh.instanceColor.needsUpdate=true;
    const hop=s.mode==='hit'?Math.sin(Math.PI*s.k)*(s.hop||0):0;
    mesh.position.y=(demo ? Math.min(.34,hop*.32) : hop)+(s.fly||0);
  }
  return {g,mesh,update,dispose(){g.removeFromParent();mesh.dispose();}};
}

const active=new Map();
export function clearRigs() { for(const r of active.values())r.dispose(); active.clear(); }
export function beginRigs() { for(const r of active.values())r.used=false; }
export function endRigs() {
  for(const [e,r] of active) if(!r.used){r.dispose();active.delete(e);}
}
export function drawRig(scene,e,P) {
  let r=active.get(e);
  if(!r){r=create(e.k);scene.add(r.g);active.set(e,r);r.x=e.x;r.z=e.z;r.step=0;}
  r.used=true;
  const d=e.d, frozen=e.frz>0&&e.hp>0, death=e.hp<=0?Math.min(1,e.dead):0;
  const dist=Math.hypot(e.x-r.x,e.z-r.z);r.x=e.x;r.z=e.z;
  if(!frozen||!r.state){
    if(!e.fall&&e.drop<=0)r.step+=dist/(RIG.scale[e.k][0]*RIG.stride);
    const shoot=d.act==='shoot', near=shoot&&!P.down&&Math.hypot(P.pos.x-e.x,P.pos.z-e.z)<d.range+1.5;
    const aim=near&&e.cd<RIG.aim, fired=shoot&&e.t-e.shotAt<RIG.recoil;
    const mode=aim?'wind':fired?'hit':e.mode;
    r.state={mode,t:e.t,step:r.step,mv:dist>0&&e.drop<=0,alt:e.alt,st:e.st,q:e.q,
      k:aim?1-e.cd/RIG.aim:fired?(e.t-e.shotAt)/RIG.recoil:1-e.mt/(e.mw||1),
      hop:d.atk?.hop,fly:d.look?.fly||0};
  }
  r.update(r.state,death?death*.85:e.fl*.8,frozen,e.psn>0);
  r.g.position.set(e.x,e.y,e.z);
  const facing=d.act==='shoot'&&e.drop<=0&&!death?Math.atan2(P.pos.x-e.x,P.pos.z-e.z):e.ry;
  if(!frozen||r.yaw==null)r.yaw=facing;
  r.g.rotation.set(e.fall?-e.vy*.05:0,r.yaw,death*1.48,'YXZ');
  r.g.scale.setScalar(Math.max(.001,1-death*death));
  e.labelMesh=r.mesh; e.labelStart=0; e.labelCount=r.mesh.count;
}

// 見本でも攻撃の順と長さを本編の表から取る。足運びはその場で再生。
export function rigModel(key,d,fixed) {
  const r=create(key,true), A=d.atk;
  r.g.rotation.y=-.55;
  const cycle=[['walk',1.6],['idle',1]];
  if(d.act==='charge')cycle.push(['wind',d.windup],['dash',d.dashT],['rear',d.rearT],['sniff',d.sniffT]);
  else if(A)for(const a of [A,A.alt].filter(Boolean))cycle.push(['wind',a.wind,a!==A],['hit',a.hitT,a!==A],['rec',a.rec,a!==A]);
  else cycle.push(['wind',RIG.aim],['hit',RIG.recoil],['rec',.5]);
  const period=cycle.reduce((sum,x)=>sum+x[1],0);
  r.anim=t=>{
    let time=t%period;
    for(const [mode,len,alt] of cycle){
      if(time>=len){time-=len;continue;}
      const step=mode==='dash'?time*d.dash/(RIG.scale[key][0]*RIG.stride):time*d.spd/(RIG.scale[key][0]*RIG.stride);
      r.update({t,step,mode:fixed||mode,k:fixed ? .8 : time/len,mv:mode==='walk'||mode==='dash',
        q:mode==='idle'?1-time:0,alt,hop: A?.hop,fly:d.look?.fly||0});
      break;
    }
  };
  r.anim(0);return r;
}
