"""ペアの 突発イベント（p16・game/net/fest.js）：2つの 画面で、拾い物と イベントが そろう ことを 見る。
  1 強化の しるしは 2人の 地面に 同じ 1個（番号・種類・場所）     2 ゲストが 拾う → ゲストだけに 効果・ホストの 地面から 消える
  3 ホストが 拾う → ホストだけに 効果・ゲストの 地面から 消える    4 たおすと 2人の 地面に 同じ オーブ（どちらが たおしても）
  5 ゲストが オーブを 拾う → ホストの ゲージに 1回だけ・ゲストは 自分では 足さない   6 2人が 同時に 同じ オーブを 拾っても 1回だけ
  7 次元の 核：ゲストが 拾う → オーブ ぜんぶと 核の 秒が ホストの ゲージに 1回ずつ
  8 イベントの はじまり：ホストが 決めた 中身（世界の祝福の 3つも）で ゲストも 始まる
  9 切れて いる 間に 出た 物・始まった イベントも、もどったら そろう（とちゅうからの 秒）
 10 計算する 人が 入れかわっても 地面は 同じ・新しい 計算が 出した しるしも 2人に     11 こわれた 知らせは 出さない
先に 手元の サーバーを 動かす：cd server && npm i && npm run public && npm run dev
  python3 tools/pairFestival.py [http://127.0.0.1:8799] [--webkit]"""
import sys, json
from playwright.sync_api import sync_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:8799')
ALIVE = "window.__ctx.foesList.filter(e=>e.hp>0&&!e.fall&&e.id)"
GROUND = "()=>{const s=window.__ctx.fest;return s?s.ground.filter(o=>!o.to).map(o=>(o.n||'番号なし')+':'+(o.id||o.rank)).sort().join():'-'}"
ACTIVE = "()=>{const s=window.__ctx.fest;return s?Object.keys(s.active).filter(k=>s.active[k]>0).sort().join():'-'}"
ORBS = "()=>window.__ctx.fest.ground.filter(o=>o.n&&!o.id&&!o.to)"
GAUGE = "()=>window.__ctx.R.gauge"
BLOCK = "()=>{const l=window.__link;if(!l.__sy){l.__sy=l.onWorld;l.onWorld=m=>{if(!m.sy)l.__sy(m)}}}"   # そろえ直しの 便りだけ 受けとらない
UNBLOCK = "()=>{const l=window.__link;if(l.__sy){l.onWorld=l.__sy;l.__sy=null}}"
DT = .05

def open_page(br, errors, tag):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
    page.goto(BASE + '/?dev=1&net=1'); page.wait_for_function('window.__boot'); page.wait_for_timeout(600)
    page.click('[data-a=nav][data-p=go]'); page.click('[data-a=nav][data-p=pair]')
    return page

def tick(pages, n=4, rounds=1):
    """ゲージに さわらずに 進める（ゲージを はかる 段）"""
    for _ in range(rounds):
        for pg in pages: pg.evaluate(f"()=>{{const c=window.__ctx;if(c.P.hp<5000)c.P.hp=c.P.max=99999;window.__step({n},{DT})}}")
        pages[0].wait_for_timeout(120)

def step(pages, n=6, rounds=1):
    for _ in range(rounds):
        for pg in pages:   # 点検の 間は たおれない・ロールは 進めない
            pg.evaluate(f"()=>{{const c=window.__ctx;if(c.P.hp<5000)c.P.hp=c.P.max=99999;if(!c.puppet&&c.R.phase==='hunt')c.R.gauge=0;window.__step({n},{DT})}}")
        pages[0].wait_for_timeout(120)

def until(pages, pg, js, what, tries=120, arg=None, go=step):
    for _ in range(tries):
        if pg.evaluate(js, arg): return
        go(pages)
    raise AssertionError('待っても ならない：' + what + ''.join('\n ' + p.evaluate(GROUND)[:500] + ' / ' + p.evaluate(ACTIVE) for p in pages))

def same(a, b, pages, js, what, tries=80):
    for _ in range(tries):
        va, vb = a.evaluate(js), b.evaluate(js)
        if va == vb: return va
        step(pages)
    raise AssertionError(f'そろわない（{what}）：\n A {a.evaluate(js)[:900]}\n B {b.evaluate(js)[:900]}')

