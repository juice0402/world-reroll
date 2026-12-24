"""ペアの 点検の 共通：拠点から「ペアで あそぶ」の ページ（部屋を 作る ボタンが 見える 所）まで 行く。

なぜ：出撃 → ペアを 間を あけずに 2回 押す 形だと、速い 機械（GitHub Actions）で 2回目が 通らず、
部屋を 作る ボタンを 60秒 待って 落ちる ことが あった（12/24・自動の 点検の 1回目）。
ここでは「見えるまで、いま 押せる ほうを 押す」。行けなかった ときは、いまの 画面を 書いて 落ちる。
"""
MAKE = '[data-a=pairMake]'
PAIR = '.card[data-a=nav][data-p=pair]'
GO = '[data-a=nav][data-p=go]'


def to_pair(page, tries=24):
    for _ in range(tries):
        if page.locator(MAKE).count():
            return page
        for sel in (PAIR, GO):
            b = page.locator(sel).first
            if b.count() and b.is_visible():
                b.click(); break
        page.wait_for_timeout(500)
    now = page.evaluate("()=>({url:location.href,page:document.getElementById('bpage')?.className,text:(document.getElementById('bpage')?.innerText||'').slice(0,240),mode:window.__ctx?.mode})")
    raise AssertionError('ペアの ページへ 行けない：' + str(now))
