#!/usr/bin/env python3
"""場面のスクショをスマホの大きさ（390x844）で撮って、横に1枚にならべる。

使い方:  python3 tools/shot.py [場面 ...] [--wait ミリ秒] [--dev] [--size 1180x820] [--click '#bagBtn']（撮る前に 押す・, で いくつも）
         場面を書かないと start choose danger fall build
出力:    tools/out/shots.png と、ページのエラー（なければ「エラーなし」）
いる物:  Python の playwright（chromium）と Pillow。three.js は assets/ から読むので、ネットはいらない
"""
import asyncio, functools, http.server, pathlib, sys, threading
from PIL import Image
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'tools' / 'out'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(Quiet, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def main(scenes, wait, dev, size, click=''):
    srv = serve(); port = srv.server_address[1]; OUT.mkdir(parents=True, exist_ok=True)
    errs, files = [], []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for s in scenes:
            pg = await b.new_page(viewport={'width': size[0], 'height': size[1]})
            pg.on('pageerror', lambda e, s=s: errs.append(f'{s}: {e}'))
            pg.on('console', lambda m, s=s: errs.append(f'{s}: {m.text}') if m.type == 'error' else None)
            q = f'?scene={s}' + ('&dev=1' if dev else '')
            await pg.goto(f'http://127.0.0.1:{port}/index.html{q}')
            await pg.wait_for_timeout(wait)
            for c in filter(None, click.split(',')):
                await pg.click(c); await pg.wait_for_timeout(500)
            f = OUT / f'{s}.png'; await pg.screenshot(path=str(f)); files.append(f)
            await pg.close()
        await b.close()
    srv.shutdown()
    ims = [Image.open(f) for f in files]
    out = Image.new('RGB', (sum(i.width for i in ims) + 10 * (len(ims) - 1), max(i.height for i in ims)), 'white'); x = 0
    for i in ims:
        out.paste(i, (x, 0)); x += i.width + 10
    out.save(OUT / 'shots.png')
    print('tools/out/shots.png', ' '.join(scenes))
    print('\n'.join(errs[:10]) if errs else 'エラーなし')


if __name__ == '__main__':
    a = sys.argv[1:]; wait = 3000; dev = '--dev' in a
    if '--wait' in a:
        i = a.index('--wait'); wait = int(a[i + 1]); del a[i:i + 2]
    click = ''
    if '--click' in a:
        i = a.index('--click'); click = a[i + 1]; del a[i:i + 2]
    size = (390, 844)   # スマホ。iPad は --size 820x1180（たて）・1180x820（よこ）
    if '--size' in a:
        i = a.index('--size'); size = tuple(int(n) for n in a[i + 1].split('x')); del a[i:i + 2]
    a = [x for x in a if x != '--dev']
    asyncio.run(main(a or ['start', 'choose', 'danger', 'fall', 'build'], wait, dev, size, click))
