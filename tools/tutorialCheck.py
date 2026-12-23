"""初回の実ボタンとスティック。python3 tools/tutorialCheck.py"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve, OUT
from soloField import launch

def check(br,url):
    errors=[]
    wide='--wide' in sys.argv
    p=br.new_page(viewport={'width':740,'height':360} if wide else {'width':390,'height':844},has_touch=True)
    p.on('pageerror',lambda e:(print(e,flush=True),errors.append(str(e))))
    ev=p.evaluate
    def wait(test):
        p.wait_for_function('()=>'+test,timeout=60000)
    def start(q=''):
        p.goto(url+q,timeout=90000)
        wait('window.__boot')
        print('boot',q,flush=True)
        ev("""async()=>{
          window.c=(await import('/game/state.js')).ctx;
          window.foes=(await import('/game/enemies.js')).foes;
          window.roll=await import('/game/roll.js');
          c.stage.renderer.setPixelRatio(.4);
        }""")
        p.wait_for_timeout(700)
        for _ in range(2):
            p.locator('[data-a=firstGo]').tap(timeout=15000)
            p.wait_for_timeout(650)
    start()
    wait("c.mode==='battle' && c.R.lesson?.waves?.length===2")
    ev("""()=>{for(let i=0;i<1500;i++)roll.updRoll(.05)}""")
    assert ev("!foes.length && !c.R.gauge && !c.R.t && !c.fest && c.P.spT===c.B.spCd")
    p.screenshot(path=str(OUT/'tutorial-move.png'))
    r=p.locator('#stick').bounding_box()
    x,y=r['x']+r['width']/2,r['y']+r['height']/2
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x+65,y)
    wait("foes.length>0 && c.P.moving")
    p.mouse.up()
    print('OK 移動まで待機・初動で出現',flush=True)
    ev("c.P.spT=0")
    wait("c.paused && !!document.querySelector('#firstSpecial')")
    snap=ev('[c.t,c.P.hp,c.R.gauge,c.R.t]')
    p.screenshot(path=str(OUT/'tutorial-special.png'))
    assert ev('''()=>{const b=document.querySelector('#firstSpecial span').getBoundingClientRect();
        return b.left>=0 && b.top>=0 && b.right<=innerWidth && b.bottom<=innerHeight}''')
    p.touchscreen.tap(16,200)
    p.wait_for_timeout(300)
    assert ev('[c.t,c.P.hp,c.R.gauge,c.R.t]')==snap
    p.locator('#pauseBtn').tap()
    p.locator('#pGo').tap()
    p.wait_for_timeout(350)
    assert ev('c.paused && c.P.spT===0')
    p.locator('#firstSpecial span' if wide else '#firstSpecial').tap()
    wait("!c.paused && c.REP.fires[c.B.special]===1")
    ev("c.P.spT=0")
    wait("c.P.ready && !c.paused")
    assert not p.locator('#firstSpecial').count()
    print('OK 必殺の停止・メニュー復帰・タップ発動・2回目',flush=True)
    ev("c.R.gauge=1")
    wait("c.R.phase==='warn'")
    p.wait_for_timeout(1050)
    ev("()=>{for(let i=0;i<300;i++)roll.updRoll(.05)}")
    assert ev("c.R.t===0 && !c.R.pick")
    p.screenshot(path=str(OUT/'tutorial-choice.png'))
    p.locator('#signs .sign').first.tap()
    wait("c.R.t>0 && c.R.pick && !c.R.lesson")
    assert ev("c.R.phase==='warn' && c.R.t<c.R.warn")
    ev("""()=>{roll.openWarn(0,7,c.R.cands,c.R.rares);roll.updRoll(.5)}""")
    assert ev("c.R.t>=.5 && !c.R.pick")
    print('OK リロールの選択待ち・選択後の時計・2回目',flush=True)
    p.reload(timeout=90000)
    wait("window.__boot && document.querySelector('#base').dataset.p==='home'")
    p.wait_for_timeout(800)
    for sel in ['[data-p=go]','[data-p=diff]','[data-a=solo]']:
        p.locator(sel).first.tap(timeout=15000)
        p.wait_for_timeout(700)
    assert ev("""async()=>{
      const {ctx:c}=await import('/game/state.js');
      return c.mode==='battle' && !c.R.lesson && (await import('/game/enemies.js')).foes.length>0;
    }""")
    print('OK 保存済みソロ',flush=True)
    ev('localStorage.clear()')
    start('?room=ABCDE&api=http://127.0.0.1:8799')
    assert ev("c.mode==='base' && !c.R?.lesson && !document.querySelector('#firstSpecial')")
    print('OK 初回招待でソロに入らない',flush=True)
    assert not errors,errors
    p.close()

if __name__=='__main__':
    srv=serve()
    OUT.mkdir(exist_ok=True)
    try:
        with sync_playwright() as pw:
            br=launch(pw,False)
            check(br,f'http://127.0.0.1:{srv.server_port}/')
            br.close()
    finally:
        srv.shutdown()
