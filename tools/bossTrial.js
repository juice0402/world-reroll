// Playwright の隔離ページ専用。界主登場時の満タンから、ゲーム本体の tick を進める。
async () => {
  const c=__ctx, S=__SAVE, fresh=structuredClone(S);
  window.requestAnimationFrame=()=>0;
  const {BUILDS}=await import('./game/data/builds.js');
  const {pointsUsed,kitOf}=await import('./game/build.js');
  const {NODES}=await import('./game/data/tree.js');
  const {makeRnd}=await import('./engine/core.js');
  const {clearFoes}=await import('./game/enemies.js');
  const {free,initField}=await import('./game/field.js');
  const {spawnBoss}=await import('./game/adventure.js');
  const {initRoll}=await import('./game/roll.js');
  const {BOSSES}=await import('./game/data/bosses.js');
  function steer(e,style) {
    const p=c.P,{x,z}=p.pos, d=Math.hypot(x-e.x,z-e.z);
    if(d<5&&!p.spT&&!p.spW)__special();
    const a=Math.atan2(z-e.z,x-e.x)+Math.min(.85,2/(d||1));
    const r=style==='kite'?4.4:1.45;
    const tx=e.x+r*Math.cos(a),tz=e.z+r*Math.sin(a);
    const h=style==='read'&&e.tell;
    let best=-Infinity,dir=0;
    for(let i=0;i<16;i++){
      const b=i*Math.PI/8, dx=Math.cos(b),dz=Math.sin(b),u=x+dx*1.4,v=z+dz*1.4;
      let score=-Math.hypot(u-tx,v-tz);
      if(!free(x+dx*.6,z+dz*.6,.28))score-=10;
      if(!free(u,v,.28))score-=2;
      if(h)score-=4*Math.max(0,h.radius+.4-Math.hypot(u-h.x,v-h.z));
      for(const f of c.foesList)if(f.hp>0&&!f.fall&&f.drop<=0)
        score-=Math.max(0,1.1-Math.hypot(u-f.x,v-f.z))*.65;
      if(score>best){best=score;dir=b}
    }
    c.hold.stick.sim(Math.cos(dir+c.cam.yaw),Math.sin(dir+c.cam.yaw));
  }
  window.trial=({label,build,id,seed,roll,style,dt,limit})=>{
    Object.assign(S,structuredClone(fresh),{unlock:roll});
    BUILDS.trial=build;__applyBuild('trial');
    if(pointsUsed()>__tune.spMax||build.tree.some(k=>!NODES[k]||(+k[1]>1&&!S.tree[k[0]+(+k[1]-1)]))||
      [build.weapon,build.armor,...build.acc,...build.custom,...build.skills,build.special].some(k=>k&&!kitOf(k)))throw Error(label);
    Math.random=makeRnd(seed+103);c.rnd=makeRnd(seed);
    __newRun(roll);c.paused=true;c.hold.stick.sim(null);c.tgt='boss';
    clearFoes();initField('grass',BOSSES[id].dim,seed);initRoll(0,seed,roll);
    const p=c.P;
    if(!free(-1.5,6,.34))throw Error('blocked start '+seed);
    p.pos.set(-1.5,0,6);Math.random=makeRnd(1009+seed);c.rnd=makeRnd(seed);
    Object.assign(c.R,{phase:'boss',pick:id,side:1,next:0,gauge:1});
    const e=spawnBoss(id,1),every=Math.round(.2/dt);
    let i=0;
    for(;i*dt<limit&&!p.down&&!c.R.bossDown;i++){
      if(i%every===0)steer(e,style);
      __step(1,dt);
      if(!Number.isFinite(e.hp+p.hp)||e.fall||c.mode!=='battle')throw Error('invalid '+label);
    }
    const result=p.down?'loss':c.R.bossDown?'win':'timeout';
    if(result==='win'){
      __step(1,dt);
      if(c.R.bossKills!==1||!c.R.post||c.R.phase!=='warn')throw Error('progress');
    }
    return {label,id,roll,seed,style,dt,result,seconds:+(i*dt).toFixed(2),left:Math.max(0,Math.round(100*e.hp/e.max)),hp:Math.round(p.hp)};
  };
}
