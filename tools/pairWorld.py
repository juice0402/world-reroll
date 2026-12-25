"""ペアの 世界と 敵（#106）：2つの 画面で 出撃 → 同じ 敵・人数の 補正・ダメージ・たおした・状態・敵の 攻撃と 弾・3択の 投票・くずれる・そろえ直し・ボス・引きつぎ（切れた／終えた）。
先に 手元の サーバーを 動かす：cd server && npm i && npm run public && npm run dev
  python3 tools/pairWorld.py [http://127.0.0.1:8799] [--webkit] [--light]"""
from pairNav import to_pair
from pairSyncAudit import cut, restore
import json
import sys
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, sync_playwright
from shot import OUT

BASE = next((x for x in sys.argv[1:] if x.startswith('http')), 'http://127.0.0.1:8799')
ALIVE = "window.__ctx.foesList.filter(e=>e.hp>0&&!e.fall&&e.id)"
IDS = f"()=>{ALIVE}.map(e=>e.id).sort((a,b)=>a-b).join()"

DUMP = """()=>{const c=window.__ctx,R=c.R,l=c.REP&&c.REP.loss;return JSON.stringify({puppet:!!c.puppet,mode:c.mode,pair:c.pair,phase:R.phase,roll:R.roll,t:+R.t.toFixed(1),gauge:+R.gauge.toFixed(2),side:R.side,pick:R.pick,mate:R.mate,cands:R.cands,
  down:c.P.down,why:c.REP.end&&c.REP.end.why,pos:[+c.P.pos.x.toFixed(1),+c.P.pos.z.toFixed(1)],hp:Math.round(c.P.hp),last:l&&l.last,foes:c.foesList.length,link:window.__link.s.on,seats:window.__link.s.seats.map(s=>s&&s.run),net:[...document.querySelectorAll('#app>div')].map(e=>e.textContent).filter(t=>t.includes('おくれ')).join()})}"""

def open_page(br, errors, tag):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
    page.goto(BASE + '/?dev=1&net=1'); page.wait_for_function('window.__boot'); page.wait_for_timeout(600)
    if '--light' in sys.argv: page.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    to_pair(page)
    return page

def step(pages, n=6, rounds=1, dt=.05):
    """2つの 画面を かわりばんこに 進める（便りが 行き来する 間を あける）"""
    for _ in range(rounds):
        for pg in pages: pg.evaluate(f"()=>{{const c=window.__ctx;if(c.P.hp<5000)c.P.hp=c.P.max=99999;window.__step({n},{dt})}}")   # 点検の 間は たおれない
        pages[0].wait_for_timeout(120)

def safe(pages):
    """次に くずれる 側と 反対へ（警告中・くずれる とちゅうは その 側の 反対）"""
    for pg in pages: pg.evaluate("()=>{const c=window.__ctx,R=c.R,s=R.phase==='hunt'||R.phase==='boss'?R.next:R.side;c.P.pos.set(s?-8:8,0,6)}")

def until(pages, cond_page, js, what, tries=80, arg=None):
    for _ in range(tries):
        if cond_page.evaluate(js, arg): return
        step(pages)
    raise AssertionError('待っても ならない：' + what + ''.join('\n ' + pg.evaluate(DUMP) for pg in pages))

def same_ids(a, b, pages, what):
    for _ in range(60):
        ia, ib = a.evaluate(IDS), b.evaluate(IDS)
        if ia and ia == ib: return ia
        step(pages)
    raise AssertionError(f'敵の 番号が そろわない（{what}）：\n A {a.evaluate(IDS)}\n B {b.evaluate(IDS)}\n {a.evaluate(DUMP)}\n {b.evaluate(DUMP)}')

