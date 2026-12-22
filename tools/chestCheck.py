"""箱の抽選、12報酬、逃走、回収を実際の戦闘で確認。"""
from festivalCheck import setup,serve,sync_playwright

def check(pg):
    print(pg.evaluate("""async()=>{
      const {c,clearFestival,clearFoes,clearDrops,foes,drops,hitFoe,updFoes,updFestival}=test;
      const {makeRnd}=await import('/engine/core.js');
      const {fillChest,upgradeChest}=await import('/game/chest.js');
      const {BOXES,GIFTS}=await import('/game/data/battle/chests.js');
      const {clearSummons,summonCount}=await import('/game/summon.js');
      const {drawFestival}=await import('/game/festivalView.js');
      const {DIMS}=await import('/game/data/dims.js');
      const check=(x,m)=>{if(!x)throw Error(m)};
      const rnd=makeRnd(871), totals=BOXES.map(()=>0), all=new Set();
      for(let i=0;i<20000;i++){
        const e={};fillChest(e,rnd,i%2===0);
        const {tier,mimic,gifts,child}=e.box;totals[tier]++;
        check(new Set(gifts).size===BOXES[tier][3]+Number(mimic),'slots');
        check(!child||!gifts.includes('fate'),'recursive');
        gifts.forEach(id=>all.add(id));
        if(i%5===0){
          upgradeChest(e);check(e.box.tier>=3&&e.box.mimic===mimic,'upgrade');
        }
      }
      check(all.size===11&&totals.every((n,i)=>Math.abs(n/200-[55,27,13,4,1][i])<1),'weights '+totals);
      __tune.spawnPerSec=0;
      function reset(){
        clearFoes();clearSummons();clearDrops();clearFestival();
        Object.assign(c.R,{phase:'hunt',roll:0,gauge:0});c.P.spT=18;c.P.atkT=500;
        updFestival(.01);c.fest.dropChest=false;
        const p=c.P.pos;
        const e=__foe('chest','grass',p.x,p.z);
        e.y=e.drop=0;e.box.mimic=false;
        const t=__foe('boar','grass',p.x+1,p.z);t.y=t.drop=0;t.hp=t.max=50000;
        updFoes(.01);return [e,t,c.fest];
      }
      const hit=e=>hitFoe(e,1e6,0,0,'atk');
      for(const id in GIFTS){
        const [e,t,s]=reset();e.box.gifts=[id];
        check(hit(e)&&!hit(e),'kill '+id);
        check(s.ground.filter(o=>o.id==='core').length===1,'core');
        check(drops.length>=8,'materials');
        updFestival(.05);drawFestival();
        const a=s.active;
        check(({rage:s.power===3,bolt:a.thunder&&t.hp<t.max,ice:t.frz>0,stars:s.stars===5&&t.hp<t.max,
          gems:drops.some(d=>d.it.id===DIMS.grass.rare.id&&d.amount===5),
          slow:a.sandClock>0,flock:summonCount()===4,triple:a.rapid&&a.power&&a.thunder,
          king:drops.some(d=>d.it.id==='starShard'&&d.amount===8),
          fate:foes.filter(o=>o.box?.child).length===3,reset:c.P.spT===0})[id],id);
      }
      {
        const [e]=reset();e.box.gifts=['rage','king'];clearFestival();c.R.phase='boss';
        check(hit(e)&&drops.some(d=>d.it.id==='starShard'&&d.amount===8),'boss');
      }
      for(const catchIt of [false,true]){
        const [e,t,s]=reset();e.box.mimic=true;e.box.gifts=['rage','reset'];
        const k=c.kills,x=e.x,z=e.z;
        check(!hit(e)&&!hit(e)&&e.run>0&&drops.length===0,'surprise');
        for(let i=0;i<14;i++)updFoes(.05);
        check(Math.hypot(e.x-x,e.z-z)>.3,'movement');
        if(catchIt)check(hit(e)&&s.active.rage&&c.P.spT===0&&c.kills===k+1,'catch');
        else{for(let i=0;i<130;i++)updFoes(.05);
          check(!foes.includes(e)&&drops.length===0&&c.kills===k,'timeout');}
      }
      return ['5段階・全報酬・逃走と捕獲 OK',totals];
    }"""))

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page(viewport={'width':390,'height':844})
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        setup(pg,srv.server_port)
        check(pg)
        assert not errors,errors
        b.close()
    srv.shutdown()
