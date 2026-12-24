"""ペアの 招待（QR・リンク）：部屋を 作ると QR が 出て、その 住所（?room=コード）を 開くと 同じ 部屋に 入る。
  1 部屋を 作る → QR は「この ページの 住所＋?room=コード」・相手が 来たら 消える
  2 住所を 開いた 人は ペアの ページへ 行って 同じ 部屋に 入る・住所から room が 消える（読み直しても 入り直さない）→ 2人で 出撃できる
  3 はじめての 人：武器と スキルを えらんだ あと、はじめの ソロへ 行かずに 部屋へ
  4 ない 部屋の コード → ペアの ページに「見つからない」・形の ちがう コードは 何も しない
先に 手元の サーバーを 動かす：cd server && npm i && npm run public && npm run dev
  python3 tools/pairQr.py [http://127.0.0.1:8799] [--webkit]"""
import sys
from playwright.sync_api import sync_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:8799')

def page_of(br, errors, tag, url):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
    page.goto(url); page.wait_for_function('window.__boot'); page.wait_for_timeout(500)
    return page

def make_room(br, errors):
    a = page_of(br, errors, 'A', BASE + '/?dev=1')
    a.click('[data-a=nav][data-p=go]'); a.click('[data-a=nav][data-p=pair]')
    a.click('[data-a=pairMake]'); a.wait_for_selector('.pbig')
    return a, a.inner_text('.pbig').strip()

with sync_playwright() as p:
    br = p.webkit.launch(executable_path=p.webkit.executable_path) if '--webkit' in sys.argv else p.chromium.launch()
    errors = []
    try:
        print('  1 QR が 出る', flush=True)
        a, code = make_room(br, errors); assert len(code) == 5, code
        a.wait_for_selector('.pqr svg')
        url = BASE + '/?room=' + code
        want = a.evaluate("async(u)=>(await import('/game/qr.js')).qrSvg(u)", url)
        got = a.evaluate("()=>document.querySelector('.pqr').innerHTML")
        norm = "s=>{const d=document.createElement('div');d.innerHTML=s;return d.querySelector('path').getAttribute('d')}"
        assert want and a.evaluate(norm, want) == a.evaluate(norm, got), 'QR の 中身が「この ページの 住所＋?room=コード」で ない'
        box = a.evaluate("()=>{const r=document.querySelector('.pqr').getBoundingClientRect();return [r.width,r.height,r.left,r.right,innerWidth]}")
        assert box[0] >= 110 and abs(box[0] - box[1]) < 1 and box[2] >= 0 and box[3] <= box[4], ('QR の 大きさ', box)

        print('  2 住所を 開いて 入る', flush=True)
        b = page_of(br, errors, 'B', BASE + '/?dev=1&room=' + code.lower())
        b.wait_for_selector('.pbig'); assert b.inner_text('.pbig').strip() == code
        assert 'room=' not in b.url and 'dev=1' in b.url, b.url
        a.wait_for_selector('[data-a=pairGo]:not(.off)'); assert a.locator('.pqr').count() == 0, '相手が 来たのに QR が のこって いる'
        assert b.locator('.pqr').count() == 0
        b.reload(); b.wait_for_function('window.__boot'); b.wait_for_timeout(1200)
        assert b.locator('.pbig').count() == 0, '読み直しで 入り直した'
        b.goto(BASE + '/?dev=1&room=' + code); b.wait_for_function('window.__boot'); b.wait_for_selector('.pbig')
        a.wait_for_selector('[data-a=pairGo]:not(.off)'); a.click('[data-a=pairGo]')
        for pg in (a, b): pg.wait_for_function("window.__ctx.mode==='battle'&&window.__ctx.pair")
        for pg in (a, b): pg.evaluate("window.__endRun()")
        for pg in (a, b): pg.context.close()   # もう 使わない ページは 閉じる（開いた ままだと、あとの ページが おそく なって 待ち時間を こえる ことが ある）

        print('  3 はじめての 人', flush=True)
        a, code = make_room(br, errors)
        c = page_of(br, errors, 'C', BASE + '/?room=' + code)   # セーブなし・dev なし → 武器えらびから
        c.wait_for_selector('#base[data-p=starter]'); c.wait_for_timeout(900)
        assert c.locator('.pbig').count() == 0 and 'room=' in c.url, 'えらぶ 前に 入った'
        c.wait_for_timeout(500); c.locator('[data-a=firstGo]').tap(); c.wait_for_timeout(600); c.locator('[data-a=firstGo]').tap()
        c.wait_for_selector('.pbig'); assert c.inner_text('.pbig').strip() == code
        assert c.evaluate("async()=>(await import('/game/state.js')).ctx.mode") == 'base', 'はじめの ソロへ 出て しまった'
        assert 'room=' not in c.url
        a.wait_for_selector('[data-a=pairGo]:not(.off)')
        c.reload(); c.wait_for_function('window.__boot'); c.wait_for_selector('#base[data-p=home]')   # えらんだ 物は 残って いる（もう 武器えらびは 出ない）
        c.context.close()

        a.evaluate('__link.leave()')
        a.wait_for_function('!__link.s.on')
        stale=page_of(br,errors,'退出後',BASE+'/?dev=1&room='+code)
        stale.wait_for_selector('.perr')
        assert stale.evaluate("__link.s.err==='none' && !__link.s.on")
        print('  4 ない 部屋・形の ちがう コード', flush=True)
        d = page_of(br, errors, 'D', BASE + '/?dev=1&room=ZZZZZ')
        d.wait_for_selector('.perr'); assert d.locator('.pbig').count() == 0 and d.locator('[data-a=pairMake]').count() == 1
        e = page_of(br, errors, 'E', BASE + '/?dev=1&room=<b>x'); e.wait_for_timeout(1200)
        assert e.locator('#base[data-p=home]').count() == 1 and e.locator('.perr').count() == 0
        assert not errors, errors
        print('OK ペアの 招待（QR・リンク）：', code); br.close()
    except Exception:
        print('ページの エラー：', errors); raise
