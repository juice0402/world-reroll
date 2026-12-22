"""ローカル版の2画面で帰還・再出撃を確認。python3 tools/pairHome.py [--webkit]"""
import sys
from playwright.sync_api import sync_playwright


def open_player(browser, errors):
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.set_default_timeout(45000)
    page.goto('http://127.0.0.1:8799/?dev=1')
    page.wait_for_function('window.__boot')
    page.wait_for_timeout(600)
    page.evaluate('__ctx.stage.renderer.setPixelRatio(.35); __tune.spawnPerSec=0; __tune.enemyDmg=0')
    assert not page.is_visible('#pairHome')
    page.click('[data-a=nav][data-p=go]')
    page.click('[data-a=nav][data-p=pair]')
    return page


def depart(a, b):
    a.click('[data-a=pairGo]:not(.off)')
    for page in (a, b):
        page.wait_for_function("__ctx.mode==='battle' && __ctx.pair")
        page.evaluate('__ctx.P.hp=__ctx.P.max=99999')
    run = a.evaluate('__link.cur()')
    assert run and run == b.evaluate('__link.cur()')
    print('ペア出撃', run)
    return run


def finish(page, rescue=False):
    page.click('#pauseBtn')
    page.evaluate('__ctx.bag={leaf:3}; __ctx.R.roll=4' if rescue else '__ctx.bag={}')
    page.click('#pQuit')
    page.wait_for_timeout(700)
    page.click('#pQuit')
    page.wait_for_timeout(600)  # 画面切り替え時の連打防止
    if rescue:
        page.click('[data-a=reward]')
        page.wait_for_timeout(700)
        page.wait_for_selector('[data-a=rkeep]')
        assert not page.is_visible('#pairResume')
        page.click('[data-a=rpick][data-k=leaf]')
        page.click('[data-a=rkeep]')
    page.wait_for_selector('#pairHome' if rescue else '#pairResume')
    page.wait_for_timeout(600)
    assert not page.is_visible('[data-a=solo]')


with sync_playwright() as pw:
    br = pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else pw.chromium.launch(
        args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    errors = []
    a, b = [open_player(br, errors) for _ in range(2)]
    a.click('[data-a=pairMake]')
    code = a.inner_text('.pbig').strip()
    b.fill('#pcode', code)
    b.click('[data-a=pairJoin]')
    first = depart(a, b)
    finish(a, True)
    a.wait_for_selector('#pairHome:has-text("相手は冒険中")')
    assert b.evaluate("__ctx.mode==='battle' && __link.cur()") == first
    for width, height in [(320, 568), (390, 844)]:
        a.set_viewport_size(dict(width=width, height=height))
        a.wait_for_function("""()=>{const el=document.querySelector('#pairHome');
            return el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().top>=0 &&
            document.querySelector('.go').getBoundingClientRect().bottom<=innerHeight+1}""", timeout=10000)
    finish(b)
    a.wait_for_selector('#pairHome:has-text("ペア継続中")')
    b.click('#pairResume')
    b.wait_for_timeout(600)
    a.wait_for_selector('#pairHome:has-text("相手が待機中")')
    assert not b.evaluate('__link.mate().ready')
    b.click('.bh [data-a=back]')
    b.click('#pairHome')
    a.click('#pairHome')
    assert all(p.inner_text('.pbig').strip() == code for p in (a, b))
    assert depart(a, b) > first
    finish(b)
    b.click('#pairResume')
    b.wait_for_timeout(600)
    b.click('[data-a=pairLeave]')
    b.wait_for_selector('[data-a=pairMake]')
    assert not b.evaluate('__link.inRoom()')
    b.click('.bh [data-a=back]')
    assert not b.is_visible('#pairHome')
    b.evaluate('__newRun(0)')
    b.wait_for_function("__ctx.mode==='battle' && !__ctx.pair")
    b.evaluate('__ctx.bag={}; __endRun()')
    b.wait_for_selector('[data-a=solo]')
    assert not b.is_visible('#pairResume')
    assert not errors, errors
    print('先行帰還・素材救済・拠点・同じ部屋で再出撃・明示退出 OK')
    br.close()
