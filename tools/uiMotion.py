"""ホームから出撃・復帰までの演出と、軽減設定を実際のDOMで確かめる。"""
from playwright.sync_api import sync_playwright
from shot import serve


def check(page, port):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{port}/index.html?scene=home&dev=1')
    page.wait_for_function('window.__boot && window.__ctx')
    page.wait_for_timeout(900)
    page.evaluate("""() => {
      const el = s => document.querySelector(s);
      const tap = s => el(s).dispatchEvent(new MouseEvent('click',{detail:1,bubbles:true}));
      function check(ok,msg) { if (!ok) throw Error(msg); }
      check(el('.go .sweep'), 'home');
      tap('.hb[data-p=gear]');
      check(el('.uiFx .echo') && el('#bTitle').getAnimations().length, 'gear');
      tap('.back');
      check(el('.logo svg').getAnimations().length, 'back');
      tap('.go');
      tap('.mode[data-p=diff]');
      tap('.drw[data-n="0"]');
      check(el('.drw.sel').getAnimations().length && !el('.pnl').getAnimations().length, 'selection');
      tap('[data-a=solo]');
      check(__ctx.mode === 'battle' && document.querySelectorAll('.uiFx .wing').length === 2, 'start');
      tap('#pauseBtn');
      check(__ctx.paused && el('#pGo').getAnimations().length, 'pause');
      tap('#pGo');
      check(!__ctx.paused, 'resume');
    }""")
    page.wait_for_function("!document.querySelector('.uiFx')")
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_selector('#app.uiQuiet')
    page.evaluate("__goBase('home')")
    page.wait_for_timeout(800)
    assert page.locator('.sweep,.uiFx').count() == 0
    page.emulate_media(reduced_motion='no-preference')
    page.wait_for_selector('#app:not(.uiQuiet)')
    page.locator('.tr[data-p=set]').click()
    page.locator('[data-a=opt][data-k=lite]').click()
    page.wait_for_selector('#app.uiQuiet')
    page.locator('.back').click()
    page.wait_for_selector('#base[data-p=home] .hb:visible')
    assert page.locator('.sweep,.uiFx').count() == 0
    assert not errors, errors
    print('OK home → gear → home → solo → pause → resume / OS・ゲーム内の軽減')


if __name__ == '__main__':
    server = serve()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        check(browser.new_page(viewport={'width': 390, 'height': 844}), server.server_port)
        browser.close()
    server.shutdown()
