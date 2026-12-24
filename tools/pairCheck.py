"""ペアの 部屋：2つの 画面で 作る → 入る → 出撃 → おたがいの ペンギンが 見える → 切れて もどる。
先に 手元の サーバーを 動かす：cd server && npm i && npm run public && npm run dev
  python3 tools/pairCheck.py [http://127.0.0.1:8799]"""
from pairNav import to_pair
import sys
from playwright.sync_api import sync_playwright
from shot import OUT

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8799'

def open_page(br, errors):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + '/?dev=1'); page.wait_for_function('window.__boot'); page.wait_for_timeout(600)
    to_pair(page)
    return page

def fits(page):
    page.wait_for_timeout(450)   # 出る 動きの とちゅうで 測らない（出撃の 金の ボタンは 光の 帯が 動くので、中の 字だけ 見る）
    page.evaluate("""()=>{const b=document.querySelector('#base');
      if(b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)throw Error('overflow');
      for(const e of b.querySelectorAll('.pnl.pair button:not(.go),.pnl.pair .go span,.pnl.pair b,.pnl.pair small,.pnl.pair p,.pseat'))if(e.scrollWidth>e.clientWidth+1)throw Error('はみ出し：'+e.textContent);}""")

with sync_playwright() as p:
    br = p.chromium.launch(); errors = []
    a, b = open_page(br, errors), open_page(br, errors)
    fits(a); a.screenshot(path=str(OUT / 'pair-1-menu.png'))
    # 部屋の 知らせで 描き直しても、入力中の コードと カーソルが のこる（pairPage.js の redraw）
    NOTICE = "window.__link.s.err=window.__link.s.err?'':'net';window.__link.onChange(window.__link.s)"
    b.click('#pcode'); b.keyboard.type('ab'); b.evaluate(NOTICE); b.keyboard.type('c')
    assert b.evaluate("[document.getElementById('pcode').value,document.activeElement.id,!!document.querySelector('.perr')]") == ['ABC', 'pcode', True]
    # コードの 欄は 英数字だけ：全角は 半角に・かなは 外す・5文字まで（pairPage.js の codeText・tidyCode）
    b.fill('#pcode', ''); b.keyboard.insert_text('ｋｍ７いぬ'); b.keyboard.type('pq9'); assert b.input_value('#pcode') == 'KM7PQ'
    assert b.get_attribute('#pcode', 'inputmode') == 'email'
    b.evaluate(NOTICE)
    # まちがった コード
    b.fill('#pcode', 'ZZ'); b.click('[data-a=pairJoin]'); assert b.locator('.proom').count() == 0
    b.fill('#pcode', 'ZZZZZ'); b.click('[data-a=pairJoin]'); b.wait_for_selector('.perr'); fits(b)
    # 作る → 入る
    # マウスで 押して いる 間に 知らせが 来ても、タップが 消えない（pressGuard.js＝はなすまで 描き直しを 待つ）
    box = a.locator('[data-a=pairMake]').bounding_box(); a.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    a.mouse.down(); a.evaluate(NOTICE); assert a.locator('.perr').count() == 0; a.wait_for_timeout(50); a.mouse.up()
    a.wait_for_selector('.pbig'); code = a.inner_text('.pbig').strip(); assert len(code) == 5, code
    assert 'off' in a.get_attribute('[data-a=pairGo]', 'class')   # 1人では 出撃できない
    b.fill('#pcode', code.lower()); b.click('[data-a=pairJoin]'); b.wait_for_selector('.pbig')
    a.wait_for_function("document.querySelectorAll('.pseat.on').length===2"); b.wait_for_function("document.querySelectorAll('.pseat.on').length===2")
    assert b.locator('[data-a=pairGo]').count() == 0   # ゲストに 出撃ボタンは ない
    a.wait_for_selector('[data-a=pairGo]:not(.off)')
    fits(a); fits(b); a.screenshot(path=str(OUT / 'pair-2-host.png')); b.screenshot(path=str(OUT / 'pair-3-guest.png'))
    # 相手が 待つ 画面を はなれたら 出撃できない（もどったら できる）
    b.click('.bh [data-a=back]'); a.wait_for_selector('[data-a=pairGo].off'); fits(a); a.screenshot(path=str(OUT / 'pair-2b-busy.png'))
    a.evaluate("document.querySelector('[data-a=pairGo]').click()"); a.wait_for_timeout(500); assert a.evaluate("window.__link.s.phase") == 'lobby'
    b.click('[data-a=nav][data-p=pair]'); a.wait_for_selector('[data-a=pairGo]:not(.off)')
    # 出撃：同じ シード・同じ 島
    a.click('[data-a=pairGo]')
    for pg in (a, b): pg.wait_for_function("window.__ctx.mode==='battle'&&window.__ctx.pair")
    seed = [pg.evaluate("window.__ctx.R.base") for pg in (a, b)]
    assert seed[0] == seed[1] and seed[0] > 0, seed
    # おたがいの 姿：ホストを 動かして、ゲストの 画面の 相手が そこへ 来る
    a.evaluate("window.__ctx.P.pos.x+=2.5"); pa = a.evaluate("[window.__ctx.P.pos.x,window.__ctx.P.pos.z]")
    b.wait_for_function("(p)=>{const m=window.__mate&&window.__mate();return m&&m.g.visible&&Math.hypot(m.g.position.x-p[0],m.g.position.z-p[1])<.3}", arg=pa)
    a.wait_for_function("()=>{const m=window.__mate&&window.__mate();return m&&m.g.visible}")
    a.wait_for_timeout(500); a.screenshot(path=str(OUT / 'pair-4-run-host.png')); b.screenshot(path=str(OUT / 'pair-5-run-guest.png'))
    # 切れる → 相手が かくれる → もどる
    b.context.set_offline(True); b.evaluate("window.__link.kick()")
    a.wait_for_function("()=>{const m=window.__mate();return m&&!m.g.visible}", timeout=15000)
    b.context.set_offline(False); b.evaluate("dispatchEvent(new Event('online'))")
    a.wait_for_function("()=>{const m=window.__mate();return m&&m.g.visible}", timeout=20000)
    # ホストが 冒険を 終える → ゲストが 冒険中の 間は 部屋も 冒険中 → ゲストも 終えたら ロビーへ
    a.evaluate("window.__ctx.P.hp=0;window.__endRun&&window.__endRun()")
    b.wait_for_function("window.__link.mate().run===0", timeout=15000); assert b.evaluate("window.__link.s.phase") == 'run'
    b.evaluate("window.__endRun()")
    for pg in (a, b): pg.wait_for_function("window.__link.s.phase==='lobby'", timeout=15000)
    assert not errors, errors
    print('OK ペアの 部屋', code, 'seed', seed[0]); br.close()
