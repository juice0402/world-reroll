import {REWARD as fx} from './data/tune.js';
// 拠点の島に一度だけ組み立てる。入庫は冒険終了／救済確定側だけが担当。
import {T,batch} from '../engine/core.js';

export function rewardChest(island) {
  const chest=new T.Group(),lid=new T.Group(),shine=new T.Group();
  island.add(chest);chest.add(lid,shine);lid.position.set(0,.78,-.47);
  const brass=0xdb8b34,gold=0xffd577,oak=0x8a3030,red=0xc84b37,ink=0x472331;
  const trunk=[[1.64,.69,.97,0,.39,0,oak],[1.75,.13,1.05,0,.1,0,brass],
    [1.76,.11,1.06,0,.72,0,gold],[1.54,.04,.84,0,.78,0,ink],
    [.44,.4,.13,0,.57,.56,brass],[.32,.32,.08,0,.57,.64,gold],
    [.22,.22,.05,0,.57,.7,ink],[.15,.15,.06,0,.57,.73,0x39e8ff]];
  const cover=[[1.75,.12,1.06,0,.06,.47,gold],[1.64,.24,.98,0,.22,.47,red],
    [1.64,.13,.71,0,.4,.47,oak],[1.45,.05,.75,0,-.016,.47,oak]];
  for(const s of [-1,1]){
    trunk.push([.14,.58,1.07,s*.64,.41,0,brass],[.08,.08,.05,s*.64,.42,.55,gold]);
    cover.push([.14,.26,1.01,s*.64,.23,.47,brass],[.14,.16,.76,s*.64,.4,.47,gold]);
  }
  for(const y of [.26,.48])trunk.push([1.65,.17,.99,0,y,0,red]);
  const gems=[0xffdd5a,0x4edcfe,0xffeb93,0xea6094,0x71ffae];
  for(let i=0;i<15;i++){
    const x=(i%5-2)*.275,z=Math.floor(i/5)*.26-.24,h=.13+(i*7%6)*.046,c=gems[(i*7+Math.floor(i/5))%5];
    trunk.push([.235,h,.22,x,.79+h/2,z,c],[.145,.045,.135,x,.8+h,z,c],[.068,.018,.055,x-.024,.83+h,z+.03,0xfff4ce]);
  }
  const stars=[];
  for(let i=0;i<9;i++){
    const x=Math.sin(i*7)*1.12,y=.85+(i*5%9)*.135,z=.32*Math.cos(i*3),c=i%2?gold:0xfff6cc;
    stars.push([.04,.18,.04,x,y,z,c],[.13,.045,.04,x,y,z,c]);
  }
  batch(trunk,chest);batch(cover,lid);batch(stars,shine).castShadow=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  chest.rotation.y=-.29;
  const app=document.getElementById('app');
  let age=0;
  return (visible,dt)=>{
    chest.visible=visible;
    if(!visible){age=0;return;}
    age=reduced.matches||app.classList.contains('uiQuiet')?fx.end:Math.min(fx.end,age+dt);
    const p=Math.min(1,Math.max(0,(age-fx.delay)/fx.open)),q=1-p;
    lid.rotation.x=-1.84*(1+1.7*q*q-2.7*q*q*q);
    chest.position.y=.13*Math.sin(p*Math.PI);
    shine.visible=age>fx.shine && age<fx.end;
    shine.position.y=age-.5;
    shine.scale.setScalar(Math.min(1,Math.max(0,(fx.end-age)*4)));
  };
}
