"""実際の戦闘を固定地形で再生。python3 tools/foeBalance.py"""
from playwright.sync_api import sync_playwright
from shot import serve

CHECK = """async () => {
  const c = __ctx, {foes, wave, clearFoes} = await import('./game/enemies.js');
  const {free, sideOf} = await import('./game/field.js');
  const {makeRnd} = await import('./engine/core.js');
  c.paused = true;
  const rows = [];
  for (const roll of [0, 4, 10]) {
    let close = 0, total = 0, wrong = 0, near = 0, peak = 0;
    c.R.roll = roll;
    for (let seed = 1; seed <= 24; seed++) {
      c.rnd = makeRnd(seed); clearFoes();
      for (let i = 0; i < 2; i++) {
        const start = foes.length;
        wave(i, 26);
        for (const e of foes.slice(start)) {
          if (!free(e.x,e.z,.3) || sideOf(e.x,e.z)!==i) wrong++;
          if (Math.hypot(e.x-c.P.pos.x,e.z-c.P.pos.z)<8) near++;
        }
      }
      total += foes.length;
      for (const e of foes) {
        const d = foes.map(o=>Math.hypot(o.x-e.x,o.z-e.z));
        if (d.filter(x=>x<1.2).length>1) close++;
        peak = Math.max(peak,d.filter(x=>x<=2).length);
      }
    }
    rows.push({roll,total,close,peak,wrong,near});
    if (total !== 24*52 || wrong || near || close) throw Error(JSON.stringify(rows));

  }
  const runs = [];
  for (const [roll,build] of [[0,null],[10,null],[10,'plain'],[10,'shield'],[10,'mage']]) {
    if (build) __applyBuild(build);
    for (const seed of [7,19,31]) {
      Math.random = makeRnd(seed+100); c.rnd = makeRnd(seed);
      __newRun(roll); wave(0,8); wave(1,8);
      let hits = 0, damage = 0, peak = 0, t = 0;
      const p = c.P;
      for (; t < 600 && !p.down; t++) {
        const a = t * .05 * .75;
        c.hold.stick.sim(Math.cos(a),-Math.sin(a));
        const hp = p.hp;
        __step(1);
        if (p.hp<hp) { hits++; damage += hp-p.hp; }
        peak = Math.max(peak,foes.filter(e=>e.hp>0 && Math.hypot(e.x-p.pos.x,e.z-p.pos.z)<4).length);
      }
      runs.push({roll,build,seed,seconds:t/20,hits,damage:Math.round(damage),kills:c.kills,peak,down:p.down});
    }
  }
  const {initField} = await import('./game/field.js');
  const {updFoes} = await import('./game/enemies.js');
  __newRun(10); initField('home','slime',1); clearFoes();
  wave(0,26);
  if (foes.length) throw Error('帰還の地');
  wave(1,57);
  if (foes.length !== 57 || foes.some(e=>e.side!==1)) throw Error('大発生');
  clearFoes();
  for(let frame=0;frame<600;frame++) {
    const prev=foes.length;
    updFoes(.05);
    for(const e of foes.slice(prev)) {
      if (e.side!==1 || Math.hypot(e.x-c.P.pos.x,e.z-c.P.pos.z)<10) throw Error('増援位置');
    }
  }
  const added = foes.length;
  if (added<43 || added>48) throw Error('増援数 '+added);
  clearFoes(); updFoes(.05);
  if (foes.length) throw Error('出撃のリセット');
  // 途中開始でも通過でも同じ深さの群れ。攻撃・報酬用の倍率や小隊外の敵は従来どおり。
  const {spawnFoe}=await import('./game/enemies.js');
  const {difficulty}=await import('./game/difficulty.js');
  const {spawnBoss,clearAdventure}=await import('./game/adventure.js');
  const {initRoll}=await import('./game/roll.js');
  const check=(ok,msg)=>{if(!ok) throw Error(msg)};
  const T=__tune;
  initField('grass','desert',11);
  const reset=(start,roll)=>{
    clearFoes(); clearAdventure(); initRoll(0,11,start);
    c.R.roll=roll; c.rnd=makeRnd(11); c.P.pos.set(-1.5,0,6); c.P.iT=100;
  };
  for(const [start,roll,scale] of [[0,24,4],[30,30,4.12],[0,50,4.52],[50,50,4.52],[70,70,4.92]]){
    reset(start,roll);
    const level=difficulty(roll);
    wave(0,26);
    check(foes.length===26,'wave '+roll);
    for(const e of foes){
      check(e.max===e.hp && Math.abs(e.max-e.d.hp*T.enemyHp*scale)<1e-6,'HP '+e.k+' '+roll);
      check(e.pow===level.attack && e.level.materials===level.materials && e.level.xp===level.xp,'tier');
    }
    const chest=spawnFoe('chest','gold',0,0);
    check(chest.hp===chest.d.hp*level.hp*T.enemyHp,'chest');
  }
  reset(40,50);
  c.R.phase='build';
  spawnBoss('bossBoar',0);
  const escort=foes.filter(e=>e.pk);
  check(escort.length && escort.every(e=>e.max===e.d.hp*T.enemyHp*difficulty(50).hp),'escort');
  function incoming(roll,phase,existing=0){
    reset(0,roll); c.R.phase=phase;
    // 宝箱は動かず、混雑時の加速を単独で検査できる。
    for(let i=0;i<existing;i++)spawnFoe('chest','gold',0,0);
    for(let i=0;i<400;i++)updFoes(.05);
    return foes.filter(e=>e.pk).length;
  }
  const early=incoming(10,'hunt'), deep=incoming(50,'hunt');
  const crowded=incoming(50,'hunt',T.hunt.stop), boss=incoming(50,'boss');
  check(early>=27 && early<=32 && deep>=50 && deep<=56,'rate '+[early,deep]);
  check(crowded>=26 && crowded<=32 && boss>=27 && boss<=32,'brake '+[crowded,boss]);
  check(incoming(50,'hunt',T.enemyMax-1)===1,'cap');
  // 最初の増援が着地する前に全員の安全距離と先頭の配置を点検する。
  function placement(roll,phase){
    let near=0;
    for(let seed=1;seed<=24;seed++){
      reset(0,roll); c.R.phase=phase; c.rnd=makeRnd(seed);
      for(let i=0;!foes.length && i<120;i++)updFoes(.05);
      const dist=e=>Math.hypot(e.x-c.P.pos.x,e.z-c.P.pos.z);
      check(foes.length && foes.every(e=>e.drop>0 && dist(e)>=T.trickleFar &&
        free(e.x,e.z,.3) && sideOf(e.x,e.z)===e.side),'reinforcement '+seed);
      if(dist(foes[0])<T.hunt.preferWithin)near++;
    }
    return near;
  }
  const near=placement(50,'hunt');
  for(const [roll,phase] of [[39,'hunt'],[50,'warn'],[50,'boss']])
    check(near>placement(roll,phase),'distance '+roll+phase);
  // 優先帯に空きがなくても増援は止めない。
  const limit=T.hunt.preferWithin;
  try {
    T.hunt.preferWithin=T.trickleFar;
    check(placement(50,'hunt')===0,'fallback');
  } finally { T.hunt.preferWithin=limit }
  return {rows,runs,added,early,deep,crowded,boss,near};
}"""
if __name__ == '__main__':
    server = serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            page = browser.new_page(viewport={'width':390,'height':844})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_address[1]}/index.html?scene=balance&dev=1')
            page.wait_for_function('window.__ctx?.P')
            print(page.evaluate(CHECK))
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
