"""ペアの ダウンと 蘇生（p18・game/revive.js・仕様 6.2）：2つの 画面で 見る。
  1 ホストが たおれても 冒険は つづく（世界・敵・突発イベントの 拾い物は その まま）   2 ゲストが そばに 3秒 → ホストが 起きる（体力 4割・しばらく 無敵）
  3 はなれると 進みが へる・もどれば 起きる      4 ゲスト（写し）が たおれても 同じ：ホストが 起こす
  5 たおれて いる 側が くずれる → のこった 側へ 運ばれて、起こせる   6 立った まま くずれる 側に いた → 落ちて、のこった 側で 起こせる
  7 「あきらめる」→ 自分だけ 冒険が 終わる・相手は つづく（計算を 引きつぐ）・1人に なった あとは たおれたら 終わる
  8 2人とも たおれた → 2人とも 冒険が 終わる      9 待って いる 間に 相手が 冒険を 終えた → 自分も 終わる
 10 相手が 帰還の 門に 入った → たおれて 待つ 人も いっしょに 帰還成功（どちらが 計算する 側でも）
先に 手元の サーバーを 動かす：cd server && npm i && npm run public && npm run dev
  python3 tools/pairRevive.py [http://127.0.0.1:8799] [--webkit]"""
import sys
from playwright.sync_api import sync_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:8799')
ALIVE = "window.__ctx.foesList.filter(e=>e.hp>0&&!e.fall&&e.id)"
GROUND = "()=>{const s=window.__ctx.fest;return s?s.ground.filter(o=>!o.to).map(o=>(o.n||'番号なし')+':'+(o.id||o.rank)).sort().join():'-'}"
ME = "()=>{const P=window.__ctx.P;return {down:!!P.down,wait:!!P.wait,why:P.why,hp:P.hp,max:P.max,iT:P.iT,t:P.reviveT||0,x:P.pos.x,y:P.pos.y,z:P.pos.z,mode:window.__ctx.mode}}"
MATE_DOWN = "async()=>{const {M}=await import('/game/mate.js');return M.on&&M.down}"
TAG = "()=>{const e=document.getElementById('revive');return e&&!e.hidden?(e.classList.contains('mine')?'mine:':'mate:')+e.children[1].textContent:''}"
DT = .05

def open_page(br, errors, tag):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
    page.goto(BASE + '/?dev=1&net=1'); page.wait_for_function('window.__boot'); page.wait_for_timeout(600)
    page.click('[data-a=nav][data-p=go]'); page.click('[data-a=nav][data-p=pair]')
    return page

def step(pages, n=6, rounds=1, keep=False):
    for _ in range(rounds):
        for pg in pages:   # 点検の 間は 敵に たおされない・ロールは 進めない（keep＝ゲージに さわらない）
            pg.evaluate(f"(keep)=>{{const c=window.__ctx;if(!keep&&!c.puppet&&c.R.phase==='hunt')c.R.gauge=0;window.__step({n},{DT})}}", keep)
        pages[0].wait_for_timeout(120)

def until(pages, pg, js, what, tries=140, arg=None, **kw):
    for i in range(tries):
        if pg.evaluate(js, arg): return i
        step(pages, **kw)
    raise AssertionError('待っても ならない：' + what + ''.join('\n ' + str(p.evaluate(ME)) for p in pages))

def same(a, b, pages, js, what, tries=80):
    for _ in range(tries):
        va, vb = a.evaluate(js), b.evaluate(js)
        if va == vb: return va
        step(pages)
    raise AssertionError(f'そろわない（{what}）：\n A {str(a.evaluate(js))[:600]}\n B {str(b.evaluate(js))[:600]}')

def down(pg): pg.evaluate("async()=>(await import('/game/player.js')).setDown('hp')")
def put(pg, x, z): pg.evaluate("([x,z])=>window.__ctx.P.pos.set(x,0,z)", [x, z])
def onto(pg, other):
    m = other.evaluate(ME); put(pg, m['x'], m['z'])

