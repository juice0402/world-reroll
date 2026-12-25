#!/usr/bin/env python3
"""まとめた 版（node tools/bundle/build.mjs の 出力）が、main と 同じに 開くかを 見る。

使い方:  python3 tools/bundle/check.py [出した フォルダ] [--webkit] [--shot]
         フォルダを 書かないと tools/out/bundle
見る物:  場面ごとに ①ページの エラーが ない ②game/・engine/ を 読みに 行って いない ③読めない ファイルが ない
         ④よみこみの 幕が 消える ⑤3D の 画面が まっ黒・1色で ない ⑥ゲームの 窓口（window.__reroll など）の 名前が main と 同じ
         ⑦本物の 操作で 1回 通す（はじめの 画面 → 出撃 → スティックで 動く → 一時停止 → ひらきなおす → ホームから 出撃 → 冒険を 終了 → 結果 → セーブが のこる）
         いまある 画面の 点検（tools/*.py）は ページの 中から game/ の モジュールを 読むので、まとめた 版には 使えない＝ここは 押すだけで 見る
--shot:  main（上）と まとめた 版（下）を 1枚に ならべて tools/out/bundle-shots.png
いる物:  Python の playwright と Pillow（tools/shot.py と 同じ）
"""
import asyncio, functools, http.server, io, os, pathlib, sys, threading
from PIL import Image, ImageStat
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
SCENES = ['', 'home', 'smith', 'w_volcano_forest', 'res']   # '' ＝ はじめての 人の 画面
SIZE = (390, 844)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(root):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def look(browser, port, scene, built):
    """1場面を 開いて、エラー・読んだ 物・窓口の 名前・絵を 返す"""
    errs, urls, bad = [], [], []
    pg = await browser.new_page(viewport={'width': SIZE[0], 'height': SIZE[1]})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('request', lambda r: urls.append(r.url))
    pg.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    before = set(await pg.evaluate('Object.getOwnPropertyNames(window)'))
    await pg.goto(f'http://127.0.0.1:{port}/index.html' + (f'?scene={scene}' if scene else ''))
    try:
        await pg.wait_for_function("(() => { const l = document.getElementById('loading'); return !l || l.hidden || getComputedStyle(l).display === 'none'; })()", timeout=45000)
    except Exception:
        errs.append('よみこみの 幕が 45秒 たっても 消えない')
    await pg.wait_for_timeout(1500)
    names = sorted(n for n in set(await pg.evaluate('Object.getOwnPropertyNames(window)')) - before if n.startswith('__') or n.startswith('APP_'))
    png = await pg.screenshot()
    await pg.close()
    out = []
    out += [f'エラー：{e[:200]}' for e in errs]
    out += [f'読めない：{b}' for b in bad]
    if built:
        out += [f'game/・engine/ を 読んだ：{u}' for u in urls if '/game/' in u or '/engine/' in u]
    img = Image.open(io.BytesIO(png)).convert('RGB')
    if max(ImageStat.Stat(img).stddev) < 4:
        out.append('画面が ほぼ 1色（描けて いない）')
    return out, names, img, len([u for u in urls if u.startswith('http')])


