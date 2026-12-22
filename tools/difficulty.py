"""開始地点、ボス解放、帰還までを実ゲームで点検。python3 tools/difficulty.py"""
from playwright.sync_api import sync_playwright
from shot import serve, OUT

CHECK = """async () => {
  const c = __ctx, S = __SAVE;
  const { difficulty, allowed, interval } = await import('./game/difficulty.js');
  const { guest } = await import('./game/foecast.js');
  const { spawnFoe, hitFoe, clearFoes } = await import('./game/enemies.js');
  const { drops, spawnDrop, clearDrops, updDrops } = await import('./game/drops.js');
  const { fillGauge, choose, updRoll } = await import('./game/roll.js');
  const { updField } = await import('./game/field.js');
  const { BOSSES } = await import('./game/data/bosses.js');
  const check = (ok,msg) => { if (!ok) throw Error(msg); };
  check(!allowed(35,40) && !allowed(40,30) && allowed(200,200), 'selection');
  check(c.R.start===30 && c.R.roll===30, 'start');
  const {addBarrier,healP}=await import('./game/proc.js');
  const {updPlayer}=await import('./game/player.js');
  const me=c.P;
  me.hp=me.max-40; me.bar=0;
  addBarrier(1e5); addBarrier(20);
  check(me.bar===me.max*.4,'barrier ceiling');
  healP(20);
  check(me.hp===me.max-25,'healing');
  me.hurtT=4; updPlayer(.05);
  check(me.hp===me.max-25,'rest');
  me.hurtT=5; updPlayer(.05);
  check(Math.abs(me.hp-(me.max-24.99))<1e-6,'passive recovery');
  me.bar=0; me.hp=me.max;
  const mix = [0,1,1,0];
  check(guest('grass',30,0,[],()=>mix.shift())==='kiln', 'adjacent guest');
  check(guest('home',30,1,[],()=>0)===null, 'peace');
  const stats = difficulty(30);
  check(stats.hp===5 && stats.attack===1.65 && stats.materials===3, 'tier IV');
  for (let r=1;r<=200;r++) for (const [k,x] of Object.entries(difficulty(r)))
    check(Number.isFinite(x) && x>=difficulty(r-1)[k], k+' '+r);
  const rng = c.rnd;
  c.rnd = ()=>.015;
  spawnDrop(0,0,'grass',null,difficulty(0));
  spawnDrop(0,0,'grass',null,difficulty(30));
  check(!drops[0].rare && drops[1].rare,'rare chance');
  c.rnd = rng; clearDrops();
  const old = spawnFoe('boar','grass',-4,2);
  check(old.max===old.d.hp*5 && old.pow===1.65*1.25,'normal');
  const p=c.P.pos, R=c.R;
  spawnDrop(p.x,p.z,'grass','drop');
  check(drops[0].amount===3,'normal loot');
  R.roll=40; hitFoe(old,1e9,0,0,'atk');
  check(drops[0].amount===3 && c.kills===1 && Math.abs(c.bonus-.6)<.001,'old enemy');
  clearDrops(); clearFoes();
  R.roll=30;
  // 各回の島の崩落・再構築を進める。足場は残る側へ
  for (let n=31;n<=40;n++) {
    fillGauge(); updRoll(.05);
    check(R.phase==='warn' && !!BOSSES[R.cands[0]]===(n===40), 'choices '+n);
    p.set(R.side===0?5:-5,0,0);
    choose(0);
    for (let j=0;j<400 && R.roll<n;j++) { updRoll(.05); updField(.05); }
    check(!c.P.down && R.roll===n && S.unlock===30,'progress '+n);
  }
  const boss=c.bigs.find(e=>e.big.boss);
  check(boss && boss.hp===boss.d.hp*6*.8 && boss.max===boss.hp && boss.level.hp===8 && Math.abs(boss.pow-1.95*1.3)<1e-6,'boss');
  const mat=boss.big.mat, expected=boss.big.n*3;
  hitFoe(boss,1e9,0,0,'atk');
  check(S.unlock===40 && R.bossDown,'unlock');
  check(drops.filter(d=>d.it.id===mat).reduce((s,d)=>s+d.amount,0)===expected,'boss drop');
  for (const d of drops) { d.mag=true; d.x=p.x; d.z=p.z; }
  updDrops(.05);
  check(c.bag[mat]===expected,'pickup');
  updRoll(.05);
  check(R.phase==='warn' && R.cands.includes('home'),'return choice');
  const before=S.exp;
  c.onReturn();
  check(S.mats[mat]===expected && S.exp-before===Math.round(1.6+(1+boss.big.exp)*1.8),'reward');
  check(S.last.went===interval,'progress reward');
  __newRun(40);
  check(c.R.start===40 && difficulty(c.R.roll).hp===8,'restart');
  for(let i=0;i<361;i++) spawnDrop(0,0,'grass','drop');
  check(drops.length===360 && c.bag.leaf===4,'stack overflow');
  c.onBossDown(10); check(S.unlock===40,'replay');
  S.unlock=200; __goBase('diff');
  const last=document.querySelector('.drw[data-n="200"]');
  check(last && last.getAttribute('aria-disabled')==='false','high selection');
  __newRun(200);
  check(spawnFoe('boar','grass',0,0).hp>0,'high roll');
  return 'OK';
}"""

if __name__ == '__main__':
    server = serve()
    OUT.mkdir(exist_ok=True)
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            page = b.new_page(viewport={'width':390,'height':844}, has_touch=True)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_address[1]}/index.html?scene=diff&dev=1')
            page.wait_for_function('window.__SAVE && document.getElementById("loading").hidden')
            page.wait_for_timeout(600)
            page.evaluate("document.querySelector('.drw[data-n=\"10\"]').click()")
            assert page.locator('.drw.sel').get_attribute('data-n') == '0'
            page.evaluate("async()=>{__SAVE.unlock=30; (await import('./game/base.js')).render()}")
            page.wait_for_timeout(500)
            page.locator('#bX [data-a=diff]').tap(timeout=60000)
            assert page.locator('.drw.sel').get_attribute('data-n') == '30'
            page.wait_for_timeout(500)
            page.wait_for_function("getComputedStyle(document.querySelector('#btoast')).opacity === '0'")
            page.screenshot(path=str(OUT/'difficulty30.png'),timeout=60000)
            page.locator('[data-a=solo]').tap(timeout=60000)
            print(page.evaluate(CHECK))
            assert not errors, errors
            b.close()
    finally:
        server.shutdown()
