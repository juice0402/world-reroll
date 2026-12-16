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
  return {rows, runs, added};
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
