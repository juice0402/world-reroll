"""ローカルのペア部屋で招待、救済の続き、ホスト交代、再合流を確認。"""
from playwright.sync_api import sync_playwright
import sys

url = 'http://127.0.0.1:8799/?dev=1'


def load(p, suffix=''):
    p.goto(url + suffix)
    p.wait_for_function('window.__boot && window.__link')
    p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    p.wait_for_timeout(850)


def tap(p, selector):
    p.locator(selector).first.evaluate('el=>el.click()')


with sync_playwright() as pw:
    br = pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else pw.chromium.launch(
        args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    errors = []
    a, b = [br.new_page(viewport=dict(width=390, height=844), has_touch=True) for _ in range(2)]
    for p in (a, b):
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.set_default_timeout(45000)
        load(p)
    tap(a, '[data-p=go]')
    tap(a, '[data-p=pair]')
    tap(a, '[data-a=pairMake]')
    code = a.inner_text('.pbig')
    invite = '&room=' + code
    b.evaluate('''async()=>{
      __newRun(0); __ctx.R.roll=4; __ctx.bag={leaf:6}; __endRun();
    }''')
    load(b, invite)
    print('招待を開いた時', b.evaluate('[base.dataset.p, __SAVE.pend?.bag.leaf, __link.s.you]'))
    assert b.is_visible('[data-a=rkeep]') and 'room=' in b.url and not b.evaluate('__link.inRoom()')
    tap(b, '[data-a=rpick][data-k=leaf]')
    tap(b, '[data-a=rkeep]')
    a.wait_for_selector('[data-a=pairGo]:not(.off)')
    assert 'room=' not in b.url and b.evaluate('!__SAVE.pend && __SAVE.mats.leaf>=6')
    print('素材確定後に同じ招待から合流 OK')
    tap(a, '[data-a=pairLeave]')
    b.wait_for_function('__link.isHost() && !__link.mate()')
    b.wait_for_selector('.pqr')
    a.wait_for_selector('#pcode')
    a.fill('#pcode', code)
    tap(a, '[data-a=pairJoin]')
    b.wait_for_selector('[data-a=pairGo]:not(.off)')
    assert a.evaluate('!__link.isHost() && __link.s.you===0')
    print('ホスト退出 → 相手がホスト → 元ホストがゲストで再合流 OK')
    b.wait_for_timeout(700)  # 素材確定直後の連打防止が終わってから出撃
    tap(b, '[data-a=pairGo]')
    for p in (a, b):
        p.wait_for_function('__ctx.pair && __link.cur()===1 && __mate()?.g.visible')
    for p in (b, a):
        p.evaluate('__link.kick()')
        p.wait_for_function('__link.s.on && __link.mate()?.on && __mate()?.g.visible')
        assert p.evaluate('__link.cur()===1 && __ctx.pair')
    assert a.evaluate('__ctx.R.base') == b.evaluate('__ctx.R.base')
    print('交代後の出撃・両側の再接続 OK')
    for p in (a,b):
        p.evaluate('__endRun()')
    b.wait_for_function('__link.s.phase==="lobby"')
    assert not errors, errors
    br.close()
