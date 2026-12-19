"""ペアの 落とし物（#114・仕様 6.1）：2つの 画面で、同じ 落とし物が 出て、どちらかが 拾うと 2人に 同じ 物が 1回だけ 入る ことを 見る。
  1 ホストが たおす → 2人の 地面に 同じ 落とし物（番号・物・数）  2 ゲストが たおしても 同じ
  3 ホストが 拾う → ゲストにも 入る・ゲストの 地面から 消える     4 ゲストが 拾う → ホストにも 入る
  5 2人が 同時に 同じ 物を 拾っても 1回ずつ                       6 切れて いる 間に ホストが たおして 拾った 分も、もどったら 入る
  7 切れて いる 間に ゲストが 拾った 分も、もどったら ホストに 入る  8 くずれた 側の 落とし物は 2人とも 失う
  9 計算する 人が 入れかわっても、地面の 落とし物は ふえない・へらない。前の 世代の 物も 新しい 物も 2人に 入る
 10 「拾った」が 先に 届いても 入る・表に ない 物や こわれた 知らせは 出さない
先に 手元の サーバーを 動かす：cd server && npm i && npm run public && npm run dev
  python3 tools/pairLoot.py [http://127.0.0.1:8799] [--webkit]"""
import sys
from playwright.sync_api import sync_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:8799')
ALIVE = "window.__ctx.foesList.filter(e=>e.hp>0&&!e.fall&&e.id)"
GROUND = "()=>window.__drops.filter(d=>d.id&&!d.fall&&!d.mag).map(d=>d.id+':'+d.it.id+'x'+d.amount+(d.rare?'r':'')).sort().join()"
TOTAL = "()=>Object.values(window.__ctx.bag).reduce((a,b)=>a+(b||0),0)+window.__drops.filter(d=>d.id&&!d.fall&&!d.credited).reduce((a,d)=>a+d.amount,0)"   # 持ち物＋地面の 数（たおさない 間は 変わらない＝1回だけ 入った しるし）
BAG = "()=>{const b=window.__ctx.bag,o={};for(const k of Object.keys(b).sort())if(b[k])o[k]=b[k];return JSON.stringify(o)}"

BLOCK = "()=>{const l=window.__link;if(!l.__sy){l.__sy=l.onWorld;l.onWorld=m=>{if(!m.sy)l.__sy(m)}}}"   # そろえ直しの 便りだけ 受けとらない
UNBLOCK = "()=>{const l=window.__link;if(l.__sy){l.onWorld=l.__sy;l.__sy=null}}"

def open_page(br, errors, tag):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
    page.goto(BASE + '/?dev=1&net=1'); page.wait_for_function('window.__boot'); page.wait_for_timeout(600)
    page.click('[data-a=nav][data-p=go]'); page.click('[data-a=nav][data-p=pair]')
    return page

def step(pages, n=6, rounds=1):
    for _ in range(rounds):
        for pg in pages:   # 点検の 間は たおれない・ロールは 進めない・拾う 広さは せまく（わざと 拾う ときだけ 近づく）
            pg.evaluate(f"()=>{{const c=window.__ctx;if(c.P.hp<5000)c.P.hp=c.P.max=99999;if(!c.puppet&&c.R.phase==='hunt')c.R.gauge=0;window.__step({n},.05)}}")
        pages[0].wait_for_timeout(120)

def until(pages, pg, js, what, tries=120, arg=None):
    for _ in range(tries):
        if pg.evaluate(js, arg): return
        step(pages)
    raise AssertionError('待っても ならない：' + what + ''.join('\n ' + p.evaluate(GROUND)[:600] + '\n ' + p.evaluate(BAG) for p in pages))

def same(a, b, pages, js, what, tries=80):
    for _ in range(tries):
        va, vb = a.evaluate(js), b.evaluate(js)
        if va == vb: return va
        step(pages)
    raise AssertionError(f'そろわない（{what}）：\n A {a.evaluate(js)[:900]}\n B {b.evaluate(js)[:900]}')

def kill(pg, n):
    """はなれた 所の 敵を n体 たおす（落とし物は その 場に のこる）"""
    return pg.evaluate(f"""(n)=>{{const c=window.__ctx,P=c.P.pos;let k=0;
      for(const e of {ALIVE}.filter(e=>!e.d.loot&&e.drop<=0).sort((p,q)=>Math.hypot(q.x-P.x,q.z-P.z)-Math.hypot(p.x-P.x,p.z-P.z))){{if(k>=n)break;window.__hit(e,e.hp+5,0,0,'atk',{{depth:0}});k++}}return k}}""", n)

