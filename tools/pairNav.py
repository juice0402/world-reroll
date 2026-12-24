"""ペアの 点検の 共通：拠点から 部屋を 作って 2人で 出撃するまでの「押し方」。

なぜ（12/24・自動の 点検を GitHub Actions で はかって 分かった）：
拠点の ページは、部屋の 知らせが 届くたびに 中身（innerHTML）を 描き直す。マウスの「押す → はなす」の 間に
描き直しが はさまると、押した ボタンが 入れかわって クリックが 1回 消える（しらべでは 8回に 1回）。
手元の おそい 機械では 起きにくく、速い 機械では よく 起きる。入力した コードも 描き直しで 消える。
→ ここでは「なって いるか 見る → まだなら 押す（要素へ じかに click）→ 少し 待つ」を くり返す。
"""
MAKE = '[data-a=pairMake]'
PAIR = '.card[data-a=nav][data-p=pair]'
GO = '[data-a=nav][data-p=go]'
NOW = "()=>({url:location.href,text:(document.getElementById('bpage')?.innerText||'').replace(/\\s+/g,' ').slice(0,200),mode:window.__ctx?.mode,err:document.querySelector('.perr')?.innerText})"


def tap(page, sel):
    """見えて いたら、要素へ じかに click（押す・はなすの 間が ない＝描き直しに 負けない）。押せたら True"""
    return page.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.offsetParent!==null&&!e.disabled);if(e)e.click();return !!e}", sel)


def press_until(page, sels, done, what, tries=40, gap=400, before=None):
    """done（JS の 式）が 本当に なるまで、sels の うち 押せる 物を 押す"""
    for _ in range(tries):
        if page.evaluate(done): return page
        if before: before()
        for s in ([sels] if isinstance(sels, str) else sels):
            if tap(page, s): break
        page.wait_for_timeout(gap)
    if page.evaluate(done): return page
    raise AssertionError(what + '：' + str(page.evaluate(NOW)))


def to_pair(page):
    """拠点 → 出撃 → ペアの ページ（部屋を 作る ボタンが 見える 所）"""
    return press_until(page, (PAIR, GO), f"!!document.querySelector('{MAKE}')", 'ペアの ページへ 行けない')


def make_room(a):
    """部屋を 作って コードを 返す"""
    press_until(a, MAKE, "!!document.querySelector('.pbig')", '部屋を 作れない')
    return a.inner_text('.pbig').strip()


def join_room(b, code):
    """コードを 入れて 入る（描き直しで 消えたら 入れ直す）"""
    def fill():
        if b.evaluate("c=>{const i=document.getElementById('pcode');return !!i&&i.value.toUpperCase()!==c.toUpperCase()}", code): b.fill('#pcode', code)
    return press_until(b, '[data-a=pairJoin]', "!!document.querySelector('.pbig')", '部屋に 入れない', before=fill)


BATTLE = "window.__ctx.mode==='battle'&&!!window.__ctx.pair"


def depart(a, pages):
    """ホストが 出撃を 押して、みんなが 戦闘に 入るまで（押せたら 5秒 待つ＝2回 出撃しない）"""
    for _ in range(20):
        if a.evaluate(BATTLE): break
        if tap(a, '[data-a=pairGo]:not(.off)'):
            try:
                a.wait_for_function(BATTLE, timeout=5000); break
            except Exception:
                pass
        else:
            a.wait_for_timeout(400)
    for pg in pages: pg.wait_for_function(BATTLE)