def disconnect_state(pg, label):
    # CIの末尾14行・各300字にも両画面を残す。片方が閉じていても他方を調べる。
    try:
        link, dump = pg.evaluate("""() => {
          const l = window.__link, m = l?.mate();
          const link = {online:navigator.onLine, on:l?.s.on, you:l?.s.you,
            session:l?.session, run:l?.s.run, err:l?.s.err,
            mate:m ? {on:m.on, run:m.run, ready:m.ready} : null};
          try { return [link, (""" + DUMP + """)()]; }
          catch (e) { return [link, String(e)]; }
        }""")
        lines = [f'{label} link={json.dumps(link, ensure_ascii=False)}']
        lines.extend(f'{label} DUMP={dump[i:i+270]}' for i in range(0, len(dump), 270))
        return '\n'.join(lines)
    except Exception as e:
        return f'{label} 診断失敗 {type(e).__name__}: {str(e)[:150]}'

def disconnect(pg, other, stage, *, abrupt=False):
    session = pg.evaluate("__link.session")
    try:
        if '--webkit' in sys.argv:
            cut(pg, other)  # WebKitのoffline設定だけではローカルのWebSocketが再接続する
        elif abrupt:
            # 9：先に圏外にすると旧ソケットの切断通知まで止まる場合がある。
            # 部屋の表示を待たず、本番の無受信判定で相方が計算を引き継げるか調べる。
            pg.context.set_offline(True)
            pg.evaluate("__link.kick()")
        else:
            # 7b：旧ソケットは実際に閉じ、kick直後の新しい接続だけ保留する。
            pg.evaluate("""() => {
              const WS = window.WebSocket;
              try {
                window.WebSocket = class { readyState = 0; close() {} };
                __link.kick();
              } finally { window.WebSocket = WS; }
            }""")
            other.wait_for_function("__link.s.on && __link.mate()?.on === false", timeout=10000)
            pg.context.set_offline(True)
        assert not pg.evaluate("__link.s.on"), '切断側が接続中'
        if abrupt:
            until((other,), other, "!__ctx.puppet", 'ゲストが引きつぐ', tries=60)
            assert other.evaluate("__ctx.mode==='battle' && __link.s.on && __link.cur()>0 && __link.mate()?.run === __link.cur()"), '切断中に部屋を離脱'
            assert not pg.evaluate("__link.s.on"), '引きつぎ前に再接続'
            print(stage, '引きつぎ時の相手の接続表示', other.evaluate('__link.mate().on'), flush=True)
    except (PlaywrightTimeoutError, AssertionError) as e:
        waiting = disconnect_state(other, '待機側')
        offline = disconnect_state(pg, '切断側')
        raise AssertionError(f'disconnect {stage} 切断直前session={session}: {str(e).splitlines()[0]}\n{waiting}\n{offline}') from None

def reconnect(pg, other):
    if '--webkit' in sys.argv:
        return restore(pg, other)
    pg.context.set_offline(False)
    pg.evaluate("dispatchEvent(new Event('online'))")
    pg.wait_for_function("window.__link.s.on",timeout=20000)

def wait_room(pg, other, condition, stage, run):
    # 部屋の通知は描画と独立。フレーム待ちにせず、時間切れなら両席を残す。
    try:
        pg.wait_for_function(condition, arg=run, polling=100, timeout=15000)
    except PlaywrightTimeoutError:
        raise AssertionError(f'{stage} run={run} 15秒で通知なし\n'
                             + disconnect_state(pg, '待機側') + '\n'
                             + disconnect_state(other, '相手側')) from None

def start(br, errors):
    a, b = open_page(br, errors, 'A'), open_page(br, errors, 'B')
    a.click('[data-a=pairMake]'); a.wait_for_selector('.pbig'); code = a.inner_text('.pbig').strip()
    b.fill('#pcode', code.lower()); b.click('[data-a=pairJoin]'); b.wait_for_selector('.pbig')
    a.wait_for_selector('[data-a=pairGo]:not(.off)'); a.click('[data-a=pairGo]')
    for pg in (a, b):
        pg.wait_for_function("window.__ctx.mode==='battle'&&window.__ctx.pair")
        pg.evaluate("()=>{const c=window.__ctx;c.P.hp=c.P.max=99999;window.__tune.spawnPerSec=0}")   # 点検の 間は たおれない（P.max も：自然回復が 体力を 最大までに 切る）・増援は 止める（数を 数えやすく）
        if '--webkit' in sys.argv:
            pg.evaluate("""async()=>{const w=await import('/game/net/world.js');
              window.probe={net(n){for(let i=0;i<n;i++)w.tickWorld(.05)}}}""")
    return a, b

