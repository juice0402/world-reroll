// ローカルの検査ページ限定。最初は高耐久、次に低HPを混ぜて撃破の連鎖を発生させる。
import {BL} from '../game/combat.js';
import {later,endInput} from '../game/proc.js';
import {fx as rings} from '../game/fx3d.js';
import {fx as trails} from '../game/fx16.js';
import {signs,finales} from '../game/skillStage.js';
import {rookCounts} from '../game/rook.js';
import {summonCount} from '../game/summon.js';
import {bitCount} from '../game/bits.js';
import {TUNE} from '../game/data/tune.js';
import {clearFoes,spawnFoe} from '../game/enemies.js';
import {hurt} from '../game/player.js';
import {pointsUsed} from '../game/build.js';
import {BUILDS} from '../game/data/builds.js';
import {makeRnd} from '../engine/core.js';
const sum=o=>Object.values(o).reduce((s,n)=>s+n,0);
const queues=()=>[BL.length,later.length,rings.length,trails.length,signs.length+finales.length,...rookCounts(),summonCount(),bitCount()];
export function runCase({b,seconds}){
  const c=window.__ctx;
  Math.random=makeRnd(617);c.noFest=true;
  BUILDS.combo={...b,tree:Object.keys(b.tree)};__applyBuild('combo');
  if(pointsUsed()!==50)throw Error('pt');
  __newRun(50);clearFoes();
  TUNE.spawnPerSec=0;TUNE.enemyDmg=0;
  const p=c.P,cx=p.pos.x,cz=p.pos.z,dt=1/30;
  const peaks=queues(),frames=[],slots=[];
  const max=TUNE.enemyMax;
  let fires=0,peakFires=0,peakHits=0;
  const check=()=>{
    if(![p.hp,p.bar,p.spT,p.atkT,p.pos.x,p.pos.z,c.REP.best??0,...Object.values(c.REP.dmg)].every(Number.isFinite))throw Error('nonfinite '+b.weapon);
    for(const group of [BL,later,c.foesList])for(const o of group)
      for(const key of ['x','z','life','t','hp','dmg'])if(typeof o[key]==='number'&&!Number.isFinite(o[key]))throw Error('nonfinite '+key);
    if(c.REP.deep>TUNE.chainMax)throw Error('chain depth');
    if(c.mode!=='battle'||c.R.phase!=='hunt')throw Error(c.mode+' '+c.R.phase);
  };
  for(let i=0;i<seconds*30;i++){
    c.R.gauge=0;
    for(let j=0;j<max;j++){
      const r=.9+2.7*(j%13)/13,x=cx+Math.sin(j*2.4)*r,z=cz+Math.cos(j*2.4)*r;
      let e=slots[j];
      if(!e||e.hp<=0||e.fall){
        e=slots[j]=spawnFoe('slime','grass',x,z);
        if(!e)throw Error('spawn failed');
        e.drop=e.y=0;e.hp=e.max=1e7;
      }
      e.x=x;e.z=z;e.kx=e.kz=0;
      if(i%120===90 && j%3)e.hp=1;
    }
    const a=i*dt*4,dx=cx+.7*Math.cos(a)-p.pos.x,dz=cz+.7*Math.sin(a)-p.pos.z;
    const length=Math.hypot(dx,dz)||1;c.hold.stick.sim(dx/length*.7,dz/length*.7);
    p.hp=p.max*.32;p.iT=1;
    window.contacts=0;
    const t=performance.now();
    if(i%30===15){p.iT=0;hurt(20);p.iT=1;}
    if(p.spT<=0)__special();
    __step(1,dt);frames.push(performance.now()-t);
    peakHits=Math.max(peakHits,window.contacts);
    const total=sum(c.REP.fires);peakFires=Math.max(peakFires,total-fires);fires=total;
    queues().forEach((v,k)=>peaks[k]=Math.max(peaks[k],v));
    check();
  }
  const stats={fires,peakFires,peakHits,deep:c.REP.deep,capped:c.REP.capped,kills:c.REP.kills,peaks};
  if(!peakHits||!stats.kills)throw Error('empty combat');
  if(peakFires>TUNE.procBudget)throw Error('budget');
  // 補充・新しい発動を止め、既に飛んだ弾・予約攻撃・召喚・演出の寿命を調べる。
  clearFoes();c.hold.clear();p.atkT=1e5;
  endInput();
  for(let i=0;i<600;i++){c.R.gauge=0;__step(1,.05);}
  stats.rest=queues();
  // 環境の粒は戦闘が止まっても残る。
  if(stats.rest.slice(0,-1).some(Boolean)||peaks.at(-1)>900)throw Error(JSON.stringify(stats));
  stats.worstTick=frames.indexOf(Math.max(...frames));
  stats.over50=frames.filter(t=>t>50).length;
  frames.sort((a,b)=>a-b);
  stats.p95=+frames[Math.floor(frames.length*.95)].toFixed(2);
  stats.worst=+frames.at(-1).toFixed(2);
  return stats;
}
