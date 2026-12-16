// node tools/foerig.mjs。平地での足首・足滑り・角・翼の付け根・全パーツの最低点
import assert from 'node:assert/strict';
import { RIG } from '../game/data/tune.js';
import { FOES } from '../game/data/foes.js';
import { pose,pt } from '../game/foeRigPose.js';
import { shape } from '../game/data/foeRigShapes.js';
const error=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
let worst=0, slip=0;
assert.deepEqual(Object.keys(FOES).filter(k=>FOES[k].boss).sort(),Object.keys(RIG.scale).sort());
for(const key in RIG.scale) {
  const d=FOES[key], modes=d.slamEnd?['walk','wind','dash','rear','sniff']:['walk','wind','hit','rec'];
  let lowest=Infinity, part, count;
  for(const mode of modes) for(let i=0;i<=600;i++){
    const u=i/600, step=u*3, moving=mode==='walk'||mode==='dash';
    let head,lower,n=0,foot=0;
    const wing=[null,null,null];
    pose(key,{mode,k:u,t:4*u,step,mv:moving,alt:!!d.atk?.alt},(name,m)=>{
      assert(m.every(Number.isFinite),key+' '+name);
      if(name==='head')head=m;
      if(name.startsWith('horn'))assert.equal(m,head);
      if(/^(leg|hareLeg|foxLeg)$/.test(name))lower=pt(m,0,-RIG.jointLength,0);
      if(/^(foot|hareFoot|foxFoot)$/.test(name)){
        worst=Math.max(worst,error(lower,pt(m,0,1.5,0)));
        const phase=step+([0,3].includes(foot) ? .0:.5);
        if(moving && phase%1<.5){
          const p=pt(m,0,-.5,0);
          const z0=foot%2?7:-9;
          slip=Math.max(slip,Math.abs(p[1]),Math.abs(p[2]+RIG.stride*step-z0-RIG.stride*(.25+step-phase%1)));
        }
        foot++;
      }
      if(/^(silk|plume)/.test(name)){
        const j=Number(name.at(-1));wing[j]=m;
        if(j)assert(error(pt(wing[j-1],Math.sign(m[9])*8,0,0),m.slice(9))<1e-7);
      }
      const boxes=shape(name); n+=boxes.length;
      for(const [x,y,z,w,h,l] of boxes){
        const floor=m[10]+x*m[1]+y*m[4]+z*m[7]-(Math.abs(m[1]*w)+Math.abs(m[4]*h)+Math.abs(m[7]*l))/2;
        if(floor<lowest){lowest=floor;part=name;}
      }
    });
    count??=n;assert.equal(n,count);
  }
  lowest+=(d.look?.fly||0)/RIG.scale[key][0];
  console.log(key,count,lowest.toFixed(3),part);
  assert(lowest>=-1e-6,key+' '+part);
}
console.log({worst,slip});
assert(worst<1e-7 && slip<1e-7);
