// node tools/zfight.mjs から呼ぶ。大型の敵は図鑑でも戦闘でも、関節を動かした後の面を比較する。
import { FOES, foeFrames } from '../game/data/foes.js';
import { pose, pt } from '../game/foeRigPose.js';
import { shape } from '../game/data/foeRigShapes.js';

const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const radius = (f, axis) => Math.abs(dot(axis,f.u))*f.w + Math.abs(dot(axis,f.v))*f.h;
function overlaps(a,b) {
  // 同じ平面の長方形。辺に垂直な4方向のどれかで離れていれば、重ならない。
  const dp = a.center.map((x,i)=>x-b.center[i]);
  return [a.u,a.v,b.u,b.v].every(axis =>
    radius(a,axis)+radius(b,axis)-Math.abs(dot(axis,dp)) > 1e-5);
}

function joints(key,state,out) {
  const groups = new Map();
  pose(key,state,(name,m)=>{
    const axes = [m.slice(0,3),m.slice(3,6),m.slice(6,9)];
    const boxes = shape(name);
    for (let i=0;i<3;i++) for (const sign of [-1,1]) {
      const normal = axes[i].map(x=>sign*x);
      const direction = normal.map(x=>Math.round(x*1e6)).join();
      if (!groups.has(direction)) groups.set(direction,[]);
      const faces = groups.get(direction), u=(i+1)%3, v=(i+2)%3;
      for (const [j,b] of boxes.entries()) {
        const center = pt(m,b[0],b[1],b[2]);
        faces.push({ name,j,center,depth:dot(normal,center)+b[i+3]/2,color:b[6],
          u:axes[u],v:axes[v],w:b[u+3]/2,h:b[v+3]/2 });
      }
    }
  });
  for (const faces of groups.values()) {
    faces.sort((a,b)=>a.depth-b.depth);
    for (let i=0;i<faces.length;i++) {
      const a=faces[i];
      for (let j=i+1;j<faces.length && faces[j].depth-a.depth<1e-5;j++) {
        const b=faces[j];
        if (a.color!==b.color && overlaps(a,b)) {
          out.push(key+' '+state.mode+' '+state.k+'：'+a.name+' の箱 '+a.j+' と '+b.name+' の箱 '+b.j);
          return; // 同じ姿勢で大量に重なった場合も、最初の組だけ報告する
        }
      }
    }
  }
}

export function scanFoes(scan, full) {
  const times=full ? Array.from({length:61}, (_,i)=>i/60) : [0,.25,.5,.6,.8,1];
  const out=[];
  let frames=0, rigs=0, poses=0;
  for (const [key,d] of Object.entries(FOES)) {
    if (!d.boss) {
      for (const [i,boxes] of foeFrames(d).entries()) {
        out.push(...scan(key+' こま '+i,boxes));
        frames++;
      }
      continue;
    }
    rigs++;
    // 図鑑の固定姿勢（rigModel の wind）と戦闘中の代表時点。全時刻を網羅するものではない。
    joints(key,{mode:'wind',t:0,k:.8,step:0,mv:true},out);
    poses++;
    const modes=d.act==='charge' ? ['walk','wind','dash','rear','sniff'] : ['walk','wind','hit','rec'];
    for (const mode of modes) for (const k of times) {
      const s={mode,k,step:k,t:k*4,mv:mode==='walk'||mode==='dash'};
      joints(key,s,out);
      poses++;
      if (d.atk?.alt && (mode==='wind'||mode==='hit')) {
        joints(key,{...s,alt:true},out);
        poses++;
      }
    }
  }
  console.log('敵の面を点検',frames,'こま・大型',rigs,'種',poses,'姿勢');
  return out;
}