PARK = []   # 2人の 待つ 場所（歩ける 床の 上・はなれた 2か所）
def kill(pg, n):
    """2人の 待つ 場所から はなれた 敵を n体 たおす（オーブは その 場に のこる）"""
    return pg.evaluate(f"""([n,park])=>{{let k=0;const far=e=>Math.min(...park.map(p=>Math.hypot(e.x-p[0],e.z-p[1])));
      for(const e of {ALIVE}.filter(e=>!e.d.loot&&e.drop<=0&&far(e)>2.5).sort((p,q)=>far(q)-far(p))){{if(k>=n)break;window.__hit(e,e.hp+5,0,0,'atk',{{depth:0}});k++}}return k}}""", [n, PARK])

def far(pages):
    for pg in pages: pg.evaluate("(p)=>window.__ctx.P.pos.set(p[0],0,p[1])", PARK[0 if pg is A0 else 1])

def onto(pg, n):
    pg.evaluate("(n)=>{const o=window.__ctx.fest.ground.find(o=>o.n===n);window.__ctx.P.pos.set(o.x,0,o.z)}", n)

def has(pg, n): return pg.evaluate("(n)=>!!window.__ctx.fest&&window.__ctx.fest.ground.some(o=>o.n===n&&!o.to)", n)
def clear_active(pages):
    for pg in pages: pg.evaluate("()=>{const s=window.__ctx.fest;for(const k in s.active)delete s.active[k]}")

def new_token(a, pages, skip=()):
    """計算する 側に 強化の しるしを 1個 出させる（本物の 道＝時間で 出る 道）"""
    a.evaluate("window.__ctx.fest.nextPower=0")
    for _ in range(60):
        step(pages)
        t = a.evaluate("(skip)=>{const o=window.__ctx.fest.ground.filter(o=>o.id&&o.id!=='core'&&o.id!=='magnet'&&!skip.includes(o.n)).pop();return o?[o.n,o.id,o.x,o.z]:null}", list(skip))
        if t: return t
    raise AssertionError('しるしが 出ない')

