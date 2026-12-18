"""同じ配置から全回収。表示密度を変えても加算の時刻と戦利品は同じ。"""
from festivalCheck import serve,sync_playwright,setup

CHECK="""async()=>{
 const {c,clearFoes,clearFestival,updFestival,clearDrops,spawnItem,updDrops}=test;
 const {budget,assess,resetBudget}=await import('/game/festivalBudget.js');
 const {drawFestival}=await import('/game/festivalView.js');
 const {ring,warnFx,updFx3d,clearFx3d}=await import('/game/fx3d.js');
 const {burst,clearBits,bitCount}=await import('/game/bits.js');
 const {boltFx}=await import('/game/spfx.js');
 const {sfx,audio,flushKills}=await import('/game/sound.js');
 const {FEST,TUNE}=await import('/game/data/tune.js');
 // 石 40こで 71.5秒ぶん。ゲージの 長さ（#96 で 60秒）より 多いので、ここだけ 120秒で はかる（上限で 切れない ように）
 const gaugeSec=TUNE.gaugeSec;TUNE.gaugeSec=120;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 c.lite=false;clearFoes();clearDrops();clearFestival();resetBudget();
 assess(.05,[],[],0,1);check(budget.busy,'device');
 assess(1,[],[],0,0);check(!budget.busy,'restore');
 const p=c.P.pos;
 assess(.05,Array(60).fill({x:p.x,z:p.z,hp:1}),[],0,0);
 check(budget.busy,'crowd');
 const run=(busy)=>{
  clearDrops();clearFestival();clearBits();clearFx3d();
  budget.busy=busy;c.bag={};c.R.gauge=0;c.R.roll=1;c.R.phase='hunt';
  updFestival(.01);const s=c.fest;
  for(let i=0;i<40;i++){
    let rank=i%4;
    s.ground.push({rank,t:1,x:p.x+(i%5)*.6,z:p.z+4,sec:FEST.secondsByRank[rank]});
  }
  drawFestival();const stones=budget.orbs;
  s.active.pull=2;
  for(let i=0;i<10;i++) spawnItem(p.x,p.z,{id:'leaf',c:0x99ffaa},false,2);
  let peak=0;const frames=[];
  for(let i=0;i<30;i++){
    updFestival(.05);updDrops(.05);drawFestival();
    frames.push(c.R.gauge);
    peak=Math.max(peak,budget.trails);
  }
  check(c.bag.leaf===20 && !s.ground.length&&!s.flights.length,'materials');
  check(Math.abs(c.R.gauge*120-71.5)<1e-7,'total');
  clearBits();burst(0,1,0,0xffffff,12);const particles=bitCount();
  clearBits();let bolts=0;
  for(let i=0;i<5;i++) {
    const before=bitCount();
    boltFx(0,0,2,0);
    // 2マスの光は7箱。着弾の粒（最大4箱）は別に数える。
    if(bitCount()-before>=7)bolts++;
  }
  clearFx3d();
  for(let i=0;i<8;i++)warnFx(i,-6,1,1);
  for(let i=0;i<70;i++)ring(i%10,2,.1,1,.5);
  updFx3d(.05);
  check(budget.warnings===8,'all warnings');
  return {frames,peak,particles,bolts,stones,waves:budget.waves};
 };
 const a=run(false),b=run(true);
 check(JSON.stringify(a.frames)===JSON.stringify(b.frames),'timing');
 delete a.frames;delete b.frames;
 check(b.stones<a.stones && b.peak<=8&&a.peak===32 && b.bolts===2 && a.bolts===5 &&
    b.particles===3 && a.particles===12 && a.waves===8 && b.waves===3,JSON.stringify([a,b]));
 const notes=[],old=audio.tone;audio.tone=k=>notes.push(k);
 for(let i=0;i<20;i++)sfx('kill');flushKills();audio.tone=old;
 check(notes.join()==='kill,kill-bass','sound');
 TUNE.gaugeSec=gaugeSec;
 clearFestival();return [a,b];
}"""
srv=serve()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844})
    setup(pg,srv.server_port)
    print(pg.evaluate(CHECK),flush=True)
    b.close()
srv.shutdown()
