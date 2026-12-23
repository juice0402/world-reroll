"""手元の Wrangler と別セーブの2画面で、冒険が意図せず切り替わらないかを調べる。
python3 tools/pairAudit.py [--webkit]（起動方法は docs/pairAudit.md）
"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve

API = 'http://127.0.0.1:8799'
failed = []


def check(name, ok, detail):
    print('OK' if ok else '要確認', name, detail, flush=True)
    if not ok:
        failed.append(name)


def tap(page, selector):
    page.wait_for_selector(selector, state='visible')
    if selector in ('[data-a=reward]', '[data-a=home]', '[data-p=go]', '[data-a=rpick][data-k=leaf]'):
        page.wait_for_timeout(650)  # 画面切替直後の連打防止を待つ
    page.eval_on_selector(selector, 'el => el.click()')


def lobby(p):
    tap(p, '[data-p=go]')
    tap(p, '[data-p=pair]')


def room(a, b):
    lobby(a)
    lobby(b)
    tap(a, '[data-a=pairMake]')
    a.wait_for_selector('.pbig')
    b.fill('#pcode', a.inner_text('.pbig').strip())
    tap(b, '[data-a=pairJoin]')
    for p in (a, b):
        p.wait_for_function('__link.s.on && __link.mate()?.on')


def audit(br, url):
    errors = []
    a, b = [br.new_page(viewport={'width': 390, 'height': 844}, has_touch=True) for _ in range(2)]
    for p in (a, b):
        p.set_default_timeout(45000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(url)
        p.wait_for_function('window.__boot && window.__link')
    print('2画面起動', flush=True)
    room(a, b)
    # 部屋の「もどる」からソロを選ぶ。未精算の袋を判別するため素材を固定。
    tap(b, '.bh [data-a=back]')
    tap(b, '[data-p=diff]')
    tap(b, '[data-a=solo]')
    b.wait_for_function('__ctx.mode==="battle" && !__ctx.pair')
    b.evaluate('__ctx.bag.leaf=17; window.oldBag=__ctx.bag')
    # #105：相手が待つ画面にいない間は、出撃ボタンが押せず、押しても部屋は出撃しない。
    a.wait_for_function('!__link.mate()?.ready')
    a.wait_for_selector('[data-a=pairGo].off')
    tap(a, '[data-a=pairGo]')
    b.wait_for_timeout(1200)
    room_state = a.evaluate('[__link.s.phase, __link.s.run, __ctx.mode]')
    check('待っていない相手がいる間は出撃しない', room_state == ['lobby', 0, 'base'], room_state)
    state = b.evaluate('[__ctx.pair, __ctx.bag===oldBag, __ctx.bag.leaf]')
    check('ソロ続行と袋の維持', not state[0] and state[1], state)

    # もう一度、2人ともロビーから開始。両方の画面で座席・冒険番号を確認。
    for p in (a, b):
        p.evaluate('__link.leave()')
        p.reload()
        p.wait_for_function('window.__boot && window.__link')
    room(a, b)
    tap(a, '[data-a=pairGo]')
    for p in (a, b):
        p.wait_for_function('__ctx.pair && __link.s.run===1 && __mate()?.g.visible')
    seeds = [p.evaluate('__ctx.R.base') for p in (a, b)]
    check('同じ島', seeds[0] == seeds[1] and seeds[0] > 0, seeds)
    for p in (a, b):
        before = p.evaluate('[__link.s.you,__link.s.run,__ctx.R.base]')
        p.evaluate('__link.kick()')
        p.wait_for_function('__link.s.on && __link.mate()?.on')
        after = p.evaluate('[__link.s.you,__link.s.run,__ctx.R.base]')
        check('再接続', before == after, [before, after])

    # ホストが先に帰還し、ゲストがまだ戦っている間に再出撃する。
    b.evaluate('window.oldBag=__ctx.bag; __ctx.bag.leaf=17')
    a.evaluate('__endRun()')   # ひとりで やめる（帰還は p21 から 2人で 帰る）
    b.wait_for_function('__link.mate().run===0')  # #105：ホストの帰還は届くが、ゲストが冒険中の間は部屋はロビーに戻らない
    check('片方が冒険中の間は部屋も冒険中', b.evaluate('__link.s.phase') == 'run', b.evaluate('[__link.s.phase,__link.cur()]'))
    if a.locator("[data-a=reward]").is_visible(): tap(a, "[data-a=reward]")
    tap(a, '[data-a=home]')
    lobby(a)
    if a.evaluate('!!document.querySelector("[data-a=pairGo]:not(.off)")'):
        tap(a, '[data-a=pairGo]')
    b.wait_for_timeout(1500)
    state = b.evaluate('[__ctx.mode,__ctx.bag===oldBag,__ctx.bag.leaf,__link.s.run]')
    check('相手の再出撃で戦闘中の袋を失わない', state[1], state)

    # 救済選択中に次の出撃が来た後、ソロを選んだ場合の種とモード。
    b.evaluate('__ctx.R.roll=__ctx.R.start+3; __ctx.bag={leaf:7}; __endRun()')
    tap(b, '[data-a=reward]')
    b.wait_for_selector('[data-a=rkeep]')
    old = b.evaluate('__SAVE.mats.leaf||0')
    a.evaluate('if (__ctx.mode==="battle") __endRun()')
    b.wait_for_function('__link.s.phase==="lobby"')
    if a.locator('[data-a=reward]').is_visible(): tap(a, '[data-a=reward]')
    if a.locator('[data-a=home]').is_visible():
        tap(a, '[data-a=home]')
        lobby(a)
    if a.evaluate('!!document.querySelector("[data-a=pairGo]:not(.off)")'):
        tap(a, '[data-a=pairGo]')
    b.wait_for_timeout(1200)
    check('救済待ちで出撃予約を残さない', not b.evaluate('!!__ctx.pairSeed'),
          b.evaluate('[__ctx.mode,__ctx.pairSeed,__link.s.phase]'))
    tap(b, '[data-a=rpick][data-k=leaf]')
    tap(b, '[data-a=rkeep]')
    b.wait_for_selector('[data-p=go]')
    delta = b.evaluate('__SAVE.mats.leaf') - old
    check('救済の入庫は1回', delta == 7, delta)
    b.wait_for_timeout(600)
    tap(b, '[data-p=go]')
    tap(b, '[data-p=diff]')
    tap(b, '[data-a=solo]')
    b.wait_for_function('__ctx.mode==="battle"')
    check('救済後のソロ', not b.evaluate('__ctx.pair'), b.evaluate('[__ctx.pair,__ctx.R.base,__link.s.seed]'))
    check('画面例外なし', not errors, errors)
    for p in (a, b):
        p.evaluate('__link.leave()')
        p.close()


if __name__ == '__main__':
    server = serve()
    try:
        with sync_playwright() as pw:
            br = (pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv
                  else pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']))
            audit(br, f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        server.shutdown()
    if failed:
        sys.exit(f'要確認 {len(failed)}件')