def far(pages):
    """2人を 落とし物から はなす（すみへ）"""
    for i, pg in enumerate(pages): pg.evaluate("(i)=>{const c=window.__ctx,s=c.R.phase==='hunt'||c.R.phase==='boss'?c.R.next:c.R.side;c.P.pos.set((s?-1:1)*(13.5-i),0,-21)}", i)

def onto(pg, did):
    """落とし物の 上へ 行く"""
    pg.evaluate("(id)=>{const d=window.__drops.find(d=>d.id===id);window.__ctx.P.pos.set(d.x,0,d.z)}", did)

def disconnect(b,a):
    # WebKit の offline 設定だけでは localhost の通信が続く。実接続を閉じ、次の接続を保留する。
    b.evaluate('window.oldWS=WebSocket;window.WebSocket=class {readyState=0;close(){}};__link.kick()')
    a.wait_for_function('!__link.mate()?.on')

def reconnect(b):
    b.evaluate('()=>{window.WebSocket=oldWS;dispatchEvent(new Event("online"))}')
    b.wait_for_function("window.__link.s.on", timeout=20000)

with sync_playwright() as p:
    br = p.webkit.launch(executable_path=p.webkit.executable_path) if '--webkit' in sys.argv else p.chromium.launch()
    errors = []
    try:
        a, b = open_page(br, errors, 'A'), open_page(br, errors, 'B')
        a.click('[data-a=pairMake]'); a.wait_for_selector('.pbig'); code = a.inner_text('.pbig').strip()
        b.fill('#pcode', code.lower()); b.click('[data-a=pairJoin]'); b.wait_for_selector('.pbig')
        a.wait_for_selector('[data-a=pairGo]:not(.off)'); a.click('[data-a=pairGo]')
        for pg in (a, b):
            pg.wait_for_function("window.__ctx.mode==='battle'&&window.__ctx.pair")
            pg.evaluate("()=>{const c=window.__ctx;c.paused=true;c.P.hp=c.P.max=99999;c.B.S.atk=0;c.B.S.magnet=-2;window.__tune.spawnPerSec=0;window.__tune.dropRate=1}")
        AB = (a, b)
        until(AB, b, f"()=>{ALIVE}.length>=8", 'はじめの 敵')
        a.evaluate("window.__wave(0,30);window.__wave(1,30)"); step(AB, 12, 3); far(AB)
        bag0 = same(a, b, AB, BAG, 'はじめの 持ち物')

        # 端末の描画速度で片方だけ着地前にならないよう、両者の時計を step で進める。
        targets=f"()=>{ALIVE}.filter(e=>!e.d.loot&&e.drop<=0).length"
        for pg in AB: until(AB,pg,targets+'>=32','最初に倒す敵の着地')
        print('  1 ホストが たおす', flush=True)
        assert kill(a, 12) == 12
        until(AB, a, "()=>window.__drops.filter(d=>d.id).length>=10", 'ホストの 地面に 落とし物')
        g = same(a, b, AB, GROUND, 'ホストが たおした あとの 地面'); n1 = len(g.split(','))
        assert n1 >= 10 and a.evaluate("window.__drops.every(d=>d.id>0)") and b.evaluate("window.__drops.every(d=>d.id>0)")

        print('  2 ゲストが たおす', flush=True)
        until(AB,b,targets+'>=12','ゲストの攻撃対象の着地')
        assert kill(b, 12) == 12
        until(AB, b, "(n)=>window.__drops.filter(d=>d.id).length>=n+10", 'ゲストが たおした 分の 落とし物', arg=n1)
        g = same(a, b, AB, GROUND, 'ゲストが たおした あとの 地面'); n2 = len(g.split(','))

        print('  3 ホストが 拾う', flush=True)
        step(AB, 6, 4); tot = [pg.evaluate(TOTAL) for pg in AB]; assert tot[0] == tot[1], tot
        d1 = a.evaluate("()=>{const d=window.__drops.find(d=>d.id&&!d.rare);return [d.id,d.it.id,d.amount]}")
        onto(a, d1[0])
        until(AB, b, "(id)=>!window.__drops.some(d=>d.id===id)", 'ゲストの 地面からも 消える', arg=d1[0])
        far(AB); bag = same(a, b, AB, BAG, 'ホストが 拾った あとの 持ち物')
        assert bag != bag0 and f'"{d1[1]}"' in bag, bag

        print('  4 ゲストが 拾う', flush=True)
        d2 = b.evaluate("()=>{const d=window.__drops.find(d=>d.id&&!d.rare&&!d.mag);return [d.id,d.it.id,d.amount]}")
        onto(b, d2[0])
        until(AB, a, "(id)=>!window.__drops.some(d=>d.id===id)", 'ホストの 地面からも 消える', arg=d2[0])
        far(AB); bag2 = same(a, b, AB, BAG, 'ゲストが 拾った あとの 持ち物'); assert bag2 != bag

        print('  5 同時に 拾う', flush=True)
        d3 = a.evaluate("()=>{const d=window.__drops.find(d=>d.id&&!d.rare&&!d.mag);return [d.id,d.it.id,d.amount]}")
        before = a.evaluate("(k)=>window.__ctx.bag[k]||0", d3[1])
        onto(a, d3[0]); onto(b, d3[0])
        until(AB, a, "(id)=>!window.__drops.some(d=>d.id===id)", '同時に 拾う', arg=d3[0])
        until(AB, b, "(id)=>!window.__drops.some(d=>d.id===id)", '同時に 拾う（ゲスト）', arg=d3[0])
        step(AB, 6, 3); near = a.evaluate(GROUND)   # 足もとの ほかの 物も 拾って いる ことが ある：2人の 持ち物が 同じなら よい
        far(AB); bag3 = same(a, b, AB, BAG, '同時に 拾った あとの 持ち物')
        step(AB, 6, 4); now = [pg.evaluate(TOTAL) for pg in AB]; assert now == tot, ('拾った 数が 合わない（2回 入った・入らなかった）', tot, now)
        assert a.evaluate("(k)=>window.__ctx.bag[k]||0", d3[1]) >= before + d3[2]

        print('  6 切れて いる 間の ホストの 分', flush=True)
        disconnect(b,a)
        assert kill(a, 8) == 8; step((a,), 12, 3)
        d4 = a.evaluate("()=>{const d=window.__drops.filter(d=>d.id&&!d.mag);const x=d[d.length-1];return [x.id,x.it.id,x.amount]}")   # いま 出た ばかりの 物（ゲストは まだ 知らない）
        onto(a, d4[0]); step((a,), 12, 3); far((a,)); step((a,), 6, 2)
        assert not a.evaluate("(id)=>window.__drops.some(d=>d.id===id)", d4[0])
        reconnect(b)
        same(a, b, AB, GROUND, 'もどった あとの 地面'); bag4 = same(a, b, AB, BAG, 'もどった あとの 持ち物'); assert bag4 != bag3

        print('  7 切れて いる 間の ゲストの 分', flush=True)
        disconnect(b,a)
        d5 = b.evaluate("()=>{const d=window.__drops.find(d=>d.id&&!d.rare&&!d.mag);return [d.id,d.it.id,d.amount]}")
        onto(b, d5[0]); step((b,), 12, 3); far((b,)); step((b,), 6, 2)
        assert not b.evaluate("(id)=>window.__drops.some(d=>d.id===id)", d5[0]) and a.evaluate("(id)=>window.__drops.some(d=>d.id===id)", d5[0])
        reconnect(b)
        until(AB, a, "(id)=>!window.__drops.some(d=>d.id===id)", 'ゲストが 切れて いる 間に 拾った 物が ホストにも 入る', arg=d5[0])
        same(a, b, AB, GROUND, 'ゲストが もどった あとの 地面'); bag5 = same(a, b, AB, BAG, 'ゲストが もどった あとの 持ち物'); assert bag5 != bag4

        print('  8 くずれた 側の 落とし物', flush=True)
        side = a.evaluate("window.__ctx.R.next")
        # 飛行演出だけが残った回収済みの物を除き、実際の床の判定で番号を照合する。
        floor = """async s=>{
          const {sideOf}=await import('/game/field.js');
          return __drops.filter(d=>d.id&&!d.fall&&!d.credited&&sideOf(d.x,d.z)===s).map(d=>d.id).sort((a,b)=>a-b)
        }"""
        falling = [pg.evaluate(floor,side) for pg in AB]
        assert falling[0] and falling[0]==falling[1], falling
        for pg in AB: pg.evaluate("(s)=>window.__ctx.P.pos.set(s?-8:8,0,6)", side)
        a.evaluate("window.__ctx.R.gauge=1;window.__step(1,.05)")
        for _ in range(400):
            if a.evaluate("window.__ctx.R.phase==='hunt'&&window.__ctx.R.roll===1") and b.evaluate("window.__ctx.R.phase==='hunt'&&window.__ctx.R.roll===1"): break
            for pg in AB: pg.evaluate("()=>{const c=window.__ctx;if(c.P.hp<5000)c.P.hp=c.P.max=99999;window.__step(6,.05)}")
            a.wait_for_timeout(100)
        else: raise AssertionError('ロールが 進まない')
        for pg in AB:
            assert not pg.evaluate(floor,side)
            assert pg.evaluate('ids=>__drops.every(d=>!ids.includes(d.id)||d.fall||d.credited)',falling[0])
        same(a, b, AB, GROUND, 'くずれた あとの 地面'); same(a, b, AB, BAG, 'くずれた あとの 持ち物')

        print('  9 計算する 人が 入れかわる', flush=True)
        far(AB); a.evaluate("window.__wave(0,10);window.__wave(1,10)"); step(AB, 12, 3); assert kill(a, 6) == 6; step(AB, 12, 4)
        g0 = same(a, b, AB, GROUND, '入れかわる 前の 地面'); assert g0
        step(AB, 6, 3); tot = [pg.evaluate(TOTAL) for pg in AB]; assert tot[0] == tot[1], tot
        b.evaluate(BLOCK); b.evaluate(f"()=>{{const e={ALIVE}.find(e=>!e.d.loot&&e.drop<=0);e.hp=0;e.dead=-1}}")
        until(AB, b, "()=>!window.__ctx.puppet", 'ゲストが 引きつぐ', tries=220)
        b.evaluate(UNBLOCK); until(AB, a, "()=>!!window.__ctx.puppet", 'ホストは 写しに なる')
        step(AB, 6, 6); g1 = same(a, b, AB, GROUND, '入れかわった あとの 地面')
        assert g1 == g0, ('入れかわりで 落とし物が ふえた・へった', g0[:300], g1[:300])
        now = [pg.evaluate(TOTAL) for pg in AB]; assert now == tot, (tot, now)
        assert kill(b, 6) == 6   # 新しい 計算（ゲスト）が たおす → 2人に 同じ 落とし物
        until(AB, a, "(n)=>window.__drops.filter(d=>d.id).length>n", '入れかわった あとの 落とし物が 元の ホストにも 出る', arg=len(g0.split(',')))
        g2 = same(a, b, AB, GROUND, '入れかわった あとに たおした 地面'); assert g2 != g0
        assert a.evaluate("window.__drops.some(d=>d.id>=1e6)"), '新しい 世代の 番号が ない'
        d6 = a.evaluate("()=>{const d=window.__drops.find(d=>d.id&&d.id<1e6&&!d.rare&&!d.mag);return d?d.id:0}"); assert d6   # 前の 世代の 落とし物を 元の ホストが 拾う
        step(AB, 6, 3); tot = [pg.evaluate(TOTAL) for pg in AB]; assert tot[0] == tot[1], tot
        onto(a, d6); until(AB, b, "(id)=>!window.__drops.some(d=>d.id===id)", '前の 世代の 落とし物も 2人に 入る', arg=d6)
        far(AB); same(a, b, AB, BAG, '入れかわった あとの 持ち物'); step(AB, 6, 4)
        now = [pg.evaluate(TOTAL) for pg in AB]; assert now == tot, (tot, now)

        print(' 10 知らせの 順が 逆・こわれた 知らせ', flush=True)
        r = a.evaluate("""async()=>{const LO=await import('./game/net/loot.js'),c=window.__ctx,k='leaf',n0=c.bag[k]||0;
          if(!LO.mine().length)return 'べつの モジュールを 読んだ';
          LO.matePicked([999001]);                                   // 「相手が 拾った」が 先に 届く
          LO.land([[999001,k,0,0,2,c.P.pos.x+3,c.P.pos.z,0,0]]);     // あとから 落とし物が 出る → すぐ 相手へ 飛ぶ
          LO.land([[999002,'constructor',0,0,5,0,0,0,0],[-1,k,0,0,1,0,0,0,0],'x',null,[999003,k,0,0,1e9,1e9,'z',0,0],[999001,k,0,0,2,0,0,0,0]]);
          const L=window.__drops,d1=L.filter(d=>d.id===999001),d3=L.find(d=>d.id===999003);
          return JSON.stringify([d1.length,!!(d1[0]&&d1[0].mag),L.some(d=>d.id===999002||d.id<0),d3?d3.amount:0,d3?d3.x:0,n0])}""")
        assert r.startswith('['), r
        import json; k1, mag, bad, amt, x3, n0 = json.loads(r)
        assert k1 == 1 and mag and not bad and amt == 999 and x3 == 40, r
        until((a,), a, "()=>!window.__drops.some(d=>d.id===999001)", '先に 拾われて いた 物が 入る')
        assert a.evaluate("window.__ctx.bag.leaf||0") == n0 + 2, '先に 拾われて いた 物が 1回だけ 入る'

        for pg in AB: pg.evaluate("window.__endRun()")
        for pg in AB: pg.wait_for_function("window.__link.s.phase==='lobby'", timeout=15000)
        for pg in AB: assert pg.evaluate("!window.__ctx.onDrop&&!window.__ctx.onGrab&&!window.__ctx.puppet"), 'ペアを 出たのに 口が のこって いる'
        assert not errors, errors
        print(f'OK ペアの 落とし物：地面 {n1} → {n2}こ・持ち物 {bag5[:160]}'); br.close()
    except Exception:
        print('ページの エラー：', errors); raise