async def play(browser, port):
    """本物の 操作だけで 1回 通す（モジュールの 中は のぞかない）。だめな 所の 名前を 返す"""
    errs = []
    cx = await browser.new_context(viewport={'width': SIZE[0], 'height': SIZE[1]}, has_touch=True)
    pg = await cx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    battle = "window.__boot && document.getElementById('base').hidden && !document.getElementById('hud').hidden"
    step = 'ひらく'

    async def drag(ms):   # スティックを 右へ たおして、絵が 動いて いるかを 見る
        r = await pg.locator('#stick').bounding_box()
        x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
        a = await pg.screenshot()
        await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 60, y, steps=4)
        await pg.wait_for_timeout(ms)
        b = await pg.screenshot()
        await pg.mouse.up()
        if a == b:
            raise Exception('スティックを たおしても 絵が 変わらない')
    async def press(sels, done, tries=40, gap=450):   # なるまで 押し直す（速い 機械では 描き直しで 1回 消える ことが ある・tools/pairNav.py と 同じ 考え）
        for _ in range(tries):
            if await pg.evaluate(done):
                return
            for q in ([sels] if isinstance(sels, str) else sels):
                if await pg.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.offsetParent!==null&&!e.disabled);if(e)e.click();return !!e}", q):
                    break
            await pg.wait_for_timeout(gap)
        if not await pg.evaluate(done):
            raise Exception('押しても 進まない：' + str(sels))
    shown = "!document.getElementById('pause').hidden"
    try:
        await pg.goto(f'http://127.0.0.1:{port}/index.html', timeout=90000)
        await pg.wait_for_function('window.__boot', timeout=60000)
        await pg.wait_for_timeout(700)
        step = 'はじめの 画面から 出撃'
        await press('[data-a=firstGo]', battle, gap=650)
        await pg.wait_for_timeout(800)
        step = 'スティックで 動く'
        await drag(2500)
        step = '一時停止と 再開'
        await press('#pauseBtn', shown); await press('#pGo', '!(' + shown + ')')
        step = 'ひらきなおして ホーム'
        await pg.reload(timeout=90000)
        await pg.wait_for_function("window.__boot && document.getElementById('base').dataset.p === 'home' && !document.getElementById('base').hidden", timeout=60000)
        await pg.wait_for_timeout(800)
        step = 'ホームから ソロで 出撃'
        await press(['[data-a=solo]', '[data-p=diff]', '[data-p=go]'], battle, gap=700)
        await pg.wait_for_timeout(800)
        await drag(4000)
        step = '冒険を 終了して 結果'
        await press('#pauseBtn', shown)
        await press('#pQuit', "!document.getElementById('base').hidden")
        step = 'セーブが のこる'
        if not await pg.evaluate("!!localStorage.getItem('world-reroll.save.v1')"):
            raise Exception('セーブ world-reroll.save.v1 が ない')
        await pg.wait_for_timeout(600)
    except Exception as e:
        errs.append(f'「{step}」で 止まった：{str(e).splitlines()[0][:160]}')
    await cx.close()
    return errs


async def main(built_dir, webkit, shot):
    if not (built_dir / 'index.html').exists():
        sys.exit(f'{built_dir} に index.html が ない（先に node tools/bundle/build.mjs）')
    a, b = serve(ROOT), serve(built_dir)
    fails, rows = [], []
    async with async_playwright() as p:
        if webkit:
            br = await p.webkit.launch()
        else:
            br = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for s in SCENES:
            dev = await look(br, a.server_address[1], s, False)
            rel = await look(br, b.server_address[1], s, True)
            label = s or 'はじめ'
            fails += [f'[{label}] {x}' for x in rel[0]]
            if dev[0]:
                print(f'（main の ほうにも 出て いる）[{label}] ' + ' / '.join(dev[0])[:300])
            if dev[1] != rel[1]:
                fails.append(f'[{label}] 窓口の 名前が ちがう：main だけ {sorted(set(dev[1]) - set(rel[1]))}・まとめた 版だけ {sorted(set(rel[1]) - set(dev[1]))}')
            print(f'{label:18} 読んだ 数 main {dev[3]:3} → まとめた 版 {rel[3]:3}')
            rows.append((dev[2], rel[2]))
        for name, port in (('main', a.server_address[1]), ('まとめた 版', b.server_address[1])):
            got = await play(br, port)
            print(f'通しの 操作（{name}）：' + ('OK' if not got else ' / '.join(got)[:400]))
            if got and name != 'main':
                fails += [f'[通しの 操作] {x}' for x in got]
            elif got:
                fails.append('[通しの 操作] main の ほうで 止まった（点検の 手順が 古い＝tools/bundle/check.py の play を 直す）：' + ' / '.join(got)[:500])
        await br.close()
    if shot:
        sheet = Image.new('RGB', (SIZE[0] * len(rows), SIZE[1] * 2), '#000')
        for i, (d, r) in enumerate(rows):
            sheet.paste(d, (SIZE[0] * i, 0)); sheet.paste(r, (SIZE[0] * i, SIZE[1]))
        out = ROOT / 'tools' / 'out' / 'bundle-shots.png'
        sheet.resize((sheet.width // 2, sheet.height // 2)).save(out)
        print(f'ならべた 絵：{out}（上 main・下 まとめた 版）')
    if fails:
        if os.environ.get('GITHUB_ACTIONS'):   # ログは 外から 読めないので、注記に のこす（tools/ci/run.mjs と 同じ）
            for x in fails[:9]:
                print('::error title=まとめた版::' + x.replace('%', '%25').replace('\n', ' ')[:900])
        print('\n'.join(['× まとめた 版に 問題'] + fails)); sys.exit(1)
    print(f'OK：まとめた 版は {len(SCENES)}場面と 通しの 操作とも エラーなし（{"WebKit" if webkit else "Chromium"}）')


if __name__ == '__main__':
    av = [x for x in sys.argv[1:] if not x.startswith('--')]
    asyncio.run(main(pathlib.Path(av[0]).resolve() if av else ROOT / 'tools' / 'out' / 'bundle', '--webkit' in sys.argv, '--shot' in sys.argv))
