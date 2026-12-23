"""手元の使い捨てページで、素材確定と表示を実際のクリック経路で確認する。"""
from playwright.sync_api import sync_playwright
from shot import serve, OUT
from soloField import launch
import sys

SETUP="""async()=>{
 const c=__ctx,S=__SAVE;
 const {hurt,setDown}=await import('./game/player.js');
 const {spawnBoss}=await import('./game/adventure.js');
 const {dmgFoe}=await import('./game/proc.js');
 const {clearFoes}=await import('./game/enemies.js');
 const {recordOf,deliveries}=await import('./game/results.js');
 const {repHtml,shopOf}=await import('./game/base.js');
 window.verify=(ok,msg)=>{if(!ok)throw Error(msg)};
 window.runCase=kind=>{
   __newRun(0);c.paused=true;clearFoes();
   c.R.roll=kind==='win'?30:10;
   const boss=spawnBoss('bossBoar',1);
   boss.hp=boss.max*.03;
   c.bag=kind==='fall'||kind==='quit'?{}:{sand:18,leaf:12,wood:14};
   if(kind==='win'){
     boss.arrived=c.t-79;
     dmgFoe(boss,1e6,{src:'ironSword',depth:0,origin:'atk',noCrit:true});
     c.onReturn();
     verify(recordOf(S.last).best===boss.max*.03,'overkill');
     verify(repHtml(S.last).includes('1分19秒'),'time');
   }else{
     c.REP.dmg={ironSword:100,shock:50,burnDot:40,poisonDot:5,blast:3,echoHit:1,chainBolt:1};
     c.REP.best=50;
     c.P.iT=0;c.P.bar=0;
     if(kind==='fall')setDown('fall');
     if(kind==='hp'){
       hurt(20,'ハチ','接触');c.P.iT=0;c.P.hp=1;
       hurt(300,boss.d.name,'大技');boss.hp=boss.max*.01;
     }
     __goBase('res');
     const html=repHtml(S.last);
     verify(html.includes('最後の一撃')===(kind==='hp'),'cause');
     verify(html.includes('足場の崩落')===(kind==='fall'),'fall');
     verify(!S.pend||!deliveries(S.last).length,'pending news');
     verify(!repHtml(structuredClone(S.last)).includes('総ダメージ'),'old save');
   }
   verify(!('best' in S.last || 'loss' in S.last),'save format');
 };
 window.stores=()=>Object.fromEntries(deliveries(S.last).map(i=>[shopOf(i.id),i.id]));
 window.noClip=()=>[...document.querySelectorAll('.rsReport,.rsGood,.rsNews,#sList')].every(e=>e.scrollWidth<=e.clientWidth+1);
 runCase('hp');
}"""

def check(page, tag):
    def click(sel):
        page.locator(sel).first.evaluate('e=>e.click()')
    def snap(name):
        page.wait_for_timeout(650)
        page.screenshot(path=str(OUT/f'report-{tag}-{name}.png'),animations='disabled',timeout=90000)
        assert page.evaluate('noClip()'),name
    page.evaluate(SETUP)
    page.wait_for_timeout(600)
    assert page.locator('.rsNews').count()==0
    click('[data-a=last]')
    snap('detail')
    text=page.locator('#sList').inner_text()
    assert all(s in text for s in ['ハチ','大技','残りHP 3%','200','50%']),text
    click('[data-a=close]')
    click('[data-a=reward]')
    page.wait_for_timeout(650)
    click('[data-a=rpick][data-k=sand]')
    click('[data-a=rpick][data-k=wood]')
    click('[data-a=rkeep]')
    snap('lost')
    click('.rsNews')
    snap('news')
    assert page.locator('.rsGood[data-id=ironSpear]').count()==1
    assert page.locator('.rsGood[data-id=woodAxe]').count()==0
    click('.rsGood[data-id=ironSpear]')
    page.wait_for_timeout(600)
    assert page.locator('.sel[data-id=ironSpear]').count()
    assert page.evaluate('__SAVE.mats.sand===18 && !__SAVE.own.ironSpear')
    click('.bh .back')
    for kind in ['fall','quit']:
        page.evaluate('k=>runCase(k)',kind)
    page.evaluate("runCase('win')")
    snap('win')
    stores=page.evaluate('stores()')
    assert len(stores)==4,stores
    for item in stores.values():
        click('.rsNews')
        click(f'.rsGood[data-id={item}]')
        page.wait_for_timeout(600)
        assert page.locator(f'.sel[data-id={item}]').count(),item
        click('.bh .back')
    page.evaluate("""async()=>{
      const {tip}=await import('./game/hud.js');
      tip('前の冒険のヒント');
      __newRun(0,3); __ctx.paused=true; __step(8);
      verify(!document.querySelector('#note.on') && !document.getElementById('note').textContent,'old notice');
      verify(document.getElementById('tip').hidden,'old tip');
      const {dmgFoe}=await import('./game/proc.js');
      const {drawPractice}=await import('./game/practice.js');
      const c=__ctx;
      for(const e of c.practice.targets)for(let i=0;i<8;i++)dmgFoe(e,1234+i,{src:'ironSword',depth:0,noCrit:true});
      drawPractice(.05);
    }""")
    snap('practice')
    assert page.locator('.strawHits b:visible').count()==9
    assert page.evaluate('''()=>{
        const all=[...document.querySelectorAll('.strawHits b')].map(e=>e.getBoundingClientRect());
        return all.every((a,i)=>all.slice(i+1).every(b=>
          a.bottom<=b.top || b.bottom<=a.top || a.right<=b.left || b.right<=a.left));
    }''')
    # 自動攻撃が次のフレームで始まる前にリセット直後を検査する。
    page.evaluate('''()=>{
        __ctx.paused=false;
        document.querySelector('[data-test=reset]').click();
        verify(!document.querySelector('.strawHits b:not([hidden])'),'reset');
        document.querySelector('[data-test=exit]').click();
    }''')
    assert not page.locator('.strawHits b').count()
    page.evaluate("""async()=>{
      const {note}=await import('./game/hud.js');
      const icon=(await import('./game/icons.js')).iconURL('leaf');
      const text=()=>document.getElementById('note').textContent;
      note('素材×1',icon,2);note('素材×1',icon,3);verify(text()==='素材×5','same run');
      __newRun(0);note('素材×1',icon);verify(text()==='素材×1','next run');
    }""")
    print(tag,'OK',flush=True)

if __name__=='__main__':
    server=serve()
    OUT.mkdir(exist_ok=True)
    try:
        with sync_playwright() as pw:
            web='--web' in sys.argv
            br=launch(pw,web)
            for w,h in [(320,568),(390,844),(768,1024)]:
                page=br.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
                errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(f'http://127.0.0.1:{server.server_port}/index.html?dev=1',timeout=90000)
                page.wait_for_function('window.__boot',timeout=90000)
                check(page,('wk' if web else 'cr')+str(w))
                assert not errors,errors
                page.close()
            br.close()
    finally:
        server.shutdown()