def start(br, errors):
    for cx in list(br.contexts): cx.close()   # 前の 段の 画面を 閉じる（開いた ままだと 重くて 押せなく なる）
    a, b = open_page(br, errors, 'A'), open_page(br, errors, 'B')
    a.click('[data-a=pairMake]'); a.wait_for_selector('.pbig'); code = a.inner_text('.pbig').strip()
    b.fill('#pcode', code.lower()); b.click('[data-a=pairJoin]'); b.wait_for_selector('.pbig')
    a.wait_for_selector('[data-a=pairGo]:not(.off)'); a.click('[data-a=pairGo]')
    for pg in (a, b):
        pg.wait_for_function("window.__ctx.mode==='battle'&&window.__ctx.pair")
        # 敵は 攻めて こない（こうげき 0・ふやさない）。たおれるのは 点検が たおした ときだけ
        pg.evaluate("()=>{const c=window.__ctx;c.stage.renderer.setPixelRatio(.35);c.paused=true;c.B.S.atk=0;c.B.S.magnet=-1.2;window.__tune.spawnPerSec=0;window.__tune.enemyDmg=0}")
    AB = (a, b)
    until(AB, b, f"()=>{ALIVE}.length>=8", 'はじめの 敵')
    home = [pg.evaluate("[window.__ctx.P.pos.x,window.__ctx.P.pos.z]") for pg in AB]
    return a, b, AB, home

def revive_by(helper, fallen, AB, what):
    """helper が fallen の そばに 行って 起こす。かかった こま数を 返す"""
    onto(helper, fallen); n = 0
    for _ in range(60):
        if not fallen.evaluate(ME)['down']: return n
        step(AB, 4); n += 4
    raise AssertionError('起きない：' + what + ' ' + str(fallen.evaluate(ME)) + ' / ' + str(helper.evaluate(ME)))

