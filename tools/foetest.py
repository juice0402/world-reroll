"""通常敵の出現、詠唱の中断・回避・上限を実際の戦闘で確認。python3 tools/foetest.py"""
from playwright.sync_api import sync_playwright
from shot import serve

CHECK = """async () => {
  const c = window.__ctx, p = c.P;
  c.paused = true;
  const { spawnFoe, foes, clearFoes, updFoes, hitFoe, fallSide, wave } = await import('./game/enemies.js');
  const { sideOf, sideDim, free } = await import('./game/field.js');
  const { TUNE, RAID } = await import('./game/data/tune.js');
  const { FOES3, GUEST } = await import('./game/data/foes3.js');
  const { foeFrames } = await import('./game/data/foes.js');
  const { guest } = await import('./game/foecast.js');
  const check = (ok, msg) => { if (!ok) throw Error(msg); };
  for (const d of Object.values(FOES3)) for (const b of foeFrames(d).flat())
    check(b.slice(0,6).every(Number.isFinite) && d.pal[b[6]] != null, d.name);
  for (const [dim,id] of Object.entries(GUEST)) {
    check(!guest(dim,RAID.first-1,0,[],()=>0), 'early');
    check(guest(dim,RAID.first,0,[],()=>0) === id, dim);
    check(guest(dim,RAID.batRoll,0,[],()=>0) === 'bat', 'bat');
    check(guest(dim,RAID.necroRoll,0,[],()=>0) === 'necro', 'necro');
  }
  for (const dim of ['home','slime','gold']) check(!guest(dim,30,0,[],()=>0), dim);
  TUNE.spawnPerSec = 0; c.R.roll = RAID.necroRoll; clearFoes();
  wave(0,100); check(foes.some(o=>FOES3[o.k]), 'wave');
  check(foes.filter(o=>o.k==='necro').length <= 1, 'one caster per side');
  // 道沿いの目印（#37）に ふさがれない 列を さがす（敵と 4マス先の 自分の あいだが 全部 歩ける・召喚の 場所も あく）
  const open = x => [-2,-1,0,1,2].every(a => [-2,-1,0,1,2,3,4].every(d => free(x+a,d,.3)));
  let x = -5; while (x > -14 && !open(x)) x--;
  const z = 0, side = sideOf(x,z);
  const step = n => { for(let i=0;i<n;i++) updFoes(.05); };
  function start(k='necro',dist=4) {
    clearFoes(); p.pos.set(x,0,z+dist); p.iT=0; p.hp=100;
    const e = spawnFoe(k,sideDim(side),x,z);
    Object.assign(e,{drop:0, y:0, cd:0}); step(1);
    check(e.mode==='wind' && p.hp===100, k+' wind'); return e;
  }
  let e = start();
  check(e.spots.length===2, 'sites '+JSON.stringify(e.spots));
  e.frz=2; step(35); check(foes.length===1, 'freeze');
  e=start(); hitFoe(e,999,0,0,'atk'); step(35); check(!foes.length,'interrupt');
  e=start(); step(30); check(e.raised===2, 'pair');
  step(11); e.cd=0; step(1); check(e.mode==='walk','cap');
  const kills=c.kills; hitFoe(e,999,0,0,'atk'); step(18);
  check(!foes.length && c.kills===kills+1, 'dismiss');
  e=start(); step(30); fallSide(side); step(40); check(!foes.length,'collapse');
  e=start();
  for (let round=1;round<=2;round++) {
    step(30); check(e.raised===round*RAID.bones, 'replenish');
    for (const o of foes) if (o.master===e) hitFoe(o,999,0,0,'atk');
    step(16); e.cd=0; step(1);
  }
  check(e.spell==='mark' && e.raised===RAID.lifetimeBones, 'lifetime');
  step(32); check(p.hp<100 && foes.length===1,'fallback');
  const max=TUNE.enemyMax;
  e=start(); TUNE.enemyMax=1; step(31); check(foes.length===1,'global cap'); TUNE.enemyMax=max;
  e=start('kiln'); p.pos.x+=3; step(27); check(p.hp===100,'evade');
  start('kiln'); step(27); check(p.hp<100,'mark');
  start('prism'); step(40); check(p.hp<100,'fan');
  for(const [k,d] of [['bone',.7],['bat',2],['bud',2]]) {
    start(k,d); step(26); check(p.hp<100,k+' hit');
  }
  return 'OK';
}"""

if __name__ == '__main__':
    server = serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            page = browser.new_page(viewport={'width':390,'height':844})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_address[1]}/index.html?scene=start&dev=1')
            page.wait_for_function('window.__ctx?.P')
            print(page.evaluate(CHECK))
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