with sync_playwright() as p:
    br = p.webkit.launch(executable_path=p.webkit.executable_path) if '--webkit' in sys.argv else p.chromium.launch()
    errors = []
    try:
        a, b = start(br, errors); AB = (a, b)

        print('  1 役わり', flush=True)
        # 1 役わり：ホストが 計算・ゲストは 写し。同じ 敵（番号・場所・HP）・2人ぶんの HP
        roles=[pg.evaluate("!!window.__ctx.puppet") for pg in AB]
        assert roles==[False,True],(roles,[pg.evaluate(DUMP) for pg in AB])
        ids = same_ids(a, b, AB, 'はじめ'); n0 = len(ids.split(','))
        assert n0 >= 8, n0
        assert a.evaluate("window.__ctx.crowd") == 1.6
        step(AB, 6, 6)
        # 初期描画が重い機械では、この間に無受信で進行役が交代することがある。
        # 軽量試験でも描画・通信は続け、実際に両側が交代したときだけ以降の役を入れ替える。
        if '--light' in sys.argv and a.evaluate('!!__ctx.puppet'):
            assert b.evaluate('!__ctx.puppet'), '両方とも写しになった'
            print('初期同期中に進行役が交代', flush=True)
            a,b=b,a
            AB=(a,b)
            same_ids(a,b,AB,'初期の引きつぎ後')
            assert a.evaluate('__ctx.crowd===1.6 && !__ctx.puppet')
        # 人数の 補正を 外して 同じ ロールで わかせると、同じ 種類の 敵の HP は 1/1.6
        ratio = a.evaluate(f"""()=>{{const c=window.__ctx,old={{}};for(const e of {ALIVE})if(e.pk&&!e.d.loot)old[e.k]=e.max;
          const seen=new Set(c.foesList);c.crowd=1;window.__wave(0,8);window.__wave(1,8);window.__step(2);c.crowd=1.6;
          for(const e of c.foesList)if(!seen.has(e)&&e.pk&&old[e.k])return old[e.k]/e.max;return 0}}""")
        assert abs(ratio - 1.6) < .01, ratio
        step(AB, 6, 6); same_ids(a, b, AB, '足した あと')
        far = a.evaluate(f"()=>Object.fromEntries({ALIVE}.map(e=>[e.id,[e.x,e.z,e.hp,e.max]]))")
        off = b.evaluate("""(A)=>{let m=0;for(const e of window.__ctx.foesList){const q=A[e.id];if(!q||e.hp<=0)continue;m=Math.max(m,Math.hypot(e.x-q[0],e.z-q[1]));if(Math.abs(e.max-q[3])>.2)throw Error('max '+e.id)}return m}""", far)
        assert off < 2.5, off

        print('  2 ゲストが 当てる', flush=True)
        # 2 ゲストが 当てる：手元の HP は すぐ へり、ホストでも へる。もどって 見えない
        tid = b.evaluate(f"()=>{{const e={ALIVE}.find(e=>!e.d.loot&&e.drop<=0);const d=e.hp*.4;window.__hit(e,d,1,0,'atk',{{depth:0}});return [e.id,e.hp,e.max]}}")
        lo = tid[1]
        for _ in range(12):
            step(AB, 3)
            hb = b.evaluate("(i)=>window.__ctx.foesList.find(e=>e.id===i).hp", tid[0])
            assert hb <= lo + tid[2] * .002 + .05, ('HP が もどった', hb, lo)
        ha = a.evaluate("(i)=>window.__ctx.foesList.find(e=>e.id===i).hp", tid[0])
        assert abs(ha - lo) < tid[2] * .01 + .2, ('ホストの HP', ha, lo)

        print('  3 ゲストが たおす', flush=True)
        # 3 ゲストが たおす：ホストでも 消える・2人とも 落とし物・ホストの ゲージが 進む
        # ゲストのとどめはホスト確認後に計上される。前の撃破を次の基準に混ぜない。
        damage=[pg.evaluate('__ctx.B.S.atk') for pg in AB]
        for pg in AB: pg.evaluate("__ctx.B.S.atk=0")
        before=b.evaluate('[__ctx.kills,__ctx.REP.kills]')
        g0, k0 = a.evaluate("window.__ctx.R.gauge"), a.evaluate("window.__ctx.kills")
        b.evaluate("(i)=>{const e=window.__ctx.foesList.find(e=>e.id===i);window.__hit(e,e.hp+5,1,0,'atk',{depth:0})}", tid[0])
        until(AB, a, "(i)=>!window.__ctx.foesList.some(e=>e.id===i&&e.hp>0)", 'ホストで たおれる', arg=tid[0])
        assert a.evaluate("window.__ctx.kills") == k0 + 1 and a.evaluate("window.__ctx.R.gauge") > g0
        # ホストが たおす：ゲストでも 消える（経験は 2人とも・自分の「たおした」効果は 出ない）
        until(AB,b,"i=>!__ctx.foesList.some(e=>e.id===i&&e.hp>0)",'ゲストの撃破確定',arg=tid[0])
        kb,rb=b.evaluate('[__ctx.kills,__ctx.REP.kills]')
        assert [kb,rb]==[before[0]+1,before[1]+1],(before,kb,rb)
        hid = a.evaluate(f"()=>{{const e={ALIVE}.find(e=>!e.d.loot&&e.drop<=0);window.__hit(e,e.hp+5,0,1,'atk',{{depth:0}});return e.id}}")
        until(AB, b, "(i)=>!window.__ctx.foesList.some(e=>e.id===i&&e.hp>0)", 'ゲストで たおれる', arg=hid)
        after=b.evaluate('[__ctx.kills,__ctx.REP.kills]')
        assert after==[kb+1,rb],(kb,rb,after)
        for pg,atk in zip(AB,damage): pg.evaluate('value=>{__ctx.B.S.atk=value}',atk)
        same_ids(a, b, AB, 'たおした あと')

        print('  4 状態', flush=True)
        # 4 状態：ゲストが こおらせる → ホストの 敵が 止まる
        fid = b.evaluate(f"()=>{{const e={ALIVE}.find(e=>!e.d.loot&&e.drop<=0);e.frz=3;window.__ctx.onStatus(e,'frz');return e.id}}")
        until(AB, a, "(i)=>window.__ctx.foesList.find(e=>e.id===i).frz>0", 'ホストで こおる', arg=fid)

        print('  5 敵の 攻撃', flush=True)
        # 5 敵の 攻撃：ゲストの そばの 敵は ゲストを ねらい、ゲストが ダメージを 受ける（ホストは 受けない）
        a.evaluate("()=>{window.__ctx.P.pos.set(-13,0,-20)}")
        b.evaluate(f"()=>{{const c=window.__ctx,e={ALIVE}.find(e=>!e.d.loot&&e.d.act!=='idle');c.P.pos.set(e.x+.6,0,e.z);c.B.S.atk=0;c.REP.loss=null}}")
        la = a.evaluate("()=>{const l=window.__ctx.REP.loss;return l?l.total:0}")
        until(AB, b, "()=>{const l=window.__ctx.REP.loss;return !!l&&l.total>0}", 'ゲストが 攻撃を 受ける', tries=200)
        assert a.evaluate("()=>{const l=window.__ctx.REP.loss;return l?l.total:0}") == la
        assert a.evaluate(f"{ALIVE}.some(e=>e.tg&&e.tg!==window.__ctx.P)")
        a.screenshot(path=str(OUT / 'world-1-host.png')); b.screenshot(path=str(OUT / 'world-2-guest.png'))

        print('  6 ロール', flush=True)
        # 5b 攻撃の 種類ごと：撃つ（弾は ゲストの 画面で 飛んで 当たる）・たたきつけ（範囲）・突進。ホストが ゲストの 足もとに わかせる
        for kind, move in (('shooter', '飛び道具'), ('golem', 'たたきつけ'), ('boar', '突進')):
            pos = a.evaluate(f"()=>{{const e={ALIVE}.find(e=>!e.d.loot&&e.drop<=0&&e.d.act!=='idle');return [e.x,e.z,e.dim]}}")
            b.evaluate("(p)=>{const c=window.__ctx;c.P.pos.set(p[0],0,p[1]);c.REP.loss=null}", pos)
            a.evaluate("window.__ctx.R.gauge=0")   # この 段の 間に ロールが 始まらない ように
            fid = a.evaluate("([k,p])=>{const e=window.__foe(k,p[2],p[0],p[1],null,0,true);window.__step(1);return e.id}", [kind, pos])
            until(AB, b, "(m)=>{const l=window.__ctx.REP.loss;return !!l&&[...l.sources.keys()].some(k=>k.endsWith(m))}", 'ゲストが 受ける：' + move, tries=400, arg=move)
            a.evaluate("(i)=>{const e=window.__ctx.foesList.find(e=>e.id===i);if(e&&e.hp>0)window.__hit(e,e.hp+5,0,0,'atk',{depth:0})}", fid)
        assert a.evaluate("()=>{const l=window.__ctx.REP.loss;return l?l.total:0}") == la
        # 6 ロール：ホストの ゲージで 2人とも 警告・同じ 3択。ゲストだけ 投票 → その 札に なる・同じ 島
        b.evaluate("window.__ctx.P.pos.set(13,0,-20)")
        a.evaluate("window.__ctx.R.gauge=1")
        until(AB, b, "window.__ctx.R.phase==='warn'", 'ゲストも 警告')
        ca, cb = a.evaluate("window.__ctx.R.cands.join()"), b.evaluate("window.__ctx.R.cands.join()")
        assert ca == cb and a.evaluate("window.__ctx.R.side") == b.evaluate("window.__ctx.R.side"), (ca, cb)
        side = a.evaluate("window.__ctx.R.side")
        for pg in AB: pg.evaluate("(s)=>window.__ctx.P.pos.set(s?-8:8,0,6)", side)   # くずれない 側へ
        step(AB, 30, 2)   # 札が 落ちて くる
        b.evaluate("document.querySelectorAll('#signs .sign')[2].click()")
        want = cb.split(',')[2]
        until(AB, a, "(w)=>window.__ctx.R.mate===w", 'ホストに 投票が 届く', arg=want)
        until(AB, a, "document.querySelectorAll('#signs .sign')[2].classList.contains('mate')", 'ホストの 札に 相手の しるし')   # 札は 次の こまで 書きかわる
        a.screenshot(path=str(OUT / 'world-3-vote.png'))
        until(AB, a, "window.__ctx.R.phase==='hunt'&&window.__ctx.R.roll===1", 'ホストが 次の ロールへ', tries=300)
        until(AB, b, "window.__ctx.R.phase==='hunt'&&window.__ctx.R.roll===1", 'ゲストも 次の ロールへ', tries=300)
        world = [pg.evaluate("()=>[0,1].map(i=>window.__sides(i)).join('|')") for pg in AB]
        assert world[0] == world[1] and want in world[0], world
        same_ids(a, b, AB, '作りかわった あと')

        print('  7 そろえ直し', flush=True)
        # 7 写しが 敵を 見うしなう：まとめに 知らない 敵が つづく → そろえ直しで もどる
        # 復元を待つ間に対象を倒さない。両側の攻撃力はこの段が終われば戻す。
        power = [pg.evaluate('()=>{const s=__ctx.B.S,v=s.atk;s.atk=0;return v}') for pg in AB]
        try:
            candidates = a.evaluate(f"()=>{ALIVE}.filter(e=>e.pk&&!e.d.loot&&e.drop<=0).sort((x,y)=>y.hp-x.hp).map(e=>e.id)")
            lost = b.evaluate(f"""ids=>{{
              const live=new Map({ALIVE}.filter(x=>x.drop<=0).map(x=>[x.id,x]));
              const e=live.get(ids.find(i=>live.has(i)));
              if(!e)throw Error('両画面で生きている敵がいない');
              e.hp=0;e.dead=-1;__step(1);
              if(__ctx.foesList.some(x=>x.id===e.id))throw Error('敵が消えていない '+e.id);
              return e.id;
            }}""", candidates)
            until(AB, b, "(i)=>window.__ctx.foesList.some(e=>e.id===i&&e.hp>0)", f'見うしなった 敵 {lost} が もどる', arg=lost)
            assert a.evaluate(f"i=>{ALIVE}.some(e=>e.id===i)", lost), ('復元対象が進行役から消えた',lost)
            same_ids(a, b, AB, '見うしなった あと')
        finally:
            for pg, atk in zip(AB,power): pg.evaluate('v=>{__ctx.B.S.atk=v}',atk)
        # 7b つなぎ直し：ゲストの つなぎを 切って もどす → 受けそこねた 敵も そろう
        disconnect(b, a, '7b ゲストB切断')
        a.evaluate("window.__wave(0,5);window.__wave(1,5)"); step((a,), 6, 4)
        reconnect(b,a)
        same_ids(a, b, AB, 'つなぎ直した あと')

        print('  8 ボス', flush=True)
        # 8 ボス：10ロールめは ボスの 3択 → 2人とも 同じ ボス。ゲストが たおす → ホストの ロールが 進み、2人とも 解放
        for pg in AB: pg.evaluate("window.__ctx.R.roll=9")
        a.evaluate("window.__ctx.R.gauge=1")
        until(AB, b, "window.__ctx.R.phase==='warn'", 'ボスの 3択')
        side = a.evaluate("window.__ctx.R.side")
        for pg in AB: pg.evaluate("(s)=>window.__ctx.P.pos.set(s?-8:8,0,6)", side)
        until(AB, a, "window.__ctx.R.phase==='boss'", 'ボス戦', tries=300)
        until(AB, b, "window.__ctx.R.phase==='boss'&&!!(window.__ctx.bigs||[]).find(e=>e.big&&e.big.boss&&e.hp>0)", 'ゲストにも ボス', tries=300)
        boss = [pg.evaluate("()=>{const e=window.__ctx.bigs.find(e=>e.big&&e.big.boss&&e.hp>0);return e.k+':'+Math.round(e.max)}") for pg in AB]
        assert boss[0] == boss[1], boss
        step(AB, 20, 3)
        b.evaluate("()=>{const e=window.__ctx.bigs.find(e=>e.big&&e.big.boss&&e.hp>0);window.__hit(e,e.hp+5,0,0,'atk',{depth:0})}")
        until(AB, a, "window.__ctx.R.phase==='warn'&&window.__ctx.R.cands.includes('home')", 'ボスの あとの 3択')
        until(AB, b, "window.__ctx.R.phase==='warn'&&window.__ctx.R.cands.includes('home')", 'ゲストも ボスの あとの 3択')
        assert all(pg.evaluate("window.__SAVE.unlock") == 10 for pg in AB)
        # 帰還の地に 決まると 敵が 出なく なる（#141）。引きつぎは 敵の いる 世界で 見るので、2人で 帰還の地 いがいに 投票する
        step(AB, 30, 2)   # 札が 落ちて くる
        safe(AB)   # くずれない 側で 待つ
        for pg in AB: pg.evaluate("()=>{const i=window.__ctx.R.cands.findIndex(k=>k!=='home');document.querySelectorAll('#signs .sign')[i].click()}")
        until(AB, a, "window.__ctx.R.phase==='hunt'&&window.__ctx.R.pick!=='home'", 'ボスの あと ふつうの 世界へ', tries=300)

        print('  9 引きつぎ', flush=True)
        # 9 引きつぎ（切れた）：ホストの つなぎが 切れて 何も 届かない → ゲストが 計算を 引きつぐ。ホストは もどって 来たら 写しに なり、同じ 敵・同じ 島に そろう
        net = b.evaluate("[...document.querySelectorAll('#app>div')].map(e=>e.textContent).filter(t=>t.includes('おくれ')).join()")
        safe(AB)
        assert b.evaluate('!!__ctx.puppet'), '切断前にゲストが計算側になった'
        run = a.evaluate('__link.cur()')
        assert run > 0 and b.evaluate('__link.cur()') == run
        disconnect(a, b, '9 ホストA切断', abrupt=True)
        b.evaluate("window.__wave(0,4);window.__wave(1,4)"); step(AB, 6, 4)   # はなれて いる 間に 2人の 世界は ずれる
        reconnect(a,b)
        until(AB, a, "!!window.__ctx.puppet", 'もどった ホストは 写しに なる')
        assert b.evaluate("!window.__ctx.puppet")
        same_ids(a, b, AB, 'ホストが もどった あと')
        world2 = [pg.evaluate("()=>[0,1].map(i=>window.__sides(i)).join('|')+window.__ctx.R.roll+window.__ctx.R.phase") for pg in AB]
        assert world2[0] == world2[1], world2

        # 10 引きつぎ（終えた）：計算して いる 人が 冒険を 終える → もう 1人が すぐ 引きつぐ（敵は その まま 動き、ロールも 進む・次の ロールから 1人ぶん）
        print('  10 終了と引きつぎ', flush=True)
        joined = "r => __link.s.on && __link.cur()===r && __link.mate()?.on && __link.mate().run===r"
        wait_room(a, b, joined, '10 A復帰', run)
        wait_room(b, a, joined, '10 B復帰', run)
        safe(AB); na = a.evaluate(f"{ALIVE}.length")
        b.evaluate("window.__endRun()")
        assert b.evaluate("__ctx.mode==='base' && __link.cur()===0"), '10 B終了失敗'
        wait_room(a, b, "r => __link.s.on && __link.cur()===r && __link.mate()?.run===0", '10 B終了→A', run)
        until((a,), a, "!window.__ctx.puppet", '終えた あとを 引きつぐ')
        assert a.evaluate(f"{ALIVE}.length") >= na - 1 and a.evaluate("window.__ctx.crowd") == 1.6
        r0 = a.evaluate("window.__ctx.R.roll")
        until((a,), a, "(r)=>window.__ctx.R.roll>r&&(window.__ctx.R.phase==='hunt'||window.__ctx.R.phase==='boss')", '引きついで ロールが 進む', tries=500, arg=r0)
        assert a.evaluate("window.__ctx.crowd") == 1
        a.evaluate("window.__tune.spawnPerSec=1.2;window.__ctx.P.pos.set(0,0,0)")
        m0 = a.evaluate(f"()=>{ALIVE}.map(e=>e.id+':'+e.x.toFixed(1)).join()")
        step((a,), 40, 3)
        assert a.evaluate(f"()=>{ALIVE}.map(e=>e.id+':'+e.x.toFixed(1)).join()") != m0, '引きついだ 敵が 動かない'
        a.screenshot(path=str(OUT / 'world-4-takeover.png'))
        a.evaluate("window.__endRun()")
        for pg, other in ((a,b),(b,a)):
            wait_room(pg, other, "() => __link.s.phase==='lobby'", '10 ロビー復帰', run)
        assert not errors, errors
        print('OK ペアの 世界と 敵：はじめの 敵', n0, '・島', world[0], '・ボス', boss[0], '・', net.split('・', 5)[-1]); br.close()
    except Exception:
        print('ページの エラー：', errors); raise
