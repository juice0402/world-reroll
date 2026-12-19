"""ペアの 守り（#113）：2つの 画面で、通信が おかしく なっても 遊びが 止まらない ことを 見る。
  1 大量の 知らせ（敵 120体を 一度に）が 分かれて ぜんぶ 届く
  2 知らせの 中で こけても そろえ直して つづく
  3 自分の 画面を 止めて いる 間は 敵の 攻撃を 受けない
  4 そろえ直しが 終わらない → 写しが 引きつぐ（敵が 止まった ままに ならない）・相手は 写しに なって そろう
  5 敵を 1体も 持たずに 引きついだら わかせ直す
先に 手元の サーバーを 動かす：cd server && npm i && npm run public && npm run dev
  python3 tools/pairSolid.py [http://127.0.0.1:8799]"""
import re, sys, time
from playwright.sync_api import sync_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:8799')
ALIVE = "window.__ctx.foesList.filter(e=>e.hp>0&&!e.fall&&e.id)"
IDS = f"()=>{ALIVE}.map(e=>e.id).sort((a,b)=>a-b).join()"
TAG = "()=>[...document.querySelectorAll('#app>div')].map(e=>e.textContent).filter(t=>t.includes('おくれ')).join()"
LOSS = "()=>{const l=window.__ctx.REP.loss;return l?l.total:0}"

def open_page(br, errors, tag):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
    page.goto(BASE + '/?dev=1&net=1'); page.wait_for_function('window.__boot'); page.wait_for_timeout(600)
    page.click('[data-a=nav][data-p=go]'); page.click('[data-a=nav][data-p=pair]')
    return page

def step(pages, n=6, rounds=1):
    for _ in range(rounds):
        for pg in pages:   # 点検の 間は たおれない・ロールは 進めない（数を 数えやすく）
            pg.evaluate(f"()=>{{const c=window.__ctx;if(c.P.hp<5000)c.P.hp=c.P.max=99999;if(!c.puppet&&c.R.phase==='hunt')c.R.gauge=0;window.__step({n},.05)}}")
        pages[0].wait_for_timeout(120)

def stat(pg):
    t = pg.evaluate(TAG); m = re.search(r'(計算|写し|そろえ中)(\d+)・ずれ (\d+)', t)
    return (m.group(1), int(m.group(2)), int(m.group(3))) if m else ('', -1, -1)

def until(pages, pg, js, what, tries=120, arg=None):
    for _ in range(tries):
        if pg.evaluate(js, arg): return
        step(pages)
    raise AssertionError('待っても ならない：' + what + ''.join('\n ' + str(stat(p)) + ' 敵 ' + str(p.evaluate(f"{ALIVE}.length")) for p in pages))

def wait_stat(pages, pg, text):
    """通信の 札は 0.5秒ごとに 書きかわるので、なるまで 待つ"""
    for _ in range(60):
        if text in pg.evaluate(TAG): return
        step(pages)
    raise AssertionError(f'札が {text} に ならない：' + pg.evaluate(TAG))

def same_ids(a, b, pages, what):
    for _ in range(80):
        ia, ib = a.evaluate(IDS), b.evaluate(IDS)
        if ia and ia == ib: return len(ia.split(','))
        step(pages)
    raise AssertionError(f'敵の 番号が そろわない（{what}）：\n A {stat(a)} {a.evaluate(IDS)}\n B {stat(b)} {b.evaluate(IDS)}')

BLOCK = "()=>{const l=window.__link;if(!l.__sy){l.__sy=l.onWorld;l.onWorld=m=>{if(!m.sy)l.__sy(m)}}}"   # そろえ直しの 便りだけ 受けとらない
UNBLOCK = "()=>{const l=window.__link;if(l.__sy){l.onWorld=l.__sy;l.__sy=null}}"

