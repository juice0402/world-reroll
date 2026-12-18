"""実際の札→選択→地形の再構築→希少種→戦利品と、界主の演出を確認。"""
from shot import serve
from playwright.sync_api import sync_playwright

def check(page):
    print(page.evaluate("""async () => {
      const c=window.__ctx; c.paused=true;
      const {fillGauge,choose,updRoll,initRoll}=await import('/game/roll.js');
      const {updField}=await import('/game/field.js');
      const {spawnBoss,clearAdventure}=await import('/game/adventure.js');
      const {foes,clearFoes,hitFoe}=await import('/game/enemies.js');
      const {drops,clearDrops}=await import('/game/drops.js');
      const {updSigns}=await import('/game/signs.js');
      const {DIMS,SPECIAL_MATS}=await import('/game/data/dims.js');
      const {updRare,spawnRare}=await import('/game/rare.js');
      const {audio}=await import('/game/sound.js');
      const check=(v,m)=>{if(!v)throw Error(m)};
      const sounds=[],tone=audio.tone;
      audio.tone=(k,...a)=>{sounds.push(k);return tone(k,...a)};
      audio.setOn(true);
      clearFoes();clearDrops();clearAdventure();
      initRoll(0,1,1);
      const r=c.R;
      for(let i=0;i<500;i++){
        r.phase='hunt';fillGauge();updRoll(.05);
        check(new Set(r.cands).size===3,'duplicate');
        if(r.cands.includes('garden'))break;
      }
      check(r.rares.garden==='lantern','no garden');
      updSigns(.05);
      check(document.querySelector('#signs').textContent.includes('宵灯の女帝'),'card');
      choose(r.cands.indexOf('garden'));c.P.pos.x=3;
      for(let i=0;i<500 && r.phase!=='hunt';i++){updRoll(.05);updField(.05)}
      const targets=foes.filter(e=>e.k==='lantern');
      check(targets.length===1 && targets[0].side===0,'spawn');
      const e=targets[0];e.drop=0;updRare(.05);
      check(e.marker && sounds.includes('encounter-rare0'),'marker/sound');
      // 素材3個は1つの山。星のかけらも確定。通常ドロップの抽選はこれらと別枠。
      const rnd=c.rnd;
      for(const extra of [false,true]){
        const foe=extra?spawnRare('lantern',0):e;
        foe.drop=0;updRare(.05);
        const before=drops.length;
        c.rnd=()=>extra ? .5 : .99;
        hitFoe(foe,foe.max+1,0,0,'test'); updRare(.05);
        c.rnd=rnd;
        const loot=drops.slice(before);
        check(loot.length===(extra?3:2) && !foe.marker.isConnected,'loot');
        check(loot.some(d=>d.it.id===DIMS.garden.rare.id && d.amount===3),'rare material');
        check(loot.some(d=>d.it.id===SPECIAL_MATS.starShard.id && d.amount===1),'star shard');
        if(extra)check(loot.some(d=>d.it.id===DIMS.garden.drop.id),'normal drop');
      }
      clearFoes();clearAdventure();
      r.roll=9;fillGauge();updRoll(.05);
      check(r.cands.every(id=>id.startsWith('boss')&&!r.rares[id]),'boss cards');
      const b=spawnBoss(r.cands[0],0);b.drop=0;updRare(.05);
      check(sounds.includes('encounter-land0'),'landing');
      hitFoe(b,b.max+1,0,0,'test');updRare(.05);
      check(sounds.includes('encounter-fall0'),'victory');
      r.phase='boss';r.bossDown=true;updRoll(.05);
      check(r.cands.includes('home')&&!r.rares.home,'return');
      clearAdventure();check(document.querySelector('.rareBanner').hidden,'clear');
      return '希少札・出現・討伐・報酬・ボス・効果音・帰還 OK';
    }"""),flush=True)

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page(viewport={'width':390,'height':844})
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?scene=start&dev=1')
        pg.wait_for_function('window.__boot && window.__ctx')
        check(pg)
        assert not errors,errors
        b.close()
    srv.shutdown()
