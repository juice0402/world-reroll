"""実モデルで通常・虹・強化の縁、開封と崩壊、画面外の案内を確認。--shots で保存。"""
import sys
from festivalCheck import setup, serve, sync_playwright
from shot import OUT

PROBE="""async()=>{
  const {c,foes,clearFoes,clearFestival,clearDrops,spawnFoe,beginEvent,hitFoe}=test;
  const {drawFoes}=await import('/game/enemies.js');
  const {spawnChests}=await import('/game/adventure.js');
  const {initField,sideOf,F,free}=await import('/game/field.js');
  const {drawFestival}=await import('/game/festivalView.js');
  const {TOKEN_EDGE:E}=await import('/game/data/tune.js');
  const {budget}=await import('/game/festivalBudget.js');
  const {updFx3d}=await import('/game/fx3d.js');
  const {openWarn}=await import('/game/roll.js');
  const {BOXES}=await import('/game/data/battle/chests.js');
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const edges=()=>c.scene.children.filter(o=>o.visible && o.isInstancedMesh && o.renderOrder===1 &&
    [E.c,E.dark].includes(o.material.emissive?.getHex()));
  const reset=(a='grass',b='snow')=>{
    clearFoes();clearDrops();clearFestival();
    initField(a,b,42);c.P.pos.set(0,0,0);c.P.iT=100;c.B.S.atk=0;
    Object.assign(c.R,{phase:'hunt',t:0,roll:0,gauge:0});__step(1);
    clearFoes();c.P.g.visible=true;c.cam.follow(c.P.pos.clone().setZ(-__tune.camLead),1);
    c.fest.ground.length=0;budget.warnings=0;budget.busy=false;c.lite=false;
  };
  function spawn(x,z,rare=false){
    const e=spawnFoe('chest',F.sides[sideOf(x,z)].dim,x,z);
    e.y=e.ry=e.drop=0;e.ry=-.3;
    // 箱の 中身は 抽選で 決まる。ここは 位置・縁・光を 見るので、木の 箱・逃げない・あとに 効果の のこらない お宝に 固定する
    if(e.box){e.box={tier:0,mimic:false,child:false,gifts:['reset']};e.pal=BOXES[0][2];}
    if(rare){e.festival='rainbow';e.pal={a:0x8957cc,b:0x57dfda,g:0xffe581}}
    return e;
  }
  const paint=()=>{drawFoes();updFx3d(0);drawFestival()};
  reset();
  const a=spawn(-3,-2),b=spawn(3,-2,true);
  c.fest.ground.push({id:'power',x:-3,z:1,t:1},{id:'rapid',x:3,z:1,t:1});
  paint();
  const colors=()=>edges().map(m=>m.material.emissive.getHex()).sort().join();
  check(colors()===[E.c,E.c,E.dark,E.dark].sort().join(),'背景と縁の色 '+colors());
  const n=c.scene.children.length;
  for(let i=0;i<100;i++)paint();
  check(c.scene.children.length===n && edges().every(m=>!m.castShadow && !m.material.depthWrite),'再利用');
  const light=c.scene.children.find(o=>o.isInstancedMesh&&o.visible&&o.material.transparent&&o.renderOrder===3&&o.count===2);
  check(light,'光の柱');
  window.tr={reset,spawn,paint,edges,check,light,a,b,budget,drawFestival,openWarn,spawnChests,sideOf,F,free};
}"""

CHECK="""()=>{
  const {c,foes,clearFoes,hitFoe,beginEvent}=test;
  const {reset,spawn,paint,edges,check,light,a,b,budget,drawFestival,openWarn,spawnChests,sideOf,F,free}=tr;
  for(const mode of ['lite','busy','warnings']){
    const obj=mode==='lite'?c:budget;obj[mode]=true;drawFestival();
    check(!light.visible && edges().length===4,mode);obj[mode]=false;
  }
  c.fest.ground.length=0;paint();
  check(edges().length===2 && light.visible,'宝箱のみ');
  b.fall=true;paint();check(edges().length===1 && light.count===1,'落下');
  hitFoe(a,a.hp,0,0,'test');paint();
  check(c.fest.ground.some(o=>o.id==='core' && o.x===a.x && o.z===a.z),'核の位置');
  check(!light.visible && edges().length===1,'開封後は核だけ');
  reset('gold','snow');spawnChests(0,6);paint();
  check(foes.length===6 && foes.every(e=>e.k==='chest' && sideOf(e.x,e.z)===0 && free(e.x,e.z,.4)),'黄金郷');
  reset();beginEvent(c.fest,['rainbow']);paint();
  check(foes.length===5 && foes.every(e=>e.festival==='rainbow' && Math.abs(e.x)>=4 && free(e.x,e.z,.4)),'虹');
  c.fest.t=5.99;__step(1);check(c.fest.ground.some(o=>o.id),'強化の出現');
  c.fest.t=15.99;__step(1);
  check(foes.length===6 && foes.every(e=>e.festival==='rainbow'),'虹の途中の追加宝箱');
  reset();c.fest.t=15.99;__step(1);check(foes.some(e=>e.festival==='vault'),'通常の宝箱');
  clearFoes();check(!edges().some(m=>m.count===6 && m.visible),'消去');
  reset();spawn(-12,-1);paint();
  const mark=document.querySelector('.chestHint');
  check(!mark.hidden && document.querySelector('.festival').hidden,'画面外は小さい印だけ');
  openWarn(0,7,['grass','snow','desert'],{});__step(1);
  check(!light.visible && mark.hidden && document.querySelector('.festival').hidden,'退避案内を優先');
  return '通常・虹・黄金郷、縁の色、発光、軽減、開封・落下・退避 OK';
}"""

def run(browser,url):
    p=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    setup(p,url)
    p.evaluate(PROBE)
    if '--shots' in sys.argv:
        OUT.mkdir(exist_ok=True)
        p.wait_for_timeout(800)
        p.screenshot(path=OUT/'treasure.png')
    print(p.evaluate(CHECK),flush=True)
    assert not errors,errors
    p.close()

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            run(br,srv.server_port)
            br.close()
    finally:
        srv.shutdown()