with sync_playwright() as p:
    br = p.chromium.launch(); errors = []
    try:
        a, b = open_page(br, errors, 'A'), open_page(br, errors, 'B')
        a.click('[data-a=pairMake]'); a.wait_for_selector('.pbig'); code = a.inner_text('.pbig').strip()
        b.fill('#pcode', code.lower()); b.click('[data-a=pairJoin]'); b.wait_for_selector('.pbig')
        a.wait_for_selector('[data-a=pairGo]:not(.off)'); a.click('[data-a=pairGo]')
        for pg in (a, b):
            pg.wait_for_function("window.__ctx.mode==='battle'&&window.__ctx.pair")
            pg.evaluate("()=>{const c=window.__ctx;c.P.hp=c.P.max=99999;c.B.S.atk=0;window.__tune.spawnPerSec=0}")
        AB = (a, b)
        same_ids(a, b, AB, 'はじめ')
        wait_stat(AB, a, '計算0'); wait_stat(AB, b, '写し0')

        print('  1 大量の 知らせ', flush=True)
        s0 = stat(b)[2]
        a.evaluate("window.__wave(0,60);window.__wave(1,60)")
        n = same_ids(a, b, AB, '120体を 足した あと')
        assert n >= 100 and stat(b)[2] == s0, (n, stat(b), s0)

        print('  2 知らせの 中で こける', flush=True)
        fid = b.evaluate(f"()=>{{const e={ALIVE}.find(e=>!e.d.loot&&e.drop<=0);Object.defineProperty(e,'tell',{{configurable:true,get(){{throw Error('点検：わざと こける')}},set(){{}}}});return e.id}}")
        a.evaluate("(i)=>{const c=window.__ctx,e=c.foesList.find(e=>e.id===i);c.fxTap('w',e.x,e.z,1,1,e)}", fid)
        until(AB, b, "(s)=>{const t=[...document.querySelectorAll('#app>div')].map(e=>e.textContent).join();const m=t.match(/ずれ (\\d+)/);return m&&+m[1]>s&&t.includes('写し')}", 'こけた あと そろえ直す', arg=s0)
        b.evaluate("(i)=>{const e=window.__ctx.foesList.find(e=>e.id===i);if(e)delete e.tell}", fid)
        same_ids(a, b, AB, 'こけた あと')

        print('  3 止めて いる 間は 当たらない', flush=True)
        step(AB, 20, 2)
        b.evaluate("window.__ctx.paused=true"); b.wait_for_timeout(300); l0 = b.evaluate(LOSS)
        a.evaluate("window.__ctx.harm(40,'点検','攻撃')"); step((a,), 6, 3); b.wait_for_timeout(300)
        assert b.evaluate(LOSS) == l0, '止めて いるのに 当たった'
        b.evaluate("window.__ctx.paused=false")
        a.evaluate("window.__ctx.harm(40,'点検','攻撃')")
        until(AB, b, "(l)=>{const x=window.__ctx.REP.loss;return !!x&&x.total>l}", '動かしたら 当たる', arg=l0)

        print('  4 そろえ直しが 終わらない → 引きつぐ', flush=True)
        b.evaluate(BLOCK)
        b.evaluate(f"()=>{{const e={ALIVE}.find(e=>!e.d.loot&&e.drop<=0);e.hp=0;e.dead=-1}}")
        t0 = time.time()
        until(AB, b, "!window.__ctx.puppet", '写しが 引きつぐ', tries=160)
        took = time.time() - t0
        assert 3.5 < took < 20, took   # NET.takeover 5秒（実時間）＋気づくまで
        b.evaluate(UNBLOCK)
        until(AB, a, "!!window.__ctx.puppet", '元の 計算は 写しに なる')
        same_ids(a, b, AB, '引きついだ あと')
        wait_stat(AB, b, '計算1'); wait_stat(AB, a, '写し1')   # 世代は 2人とも 1

        print('  5 敵を 持たずに 引きつぐ', flush=True)
        until(AB, a, "window.__ctx.R.phase==='hunt'", '狩りの 間')
        a.evaluate(BLOCK)
        a.evaluate("()=>{for(const e of window.__ctx.foesList){e.hp=0;e.dead=-1}}"); a.evaluate("window.__step(2,.05)")
        assert a.evaluate(f"{ALIVE}.length") == 0
        b.evaluate("window.__endRun()")
        a.wait_for_function("window.__link.mate().run===0", timeout=15000)
        until((a,), a, "!window.__ctx.puppet", '終えた あとを 引きつぐ')
        a.evaluate(UNBLOCK); step((a,), 6, 3)
        left = a.evaluate(f"{ALIVE}.filter(e=>!e.d.loot).length")
        assert left >= 6, left
        a.evaluate("window.__endRun()")
        for pg in AB: pg.wait_for_function("window.__link.s.phase==='lobby'", timeout=15000)
        assert not errors, errors
        print(f'OK ペアの 守り：大量 {n}体・引きつぎまで {took:.1f}秒・わかせ直し {left}体'); br.close()
    except Exception:
        print('ページの エラー：', errors); raise
