// Playwright 専用。通常起動で使う。敵、HP、攻撃、移動速度、ドロップはゲームのまま。
async () => {
  const c=__ctx, S=__SAVE, fresh=structuredClone(S);
  const {BUILDS}=await import('./game/data/builds.js');
  const {pointsUsed,kitOf}=await import('./game/build.js');
  const {NODES}=await import('./game/data/tree.js');
  const {resonance}=await import('./game/legendLink.js');
  const {makeRnd}=await import('./engine/core.js');
  const {clearFoes,wave}=await import('./game/enemies.js');
  const {sideOf,free,sideDim,initField}=await import('./game/field.js');
  const {placePortal}=await import('./game/adventure.js');
  const {choose,fillGauge,initRoll}=await import('./game/roll.js');
  const {BOSS_IDS,rescueSlots}=await import('./game/data/bosses.js');
  const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const mem=()=> {
    const g=c.stage.renderer.info;
    return [c.scene.children.length,document.querySelectorAll('*').length,
      g.memory.geometries,g.memory.textures,g.programs.length,c.foesList.length];
  };
  function draw(){
    __vox.sync();
    c.stage.renderer.render(c.scene,c.stage.cam);
  }
  // 門の手前で引っかかった場合は通れるマスの中心を経由する。
  function path(x,z,gate){
    const q=[[Math.floor(x)+.5,Math.floor(z)+.5,[]]], seen=new Set();
    for(let i=0;i<q.length;i++){
      const [u,v,prev]=q[i];
      if(Math.hypot(u-gate[0],v-gate[1])<.9)return [...prev,gate];
      for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
        const h=u+dx,k=v+dz,id=h+':'+k;
        if(seen.has(id)||!free(h,k,.28))continue;
        seen.add(id);q.push([h,k,[...prev,[h,k]]]);
      }
    }
    return [];
  }
  // 約0.2秒ごとに入力。障害物を避け、警告時は安全な側を目指す。
  function steer(a,t) {
    const p=c.P, {x,z}=p.pos, r=c.R, stick=c.hold.stick;
    const live=c.foesList.filter(e=>e.hp>0&&!e.fall&&e.drop<=0);
    const near=e=>Math.hypot(e.x-x,e.z-z);
    const e=live.find(e=>e.big?.boss)||live.sort((u,v)=>near(u)-near(v))[0];
    if(a.idleBoss && r.phase==='boss' && e?.big?.boss && near(e)<2){
      a.idleBoss='stopped';
    }
    if(a.idleBoss==='stopped' && r.phase==='boss'){stick.sim(null);return}
    if(a.style!=='flee'&&e&&near(e)<5&&!p.spT&&!p.spW)__special();
    if(a.style==='still')return;
    const gate=c.portalAt(), warn=r.phase==='escape';
    let tx=8*Math.cos(t*.52),tz=10*Math.sin(t*.52);
    if(gate)[tx,tz]=gate;
    else if(warn||r.phase==='fall'||r.phase==='build'){
      tx=r.side?-5:5; tz=Math.sin(t*.7)*5;
    }else if(e&&a.style!=='flee'){
      const d=near(e)||1, range=a.style==='kite'?4.4:1.45;
      const angle=Math.atan2(z-e.z,x-e.x)+Math.min(.85,2/d);
      tx=e.x+range*Math.cos(angle);tz=e.z+range*Math.sin(angle);
    }
    let best=-Infinity,dir=0;
    for(let i=0;i<16;i++){
      const b=i*Math.PI/8, dx=Math.cos(b),dz=Math.sin(b),u=x+dx*1.4,v=z+dz*1.4;
      let score=-Math.hypot(u-tx,v-tz);
      if(!free(x+dx*.6,z+dz*.6,.28))score-=10;
      if(!free(u,v,.28))score-=2;
      if(warn&&sideOf(u,v)===r.side)score-=6;
      if(!gate&&!warn)for(const f of live)
        score-=Math.max(0,(a.style==='flee'?3:1.1)-Math.hypot(u-f.x,v-f.z))*.65;
      if(score>best){best=score;dir=b}
    }
    stick.sim(Math.cos(dir+c.cam.yaw),Math.sin(dir+c.cam.yaw));
  }
  window.fieldTest=a=>{
    const {seed,start,style,seconds,build,boss,dt=.05}=a;
    for(const k of Object.keys(S))delete S[k];
    Object.assign(S,structuredClone(fresh),{unlock:start});
    if(build){BUILDS.fieldTest=build;__applyBuild('fieldTest')}
    if (/-[03]$/.test(a.label)) check(resonance(build.weapon,S).count===Number(a.label.at(-1)),a.label+' resonance');
    if(build){
      check([build.weapon,build.armor,...build.acc,...build.custom,...build.skills,build.special]
        .every(id=>!id||kitOf(id)),a.label+' ID');
      check(build.tree.every(id=>NODES[id]&&(+id[1]===1||S.tree[id[0]+(+id[1]-1)])),a.label+' tree');
    }
    Math.random=makeRnd(seed+103); c.rnd=makeRnd(seed);
    __newRun(start);c.paused=true;c.hold.stick.sim(null);c.tgt='near';
    // 装備ごとに初期化時の乱数消費が異なる。比較群のみ初期地形と2小隊を再生成。
    let initial;
    if(a.paired){
      clearFoes();initField('grass','desert',seed);initRoll(0,seed,start);
      check(free(-1.5,6,.34),'blocked start');
      c.P.pos.set(-1.5,0,6);Math.random=makeRnd(1009+seed);c.rnd=makeRnd(seed);
      wave(0,8);wave(1,8);
      initial=c.foesList.map(e=>[e.k,e.x,e.z]);
    }
    const r=c.R,p=c.P;
    check(c.mode==='battle'&&r.roll===start&&!p.down&&p.hp===p.max,'start');
    if(a.gate){
      placePortal(0);
      if(a.renderGate)draw();
    }
    if(boss)fillGauge(); // 分離試験だけ、ボス直前から。警告・崩落・組み直しも実行。
    let ticks=0,hits=0,absorbed=0,damage=0,travel=0,spawn=null,kill=null,kind='',peak=0;
    const trace=[],frames=[],downBoss=[];let route=[],stuck=0,bossLeft=null;
    const every=Math.round(.2/dt);
    while(ticks<Math.round(seconds/dt)&&c.mode==='battle'){
      const t=ticks*dt;
      if(!p.down){
        if(r.phase==='warn'&&!r.pick){
          check(new Set(r.cands).size===3&&(!r.post||r.cands.includes('home')),'cards');
          if(boss&&r.roll===start)r.cands[0]=BOSS_IDS[boss-1];
          choose(r.post?r.cands.findIndex(id=>a.endless?id!=='home':id==='home'):0);
        }
        if(a.navigate&&c.portalAt()){
          const {x,z}=p.pos;
          if(!route.length||stuck>18){
            route=path(x,z,c.portalAt());stuck=0;
            check(route.length,'no route');
          }
          const [u,v]=route[0],angle=Math.atan2(v-z,u-x)+c.cam.yaw;
          c.hold.stick.sim(Math.cos(angle),Math.sin(angle));stuck++;
          if(Math.hypot(u-x,v-z)<.39){route.shift();stuck=0}
        }else if(a.detour&&t>=25&&t<27){
          c.hold.stick.sim(1,-.5);
        }else if(ticks%every===0)steer(a,t);
      }
      const {x,z}=p.pos,hp=p.hp,old=r.roll,iframes=p.iT,bar=p.bar;
      __step(1,dt); ticks++;
      if(p.iT>iframes)hits++;
      if(bar>p.bar)absorbed+=bar-p.bar;
      if(p.hp<hp)damage+=hp-p.hp;
      travel+=Math.hypot(x-p.pos.x,z-p.pos.z);
      if(a.detour&&ticks%Math.round(5/dt)===0)frames.push([ticks*dt,c.kills,x,z]);
      if(old!==r.roll)trace.push([r.roll,ticks*dt,sideDim(r.side),c.kills,sum(c.bag)]);
      if(spawn===null&&r.phase==='boss'){spawn=ticks*dt;kind=r.pick}
      if(r.phase==='boss'&&ticks%every===0){
        const big=c.bigs.find(e=>e.big?.boss&&e.hp>0);
        if(big)bossLeft=big.hp/big.max;
      }
      if(r.bossDown&&downBoss.at(-1)!==r.roll){
        downBoss.push(r.roll);
        if(kill===null)kill=ticks*dt;
      }
      if(ticks%every===0){
        check(Number.isFinite(p.hp+p.pos.x+p.pos.z+r.gauge+sum(c.bag)),'NaN');
        peak=Math.max(peak,c.foesList.length);
      }
      if(a.render&&ticks%Math.round(a.render/dt)===0&&c.mode==='battle'){
        draw();frames.push(mem());
      }
    }
    const natural=c.mode==='base',why=p.why;
    if(!natural)__goBase('res');
    const last=JSON.parse(localStorage.getItem('world-reroll.save.v1')).last;
    check(last.roll===r.roll&&last.went===r.roll-start,'save');
    check(last.ok?last.got===sum(c.bag)&&sum(S.mats)===last.got:
      last.slots===rescueSlots(last.went)&&sum(S.mats)===0&&sum(last.lost)===sum(c.bag),'loot');
    if(last.ok&&!a.gate) check(kill!==null&&S.unlock>=start+1,'return');
    return {...a,build:undefined,time:ticks*dt,why:last.ok?'home':why||'limit',
      roll:r.roll,kind,spawn,kill,kills:c.kills,bag:sum(c.bag),got:last.got,
      initial,downBoss,bossLeft:kill===null?bossLeft:0,sp:pointsUsed(),cap:__tune.spMax,hits,absorbed,
      healed:last.healed,barrier:last.barrier,damage,travel,hp:p.hp,peak,trace,frames,mem:mem(),base:r.base};
  };
}
