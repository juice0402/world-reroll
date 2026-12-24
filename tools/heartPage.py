"""ハート（game/hearts.js・pairPage.js の 帯・数は game/data/heart.js）：ペアの 出撃だけに かかる・0 の 間は 作れない・受けない・動画で 全回復
  1 帯：まんたん 3こ・動画の ボタンは アプリの 橋（APP_AD_REWARD）が ある ときだけ
  2 0 の とき：のこりの 時間が 出る・部屋を 作れない
  3 動画：用意が できるまで 押せない・続けて 押しても 1本・見終わったら 全回復・とちゅうで 閉じたら もどらない
  4 部屋：相手の ハートが 0 の 間は 出撃できない・もどったら できる
  5 へる：ペアの 冒険が たおれた まま 終わると 1こ・生きて いて 終了は へらない・拠点で ひとこと
?dev=1 では ハートを かけない（ほかの 点検の ため）ので、ここだけ ?dev=1&heart=1 で 開く
  python3 tools/heartPage.py [http://127.0.0.1:8799]"""
from pairNav import to_pair, make_room, join_room, depart, tap
import sys
from playwright.sync_api import sync_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:8799')
N = "Number(document.getElementById('hbar')?.dataset.n ?? -1)"
FULL = "(JSON.parse(localStorage.getItem('world-reroll.heart.v1')||'{}').full||0)"
BRIDGE = """kind=>{window.__ads=0;window.APP_AD_READY=false;
  window.APP_AD_REWARD=()=>{window.__ads++;dispatchEvent(new Event('app-ad-open'));
    return new Promise(r=>setTimeout(()=>{document.dispatchEvent(new Event('app-ad-close'));r(kind)},300))};
  dispatchEvent(new Event('app-ad'))}"""
READY = "v=>{window.APP_AD_READY=v;document.dispatchEvent(new Event('app-ad'))}"

def page_of(br, errors, tag):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
    page.goto(BASE + '/?dev=1&heart=1'); page.wait_for_function('window.__boot'); page.wait_for_timeout(500)
    return page

def toast(page): return page.evaluate("document.getElementById('btoast').textContent")

with sync_playwright() as p:
    br = p.chromium.launch(); errors = []
    try:
        print('  1 帯', flush=True)
        a = page_of(br, errors, 'A'); to_pair(a); a.wait_for_selector('#hbar')
        assert a.evaluate(N) == 3 and a.locator('.hrow i.on').count() == 3 and a.locator('.had').count() == 0, a.evaluate(N)
        print('  2 0 の とき', flush=True)
        a.evaluate('__heart(0)'); a.wait_for_selector('#hbar.zero'); assert a.evaluate(N) == 0
        t = a.inner_text('#hnext'); assert '20:00' in t or '19:5' in t, t
        tap(a, '[data-a=pairMake]'); a.wait_for_timeout(900)
        assert a.locator('.pbig').count() == 0 and a.evaluate('!__link.s.code && !__link.s.busy'), '0 なのに 部屋が できた'
        assert 'ハート' in toast(a), toast(a)
        print('  3 動画', flush=True)
        a.evaluate(BRIDGE, 'rewarded'); a.wait_for_selector('.had.off')
        tap(a, '.had'); a.wait_for_timeout(300); assert a.evaluate('__ads') == 0 and a.evaluate(N) == 0, '用意の 前に 流れた'
        a.evaluate(READY, True); a.wait_for_selector('.had:not(.off)')
        a.evaluate("for(let i=0;i<6;i++)document.querySelector('.had').click()")
        a.wait_for_function(N + '===3'); a.wait_for_timeout(500)
        assert a.evaluate('__ads') == 1, ('続けて 押して 何本も 流れた', a.evaluate('__ads'))
        assert a.locator('.had').count() == 0 and a.evaluate(FULL) == 0 and a.evaluate('__ctx') is not None
        a.evaluate('__heart(1)'); a.wait_for_function(N + '===1'); a.evaluate(BRIDGE, 'closed'); a.evaluate(READY, True)
        a.wait_for_selector('.had:not(.off)'); tap(a, '.had'); a.wait_for_function('__ads===1'); a.wait_for_timeout(700)
        assert a.evaluate(N) == 1, 'とちゅうで 閉じたのに 回復した'
        a.evaluate("()=>{delete window.APP_AD_REWARD;dispatchEvent(new Event('app-ad'))}"); a.evaluate('__heart(3)'); a.wait_for_function(N + '===3')
        print('  4 部屋', flush=True)
        code = make_room(a); b = page_of(br, errors, 'B'); to_pair(b); join_room(b, code)
        a.wait_for_selector('[data-a=pairGo]:not(.off)')
        b.evaluate('__heart(0)'); a.wait_for_selector('[data-a=pairGo].off')
        tap(a, '[data-a=pairGo]'); a.wait_for_timeout(900); assert a.evaluate("__ctx.mode") == 'base' and b.evaluate("__ctx.mode") == 'base', '0 の 相手と 出撃した'
        b.evaluate('__heart(1)'); a.wait_for_selector('[data-a=pairGo]:not(.off)')
        print('  5 へる', flush=True)
        depart(a, [a, b])
        b.evaluate('__ctx.P.down=true;__endRun()'); a.evaluate('__endRun()')   # B は たおれた まま・A は 生きて いて 終了
        for pg in (a, b): pg.wait_for_function("__ctx.mode==='base'")
        b.wait_for_function("document.getElementById('btoast').textContent.includes('ハート')")
        assert b.evaluate(FULL + '>Date.now()+55*60000'), 'たおれたのに へって いない（1こ → 0こ＝まんたんまで 60分）'
        assert a.evaluate(FULL) == 0, '生きて いて 終了したのに へった'
        assert not errors, errors
        print('OK ハート'); br.close()
    except Exception:
        print('ページの エラー：', errors); raise