def disconnect(b, a):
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
            pg.evaluate("()=>{const c=window.__ctx;c.paused=true;c.P.hp=c.P.max=99999;c.B.S.atk=0;c.B.S.magnet=-1.2;window.__tune.spawnPerSec=0}")
        AB = (a, b)
        until(AB, b, f"()=>{ALIVE}.length>=8", 'はじめの 敵')
        A0 = a; home = a.evaluate("[window.__ctx.P.pos.x,window.__ctx.P.pos.z]")
        a.evaluate("window.__wave(0,30);window.__wave(1,30)"); step(AB, 12, 3)
        until(AB, a, f"()=>{ALIVE}.filter(e=>!e.d.loot&&e.drop<=0).length>=40", '敵の 着地')
        # ゲストの 待つ 場所：ホストから いちばん 遠い 敵の 立って いる 床（歩ける・つながって いる）
        PARK[:] = [home, a.evaluate(f"(h)=>{{const e={ALIVE}.filter(e=>!e.d.loot&&e.drop<=0).sort((p,q)=>Math.hypot(q.x-h[0],q.z-h[1])-Math.hypot(p.x-h[0],p.z-h[1]))[0];return [e.x,e.z]}}", home)]
        far(AB)
        for pg in AB: until(AB, pg, "()=>!!window.__ctx.fest", 'イベントの 入れ物')
        assert a.evaluate("!window.__ctx.puppet") and b.evaluate("!!window.__ctx.puppet")
        sec = a.evaluate("window.__tune.gaugeSec")

        print('  1 しるしは 2人に 同じ 1個', flush=True)
        b.evaluate("window.__ctx.fest.nextPower=0")   # 写しの 時計が 来ても、写しは 自分では 出さない
        t1 = new_token(a, AB); assert t1[0] > 0, t1
        until(AB, b, "(n)=>window.__ctx.fest.ground.some(o=>o.n===n)", 'ゲストの 地面にも しるし', arg=t1[0])
        tb = b.evaluate("(n)=>{const o=window.__ctx.fest.ground.find(o=>o.n===n);return [o.n,o.id,o.x,o.z]}", t1[0])
        assert tb[1] == t1[1] and abs(tb[2] - t1[2]) < .02 and abs(tb[3] - t1[3]) < .02, (t1, tb)
        assert b.evaluate("window.__ctx.fest.ground.filter(o=>o.id).every(o=>o.n>0)"), '番号の ない しるし（ゲストが 自分で 出した）'
        same(a, b, AB, GROUND, 'しるしの 地面')

        print('  2 ゲストが 拾う', flush=True)
        clear_active(AB); onto(b, t1[0])
        until(AB, b, "(id)=>window.__ctx.fest.active[id]>0", 'ゲストに 効果', arg=t1[1])
        until(AB, a, "(n)=>!window.__ctx.fest.ground.some(o=>o.n===n)", 'ホストの 地面から 消える', arg=t1[0])
        assert not has(b, t1[0]) and not a.evaluate("(id)=>window.__ctx.fest.active[id]>0", t1[1]), '拾って いない ホストに 効果が ついた'
        far(AB)

        print('  3 ホストが 拾う', flush=True)
        t2 = new_token(a, AB, skip=(t1[0],)); assert t2[0] != t1[0]
        until(AB, b, "(n)=>window.__ctx.fest.ground.some(o=>o.n===n)", '2個目の しるし', arg=t2[0])
        clear_active(AB); onto(a, t2[0])
        until(AB, a, "(id)=>window.__ctx.fest.active[id]>0", 'ホストに 効果', arg=t2[1])
        until(AB, b, "(n)=>!window.__ctx.fest.ground.some(o=>o.n===n)", 'ゲストの 地面から 消える', arg=t2[0])
        assert not b.evaluate("(id)=>window.__ctx.fest.active[id]>0", t2[1]), '拾って いない ゲストに 効果が ついた'
        far(AB)

        print('  4 オーブは 2人に 同じ', flush=True)
        targets = f"()=>{ALIVE}.filter(e=>!e.d.loot&&e.drop<=0).length"
        for pg in AB: until(AB, pg, targets + '>=30', 'たおす 敵の 着地')
        assert kill(a, 10) == 10
        until(AB, a, f"()=>{ORBS[4:]}.length>=10", 'ホストが たおした 分の オーブ')
        same(a, b, AB, f"()=>{ALIVE}.length", 'ホストが たおした あとの 敵の 数'); same(a, b, AB, GROUND, 'ホストが たおした 分の オーブ')
        until(AB, b, targets + '>=10', 'ゲストが たおす 敵')
        assert kill(b, 10) == 10
        until(AB, a, f"()=>{ORBS[4:]}.length>=20", 'ゲストが たおした 分の オーブ')
        g = same(a, b, AB, GROUND, 'オーブの 地面'); assert len(g.split(',')) >= 20
        assert b.evaluate("window.__ctx.fest.ground.every(o=>o.n>0)")

        print('  5 ゲストが オーブを 拾う', flush=True)
        o1 = a.evaluate(f"()=>{{const o={ORBS[4:]}[0];o.sec=12;return o.n}}")   # ホストの 控えの 秒で 数える（ゲストの 見た目の 秒では ない）
        step(AB, 6, 2); a.evaluate("window.__ctx.R.gauge=0"); gb = b.evaluate(GAUGE)
        onto(b, o1)
        for _ in range(10):   # ゲストだけ 進める（ホストは 止まって いる＝ゲージは 届いた 分しか ふえない）
            tick((b,), 2)
            if not has(a, o1): break
        assert not has(a, o1) and not has(b, o1), 'ゲストが 拾った オーブが のこった'
        ga = a.evaluate(GAUGE); assert abs(ga - 12 / sec) < 1e-6, ('ホストの ゲージに 1回だけ', ga, 12 / sec)
        assert b.evaluate(GAUGE) == gb, 'ゲストが 自分で ゲージを 足した'
        far(AB); step(AB, 6, 3)

        print('  6 同時に 拾う', flush=True)
        o2 = a.evaluate(f"()=>{{const o={ORBS[4:]}[0];o.sec=12;return o.n}}")
        until(AB, b, "(n)=>window.__ctx.fest.ground.some(o=>o.n===n&&!o.to)", '同時に 拾う オーブ', arg=o2)
        a.evaluate("window.__ctx.R.gauge=0"); onto(a, o2); onto(b, o2); n = 0
        for _ in range(8): tick(AB, 4); n += 4
        assert not has(a, o2) and not has(b, o2)
        ga = a.evaluate(GAUGE); lo, hi = 12 / sec, (12 + n * DT + 1.5) / sec   # 自然に ふえる 分と、足もとの ほかの オーブ
        assert lo - 1e-6 <= ga <= hi, ('同時に 拾って 2回 入った・入らなかった', ga, lo, hi)
        far(AB); step(AB, 6, 3)

        print('  7 次元の 核', flush=True)
        a.evaluate("()=>{const s=window.__ctx.fest;s.dropChest=true;s.t=Math.max(s.t,17)}")
        until(AB, a, f"()=>{ALIVE}.some(e=>e.d.loot&&e.drop<=0)", '宝箱')
        a.evaluate(f"()=>{{const e={ALIVE}.find(e=>e.d.loot&&e.drop<=0);window.__hit(e,e.hp+5,0,0,'atk',{{depth:0}});if(e.run){{__step(13);window.__hit(e,e.hp+5,0,0,'atk',{{depth:0}})}}}}")
        until(AB, a, "()=>window.__ctx.fest.ground.some(o=>o.id==='core')", '次元の 核')
        core = a.evaluate("window.__ctx.fest.ground.find(o=>o.id==='core').n")
        until(AB, b, "(n)=>window.__ctx.fest.ground.some(o=>o.n===n)", 'ゲストにも 核', arg=core)
        same(a, b, AB, GROUND, '核の 前の 地面')
        total = a.evaluate(f"()=>{ORBS[4:]}.reduce((s,o)=>s+o.sec,0)") + a.evaluate("async()=>(await import('/game/data/tune.js')).FEST.coreSeconds")
        a.evaluate("window.__ctx.R.gauge=0"); onto(b, core); n = 0
        for _ in range(40):
            tick(AB, 4); n += 4
            if not a.evaluate(f"()=>{ORBS[4:]}.length") and not has(a, core) and not b.evaluate("window.__ctx.fest.ground.length"): break
        assert not a.evaluate(f"()=>{ORBS[4:]}.length") and not has(a, core), ('核で 集まらない', a.evaluate(GROUND)[:300])
        tick(AB, 4, 2); n += 8
        ga = a.evaluate(GAUGE); want = (total + n * DT) / sec
        assert abs(ga - want) < .004, ('核と オーブの 秒が 1回ずつで ない', ga, want, total, n)
        assert b.evaluate("window.__ctx.fest.picked") == 'core' and a.evaluate("window.__ctx.fest.picked") != 'core'
        far(AB); step(AB, 6, 3)

        print('  8 イベントの はじまり', flush=True)
        clear_active(AB)
        assert a.evaluate("window.__ctx.fest.started==null") and b.evaluate("window.__ctx.fest.started==null")
        b.evaluate("window.__ctx.fest.ids=['fever']")   # ゲストが 自分で 引いた 中身は 使わない
        a.evaluate("()=>{const s=window.__ctx.fest;s.ids=['blessing','torrent'];s.t=Math.max(s.t,4)}")
        until(AB, a, "()=>window.__ctx.fest.started!=null", 'ホストで 始まる')
        until(AB, b, "()=>window.__ctx.fest.started!=null", 'ゲストで 始まる')
        act = same(a, b, AB, ACTIVE, 'イベントの 効果'); keys = act.split(',')
        assert 'blessing' in keys and 'torrent' in keys and len(keys) == 5 and 'fever' not in keys, act
        assert b.evaluate("window.__ctx.fest.ids.join()") == 'blessing,torrent'
        left = [pg.evaluate("window.__ctx.fest.active.torrent") for pg in AB]; assert abs(left[0] - left[1]) < 1.5, left

        print('  9 切れて いる 間の 分', flush=True)
        disconnect(b, a)
        b.evaluate("()=>{const s=window.__ctx.fest;s.started=undefined;s.ids=[];for(const k in s.active)delete s.active[k]}")   # 始まりの 知らせを 受けそこねた ゲスト
        t3 = new_token(a, (a,), skip=(t1[0], t2[0])); assert kill(a, 6) == 6; step((a,), 6, 4)
        ga0 = a.evaluate(GROUND); assert str(t3[0]) + ':' in ga0 and not has(b, t3[0])
        reconnect(b)
        g9 = same(a, b, AB, GROUND, 'もどった あとの 地面'); assert str(t3[0]) + ':' in g9
        until(AB, b, "()=>window.__ctx.fest.started!=null", 'もどった ゲストで イベントが 始まる')
        same(a, b, AB, ACTIVE, 'もどった あとの 効果')
        left = [pg.evaluate("window.__ctx.fest.active.torrent") for pg in AB]; assert abs(left[0] - left[1]) < 1.5 and left[1] < 19.5, ('とちゅうからの 秒', left)

        print(' 10 計算する 人が 入れかわる', flush=True)
        for pg in AB: pg.evaluate("window.__ctx.fest.nextPower=1e9")   # 入れかわりを 待つ 間に、時間で 出る しるしが まざらない ように
        far(AB); step(AB, 6, 3); g0 = same(a, b, AB, GROUND, '入れかわる 前の 地面'); assert g0
        b.evaluate(BLOCK); b.evaluate(f"()=>{{const e={ALIVE}.find(e=>!e.d.loot&&e.drop<=0);e.hp=0;e.dead=-1}}")
        until(AB, b, "()=>!window.__ctx.puppet", 'ゲストが 引きつぐ', tries=220)
        b.evaluate(UNBLOCK); until(AB, a, "()=>!!window.__ctx.puppet", 'ホストは 写しに なる')
        step(AB, 6, 6); g1 = same(a, b, AB, GROUND, '入れかわった あとの 地面')
        assert g1 == g0, ('入れかわりで 拾い物が ふえた・へった', g0[:300], g1[:300])
        t4 = new_token(b, AB, skip=(t1[0], t2[0], t3[0])); assert t4[0] >= 1e6, ('新しい 世代の 番号', t4)
        until(AB, a, "(n)=>window.__ctx.fest.ground.some(o=>o.n===n)", '新しい 計算の しるしが 元の ホストにも', arg=t4[0])
        clear_active(AB); onto(a, t4[0])
        until(AB, a, "(id)=>window.__ctx.fest.active[id]>0", '元の ホスト（写し）に 効果', arg=t4[1])
        until(AB, b, "(n)=>!window.__ctx.fest.ground.some(o=>o.n===n)", '新しい 計算の 地面から 消える', arg=t4[0])
        assert not b.evaluate("(id)=>window.__ctx.fest.active[id]>0", t4[1])
        far(AB); same(a, b, AB, GROUND, '入れかわった あとに 拾った 地面')

        print(' 11 こわれた 知らせ', flush=True)
        r = a.evaluate("""async()=>{const FE=await import('/game/net/fest.js'),c=window.__ctx,s=c.fest,n0=s.ground.length,roll=s.roll;
          const bad=[['fg',roll,[9001,'constructor',0,0,0],'x',null,[9002,9,0,0,1],[-1,0,0,0,1],[9003.5,1,0,0,1],[9004,'toString',0,0,0]],['fg','x',[9005,1,0,0,1]],['fx',roll,'y',null,-5],
            ['fe',roll,'no',7],['fe',roll,['__proto__','nothing'],['constructor']],['fq',roll,1],['fp',roll,9001],'z',null,['fg']];
          for(const e of bad)FE.take(e,false);
          FE.take(['fg',roll,[9010,2,1e9,'q',1e9]],false);
          const o=s.ground.find(o=>o.n===9010),out=JSON.stringify([s.ground.length-n0,!!s.begin,o?o.x:0,o?o.z:0,o?o.sec:0]);
          if(o)s.ground.splice(s.ground.indexOf(o),1);return out}""")
        added, begun, x, z, s9 = json.loads(r)
        assert added == 1 and not begun and x == 40 and z == 0 and s9 == 60, r

        for pg in AB: pg.evaluate("window.__endRun()")
        for pg in AB: pg.wait_for_function("window.__link.s.phase==='lobby'", timeout=15000)
        assert not errors, errors
        print(f'OK ペアの 突発イベント：しるし {t1[1]}・{t2[1]}・{t3[1]}・{t4[1]}／イベント {act}'); br.close()
    except Exception:
        print('ページの エラー：', errors); raise
