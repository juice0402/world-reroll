"""ローカルの部屋を起動して python3 tools/tutorialPair.py。QRと同じリンクから初出撃する。"""
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch
from pairAudit import API,lobby,tap

def check(br,url):
    a,b=[br.new_page(viewport={'width':390,'height':844},has_touch=True) for _ in range(2)]
    errors=[]
    for p in (a,b):
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(60000)
    a.goto(url+'&dev=1')
    a.wait_for_function('window.__boot && window.__link')
    a.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
    lobby(a)
    tap(a,'[data-a=pairMake]')
    code=a.locator('.pbig').inner_text().strip()
    b.goto(url+'&room='+code)
    b.wait_for_function('window.__boot')
    b.evaluate("""async()=>{
      window.c=(await import('/game/state.js')).ctx;
      c.stage.renderer.setPixelRatio(.4);
    }""")
    for _ in range(2):
        b.wait_for_timeout(700)
        b.locator('[data-a=firstGo]').tap()
    a.wait_for_selector('[data-a=pairGo]:not(.off)')
    tap(a,'[data-a=pairGo]')
    b.wait_for_function("window.c.pair && c.mode==='battle' && c.R.gauge>0")
    assert b.evaluate("!c.R.lesson && document.querySelector('#tip').hidden")
    b.evaluate("c.P.spT=0")
    b.wait_for_function('c.P.ready')
    assert b.evaluate("!c.paused && !document.querySelector('#firstSpecial')")
    a.evaluate('__ctx.R.gauge=1')
    b.wait_for_function("c.R.phase==='warn' && c.R.t>0 && !c.R.pick")
    assert not errors,errors
    print('OK 初回招待で合流・必殺で停止しない・未選択でも投票時間が進む')

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=launch(pw,False)
            check(br,f'http://127.0.0.1:{srv.server_port}/?api={API}')
            br.close()
    finally:
        srv.shutdown()
