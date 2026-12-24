"""持ち帰りの未選択・再選択・枠の余り・再読み込みをローカルで確認。"""
from playwright.sync_api import sync_playwright
from shot import serve
import sys

def check(pg):
    pg.wait_for_function('window.__ctx && window.__boot',timeout=90000)
    pg.add_style_tag(content='#devInfo,#tuneBtn{display:none!important}')
    pg.evaluate("""()=>{
      __ctx.stage.renderer.setPixelRatio(.5);__newRun();
      __ctx.R.roll=10;__ctx.bag={leaf:7,wood:4,sand:3,prism:2,frost:1};
      __goBase('res')
    }""")
    pg.wait_for_timeout(850)
    assert not pg.locator('.mtiles').count()
    pg.click('[data-a=reward]')
    pg.wait_for_timeout(950)
    keep=pg.locator('[data-a=rkeep]')
    leaf=pg.locator('[data-a=rpick][data-k=leaf]')
    assert keep.is_disabled()
    assert pg.evaluate("""async()=>{
      const b=await import('/game/build.js');
      for(let i=0;i<10;i++)document.querySelector('[data-a=rkeep]').click();
      return !b.saveRescue([])&&!!__SAVE.pend
    }""")
    for w,h in [(320,568),(1024,768),(390,844)]:
        pg.set_viewport_size({'width':w,'height':h})
        pg.wait_for_timeout(300)
        assert pg.evaluate("base.scrollWidth<=innerWidth+1 && document.querySelector('.mtiles').scrollWidth<=innerWidth")
    leaf.click()
    assert keep.is_enabled() and keep.inner_text()=='持ち帰る'
    assert '1 / 2種類' in pg.locator('.choosing [role=status]').inner_text()
    assert not pg.locator('.choosing p,.rsNotices').count()
    if '--shot' in sys.argv: pg.screenshot(path='/tmp/rescuepick.png')
    pg.wait_for_timeout(450)   # 同じ 札を すぐ 押し直すと 連打の 守り（TUNE.mashGap）に 当たる＝速い 機械で 落ちた（12/24 自動の 点検）
    leaf.click()
    assert keep.is_disabled()
    pg.reload()
    pg.wait_for_function('window.__boot && window.__ctx')
    pg.wait_for_timeout(800)
    assert keep.is_disabled() and pg.evaluate("base.dataset.p==='res'")
    leaf.click()
    keep.click()
    assert keep.inner_text()=='この選択で確定' and pg.evaluate('!!__SAVE.pend')
    pg.locator('[data-a=rpick][data-k=wood]').click()
    assert '2 / 2種類' in pg.locator('.choosing [role=status]').inner_text()
    keep.click()
    assert pg.evaluate("!__SAVE.pend && __SAVE.last.got===11 && __SAVE.last.lost.prism===2")
    pg.evaluate("""()=>{
      __newRun();__ctx.R.roll=10;__ctx.bag={leaf:3,wood:5,sand:6};
      __goBase('res')
    }""")
    pg.wait_for_timeout(800)
    pg.click('[data-a=reward]')
    pg.wait_for_timeout(650)
    leaf.click()
    keep.click()
    pg.wait_for_timeout(700)
    keep.click()
    assert pg.evaluate("!__SAVE.pend && __SAVE.last.got===3 && __SAVE.last.lost.wood===5")
    assert pg.evaluate("base.dataset.p==='home'")
    for ok in [False,True]:
        pg.evaluate("ok=>{__newRun();__ctx.bag={};if(ok)__ctx.onReturn();else __goBase('res')}",ok)
        pg.wait_for_timeout(700)
        assert not pg.locator('[data-a=reward],.mtiles').count()
        pg.click('[data-a=home]')
        assert pg.evaluate("base.dataset.p==='home'")
    pg.evaluate("__newRun();__ctx.R.roll=10;__ctx.bag={leaf:0};__goBase('res')")
    pg.wait_for_timeout(700)
    assert not pg.locator('[data-a=reward],.mtiles').count()
    pg.click('[data-a=rkeep]')
    assert pg.evaluate("base.dataset.p==='home' && !__SAVE.pend")
    old=pg.evaluate("__SAVE.mats.leaf||0")
    pg.evaluate("()=>{__newRun();__ctx.R.roll=12;__ctx.kills=__ctx.REP.kills=316;__ctx.bag={leaf:8,wood:6,sand:4,prism:2,frost:5,starShard:1};__ctx.onReturn()}")
    pg.wait_for_timeout(1300)
    if '--shot' in sys.argv: pg.screenshot(path='/tmp/win.png')
    pg.click('[data-a=reward]')
    pg.wait_for_timeout(1300)
    if '--shot' in sys.argv: pg.screenshot(path='/tmp/reward.png')
    assert pg.locator('.loot .mt2').count()==6
    pg.click('[data-a=home]')
    assert pg.evaluate("__SAVE.mats.leaf") == old+8
    print('OK 空・全回収・ 未選択・解除・再起動・枠の余り・2種類確定')

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=br.new_page(viewport={'width':390,'height':844},has_touch=True)
        errors=[]
        pg.on('pageerror',lambda err: errors.append(str(err)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/?dev=1')
        check(pg)
        assert not errors,errors
        br.close()
    srv.shutdown()
