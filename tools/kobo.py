#!/usr/bin/env python3
"""ゲーム工房に 出す 絵を 本物の 画面から 作る（表紙 800x1200・画面の 絵 3枚 480x720）。

使い方:  python3 tools/kobo.py            → docs/kobo/cover.png・shot1.png〜shot3.png
         python3 tools/kobo.py --back     → 「ゲーム工房にもどる」が 出るかを 見る（tools/out/kobo-back.png・出なければ 終了コード 1）
         python3 tools/kobo.py --icon     → docs/kobo/icon.png（1024・字なし・すきとおりなし。絵は tools/browserIcon.py と 同じ）
         python3 tools/kobo.py --store    → App Store の スクショの 場面（#shot=名前・game/shots.js）を アプリの 包みと 同じ 開き方で 撮って ならべる
                                            （tools/out/store-iphone.png 440x956・store-ipad.png 1032x1376。`--store <フォルダ>` で まとめた 版も 撮れる）
決めた こと（しょーくん 12/25）：表紙＝ホームの ペンギンと 浮き島（ボタンは かくす・ロゴは のこす）
いる物:  Python の playwright（chromium）。場面は ?scene=（game/scenes.js）
"""
import asyncio, functools, http.server, pathlib, sys, threading
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
KOBO = ROOT / 'docs' / 'kobo'
HIDE = "document.querySelectorAll('#base #openGuide,#base .ico.tr,#base .hbtns,#base .gold.go,#base .bh').forEach(e=>e.style.visibility='hidden')"
# 名前・場面・画面の 幅・高さ・倍率・撮る 前に 動かす 文
SHOTS = [
    ('cover.png', 'home', 400, 600, 2, HIDE),      # 表紙 800x1200
    ('shot1.png', 'b_mage', 400, 600, 1.2, ''),    # 戦い（敵の むれ・ダメージの 数字）
    ('shot2.png', 'danger', 400, 600, 1.2, ''),    # 片側が くずれる 前
    ('shot3.png', 'smith', 400, 600, 1.2, ''),     # お店（鍛冶屋）
]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


STORE = ['battle', 'choose', 'fall', 'boss', 'home', 'gear']   # game/shots.js の SHOTS と 同じ ならび
SIZES = {'iphone': (440, 956), 'ipad': (1032, 1376)}


async def store(root):
    """アプリの 包み（ios-kobo の shots.py）と 同じ 道：ページを 開く → location.hash='shot=名前' → 待つ → 撮る"""
    from PIL import Image
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = ROOT / 'tools' / 'out'; out.mkdir(parents=True, exist_ok=True); errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for kind, (w, h) in SIZES.items():
            ims = []
            for name in STORE:
                cx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True, locale='ja')
                pg = await cx.new_page(); pg.on('pageerror', lambda e, n=name: errs.append(f'{kind} {n}: {e}'))
                await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); await pg.wait_for_timeout(400)
                await pg.evaluate(f"location.hash='shot={name}'"); await pg.wait_for_timeout(6000)
                f = out / f'store-{kind}-{name}.png'; await pg.screenshot(path=str(f)); ims.append(Image.open(f)); await cx.close()
            sheet = Image.new('RGB', (sum(i.width for i in ims) + 10 * (len(ims) - 1), h), 'white'); x = 0
            for i in ims:
                sheet.paste(i, (x, 0)); x += i.width + 10
            sheet.save(out / f'store-{kind}.png'); print(f'tools/out/store-{kind}.png', ' '.join(STORE))
        await b.close()
    srv.shutdown(); print('\n'.join(errs[:10]) if errs else 'エラーなし')
    return 1 if errs else 0


async def main(back, icon=False):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?scene='
    ok = True
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        if icon:
            import io
            from PIL import Image
            from browserIcon import RENDER
            KOBO.mkdir(parents=True, exist_ok=True)
            pg = await b.new_page()
            await pg.route('**/icon-test', lambda r: r.fulfill(content_type='text/html', body='<!doctype html><title>icon</title>'))
            await pg.goto(url.replace('index.html?scene=', 'icon-test')); await pg.evaluate(RENDER)
            async with pg.expect_download(timeout=8000) as dl:
                await pg.evaluate('draw(1024)')
            raw = pathlib.Path(await (await dl.value).path()).read_bytes()
            Image.open(io.BytesIO(raw)).convert('RGB').save(KOBO / 'icon.png'); print('docs/kobo/icon.png')
        elif back:
            out = ROOT / 'tools' / 'out'; out.mkdir(parents=True, exist_ok=True)
            for home, want in (('/kobo/penguin-reroll', 1), ('', 0), ('//evil.example', 0)):
                cx = await b.new_context(viewport={'width': 390, 'height': 844})
                await cx.add_init_script(f'window.KOBO_HOME={home!r}' if home else '')
                pg = await cx.new_page(); await pg.goto(url + 'set'); await pg.wait_for_timeout(2500)
                n = await pg.locator('[data-web=kobo]').count()
                print(f"KOBO_HOME={home or 'なし'} → ボタン {n}こ（ねらい {want}）")
                ok = ok and n == want
                if home and n:
                    await pg.locator('[data-web=kobo]').scroll_into_view_if_needed()
                    await pg.screenshot(path=str(out / 'kobo-back.png'))
                    await pg.locator('[data-web=kobo]').click(); await pg.wait_for_timeout(500)
                    path = await pg.evaluate('location.pathname')
                    print('押した あとの 場所：', path); ok = ok and path == home
                await cx.close()
        else:
            KOBO.mkdir(parents=True, exist_ok=True)
            for name, scene, w, h, dsf, js in SHOTS:
                cx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf)
                pg = await cx.new_page(); await pg.goto(url + scene); await pg.wait_for_timeout(3500)
                if js:
                    await pg.evaluate(js); await pg.wait_for_timeout(300)
                await pg.screenshot(path=str(KOBO / name)); print('docs/kobo/' + name)
                await cx.close()
        await b.close()
    srv.shutdown()
    return 0 if ok else 1


if __name__ == '__main__':
    sys.path.insert(0, str(ROOT / 'tools'))
    if '--store' in sys.argv:
        i = sys.argv.index('--store'); d = sys.argv[i + 1] if len(sys.argv) > i + 1 else ''
        sys.exit(asyncio.run(store(pathlib.Path(d).resolve() if d else ROOT)))
    sys.exit(asyncio.run(main('--back' in sys.argv, '--icon' in sys.argv)))