def run(p):
    launch = (lambda: p.webkit.launch(executable_path=p.webkit.executable_path)) if '--webkit' in sys.argv else (lambda: p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
    br = launch(); errors = []
    try:
        a, b, AB, home = start(br, errors)
        net = a.evaluate("async()=>{const {NET}=await import('/game/data/net.js');return {sec:NET.reviveSec,hp:NET.reviveHp,grace:NET.downGrace}}")
        need = net['sec'] / DT   # 起きるまでの こま数

        print('  1 ホストが たおれても つづく', flush=True)
        a.evaluate("window.__ctx.fest&&(window.__ctx.fest.nextPower=0)"); step(AB, 6, 4)
        g0 = same(a, b, AB, GROUND, 'たおれる 前の 拾い物'); assert g0 and g0 != '-', g0
        put(b, home[1][0], home[1][1]); put(a, home[0][0] - 6, home[0][1]); step(AB, 6, 2)
        down(a); m = a.evaluate(ME); assert m['down'] and m['wait'], m
        step(AB, 6, 12)   # 3.6秒（いままでは 1.8秒で 冒険が 終わった）
        m = a.evaluate(ME); assert m['mode'] == 'battle' and m['down'] and m['wait'] and m['t'] == 0, m
        assert a.evaluate("!window.__ctx.puppet") and b.evaluate("!!window.__ctx.puppet"), '計算する 人が 入れかわった'
        until(AB, b, MATE_DOWN, 'ゲストから 見て ホストが たおれて いる')
        assert same(a, b, AB, GROUND, 'たおれて いる 間の 拾い物') == g0, '突発イベントが 作り直された'
        same(a, b, AB, f"()=>{ALIVE}.length", 'たおれて いる 間の 敵の 数')
        ta, tb = a.evaluate(TAG), b.evaluate(TAG); assert ta.startswith('mine:') and tb.startswith('mate:'), (ta, tb)

        print('  2 ゲストが 起こす', flush=True)
        n = revive_by(b, a, AB, 'ホスト'); assert need - 8 <= n <= need + 24, ('かかった こま数', n, need)
        m = a.evaluate(ME); assert not m['wait'] and abs(m['hp'] - m['max'] * net['hp']) < m['max'] * .05 and m['iT'] > 0 and m['y'] == 0, m
        until(AB, b, "async()=>{const {M}=await import('/game/mate.js');return M.on&&!M.down}", 'ゲストから 見て 起きた')
        step(AB, 4); assert a.evaluate(TAG) == '' and b.evaluate(TAG) == '', (a.evaluate(TAG), b.evaluate(TAG))

        chain="async()=>{const {life}=await import('/game/reviveState.js');return [life.n,life.sec]}"
        assert same(a,b,AB,chain,'1回目')==[1,3.5]
        print('  3 はなれると へる', flush=True)
        put(b, home[1][0], home[1][1]); step(AB, 6, 2); down(a); step(AB, 6, 2)
        onto(b, a); step(AB, 5, 6)   # 1.5秒
        t1 = a.evaluate(ME)['t']; assert .8 < t1 < net['sec'], t1
        put(b, home[1][0], home[1][1]); step(AB, 5, 8)   # 2秒 はなれる
        m = a.evaluate(ME); assert m['down'] and m['t'] < t1 - .8, (t1, m)
        revive_by(b, a, AB, 'ホスト（2回目）')

        assert same(a,b,AB,chain,'2回目')==[2,4]
        print('  4 ゲストが たおれる', flush=True)
        put(a, home[0][0], home[0][1]); put(b, home[1][0] + 6, home[1][1]); step(AB, 6, 2)
        down(b); step(AB, 6, 12)
        m = b.evaluate(ME); assert m['mode'] == 'battle' and m['down'] and m['wait'], m
        assert b.evaluate("!!window.__ctx.puppet&&!!window.__ctx.fest"), '写しの 突発イベントが 消えた'
        until(AB, a, MATE_DOWN, 'ホストから 見て ゲストが たおれて いる')
        revive_by(a, b, AB, 'ゲスト'); m = b.evaluate(ME); assert abs(m['hp'] - m['max'] * net['hp']) < m['max'] * .05, m

        assert same(a,b,AB,chain,'交互')==[3,4.5]
        def roll_on(msg):
            r0 = a.evaluate("window.__ctx.R.roll")
            a.evaluate("window.__ctx.R.gauge=1;window.__step(1,.05)")
            for _ in range(500):
                if all(pg.evaluate("(r)=>window.__ctx.R.phase==='hunt'&&window.__ctx.R.roll===r+1", r0) for pg in AB): return
                for pg in AB: pg.evaluate("window.__step(6,.05)")
                a.wait_for_timeout(90)
            raise AssertionError('ロールが 進まない：' + msg + ''.join('\n ' + str(pg.evaluate(ME)) + pg.evaluate("' '+window.__ctx.R.phase+' '+window.__ctx.R.roll") for pg in AB))
        side_of = "async()=>{const {sideOf}=await import('/game/field.js');const P=window.__ctx.P.pos;return sideOf(P.x,P.z)}"

        print('  5 たおれて いる 側が くずれる', flush=True)
        side = a.evaluate("window.__ctx.R.next")
        put(a, 8 if side else -8, 6); put(b, -8 if side else 8, 6); step(AB, 6, 2)
        assert a.evaluate(side_of) == side and b.evaluate(side_of) == 1 - side
        down(a); step(AB, 6, 2); roll_on('たおれて いる 側')
        step(AB, 6, 4); m = a.evaluate(ME)
        assert m['mode'] == 'battle' and m['down'] and m['wait'] and m['why'] == 'hp' and m['y'] == 0, m
        assert abs(m["x"])>=10,m
        assert a.evaluate(side_of) == 1 - side, 'のこった 側へ 運ばれて いない'
        assert a.evaluate("async()=>{const {free}=await import('/game/field.js');const P=window.__ctx.P.pos;return free(P.x,P.z,.3)}"), '立てない 所に 運ばれた'
        revive_by(b, a, AB, 'くずれた あとの ホスト')

        assert same(a,b,AB,chain,'再落下')==[4,4.5]
        print('  6 立った まま 落ちる', flush=True)
        side = a.evaluate("window.__ctx.R.next")
        put(b, 8 if side else -8, 6); put(a, -8 if side else 8, 6); step(AB, 6, 2)
        assert b.evaluate(side_of) == side
        roll_on('ゲストが 立って いた 側'); step(AB, 6, 6); m = b.evaluate(ME)
        assert m['mode'] == 'battle' and m['down'] and m['wait'] and m['why'] == 'hp' and m['y'] == 0, m
        assert b.evaluate(side_of) == 1 - side
        revive_by(a, b, AB, '落ちた ゲスト')

        print('  7 あきらめる', flush=True)
        m = a.evaluate(ME); put(b, m['x'] + 6 if abs(m['x'] + 6) < 14 else m['x'] - 6, m['z']); step(AB, 6, 2)
        down(a); step(AB, 6, 3); a.click('#giveUp'); step(AB, 6, 2)
        assert a.evaluate(ME)['wait'], '1回 押しただけで あきらめた'
        a.click('#giveUp')
        until(AB, a, "()=>window.__ctx.mode!=='battle'", 'あきらめた ホストの 冒険が 終わる', tries=120)
        assert a.evaluate("window.__SAVE.last.ok===false"), 'あきらめたのに 帰還成功に なった'
        until((b,), b, "()=>!window.__ctx.puppet", 'ゲストが 計算を 引きつぐ', tries=200)
        assert b.evaluate(ME)['mode'] == 'battle'
        down(b); assert not b.evaluate(ME)['wait'], '1人なのに 待って いる'
        until((b,), b, "()=>window.__ctx.mode!=='battle'", '1人に なった あとは たおれたら 終わる', tries=120)
        assert not errors, errors

        print('  8 2人とも たおれる', flush=True)
        a, b, AB, home = start(br, errors)
        put(a, home[0][0] - 6, home[0][1]); step(AB, 6, 2)
        down(a); step(AB, 6, 6); assert a.evaluate(ME)['wait']
        down(b); assert b.evaluate(ME)['wait']   # まだ 待つ（相手が 起きるかも しれない）
        for pg in AB: until(AB, pg, "()=>window.__ctx.mode!=='battle'", '2人とも たおれたら 終わる', tries=160)
        assert all(pg.evaluate("window.__SAVE.last.ok===false") for pg in AB)
        assert not errors, errors

        print('  9 待って いる 間に 相手が 終える', flush=True)
        a, b, AB, home = start(br, errors)
        put(b, home[1][0] + 6, home[1][1]); step(AB, 6, 2)
        down(b); step(AB, 6, 6); assert b.evaluate(ME)['wait']
        a.evaluate("window.__endRun()")
        until(AB, b, "()=>window.__ctx.mode!=='battle'", '相手が 終えたら 自分も 終わる', tries=200)
        assert b.evaluate("window.__SAVE.last.ok===false"), '相手が あきらめた・終えた だけなのに 帰還成功に なった'
        assert not errors, errors

        print(' 10 相手が 帰還の 門に 入る → いっしょに 帰還', flush=True)
        a, b, AB, home = start(br, errors)
        put(b, home[1][0] + 6, home[1][1]); step(AB, 6, 2)
        down(b); step(AB, 6, 6); assert b.evaluate(ME)['wait']
        a.evaluate("window.__ctx.onReturn()")
        for pg in AB: until(AB, pg, "()=>window.__ctx.mode!=='battle'", '2人とも 帰還する', tries=200)
        assert all(pg.evaluate("window.__SAVE.last.ok===true") for pg in AB), 'たおれて いた 人が 帰還成功に ならない'
        # ぎゃく：ゲスト（写し）が 門に 入り、ホスト（計算する 側）が たおれて 待って いる
        a, b, AB, home = start(br, errors)
        put(a, home[0][0] - 6, home[0][1]); step(AB, 6, 2)
        down(a); step(AB, 6, 6); assert a.evaluate(ME)['wait']
        b.evaluate("window.__ctx.onReturn()")
        for pg in AB: until(AB, pg, "()=>window.__ctx.mode!=='battle'", '2人とも 帰還する（ぎゃく）', tries=200)
        assert all(pg.evaluate("window.__SAVE.last.ok===true") for pg in AB)
        assert not errors, errors
        print('OK ペアの ダウンと 蘇生'); br.close()
    except Exception:
        print('ページの エラー：', errors); raise

if __name__=='__main__':
    with sync_playwright() as p: run(p)
