#!/usr/bin/env python3
"""重さをはかる：場面ごとに、起動の秒・描く回数（影もふくむ）・三角の数・1こまの計算・1回描く時間。

使い方:  python3 tools/perf.py [場面 ...]   （場面を書かないと start horde）
出力:    1場面1行と、出口（index.html＋engine＋game＋assets の js・css）の大きさ・音（mp3）の大きさ。描く時間はこの PC のソフト描画なので、前とあとの くらべ用
"""
import asyncio, pathlib, sys
from playwright.async_api import async_playwright
from shot import serve, ROOT

PROBE = '''async () => {
  const c = window.__ctx, r = c.stage.renderer, sc = c.stage.scene, cam = c.stage.cam;
  const vs = () => window.__vox && window.__vox.sync();
  vs(); r.render(sc, cam); const info = r.info.render, calls = info.calls, tris = info.triangles;
  let meshes = 0; sc.traverse(o => { if (o.isMesh && o.visible && o.material.visible !== false) meshes++; });
  let t = performance.now(); window.__step(100); const tick = (performance.now() - t) / 100;
  t = performance.now(); for (let i = 0; i < 10; i++) { vs(); r.render(sc, cam); } r.getContext().finish(); const draw = (performance.now() - t) / 10;
  return { calls, tris, meshes, tick, draw, boot: window.__boot || 0 };
}'''


def size():
    n = sum(f.stat().st_size for d in ['engine', 'game', 'assets'] for f in (ROOT / d).rglob('*') if f.is_file() and f.suffix in ('.js', '.css'))
    return n + (ROOT / 'index.html').stat().st_size


def snd():   # 音（assets/snd/）は べつに数える：最初の タッチの あとに 読む
    return sum(f.stat().st_size for f in (ROOT / 'assets').rglob('*.mp3')) if (ROOT / 'assets').exists() else 0


async def main(scenes):
    srv = serve(); port = srv.server_address[1]; errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for s in scenes:
            pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
            pg.on('pageerror', lambda e, s=s: errs.append(f'{s}: {e}'))
            t0 = await pg.evaluate('0') or 0
            await pg.goto(f'http://127.0.0.1:{port}/index.html?scene={s}&dev=1')
            await pg.wait_for_function('window.__ctx && document.getElementById("loading").hidden')
            boot = await pg.evaluate('performance.now()')
            await pg.wait_for_timeout(1500)
            m = await pg.evaluate(PROBE)
            print(f"{s:8} 起動{boot / 1000:.2f}秒  描く回数{m['calls']}  三角{m['tris']}  箱{m['meshes']}  計算{m['tick']:.2f}ms/こま  描く{m['draw']:.0f}ms")
            await pg.close()
        await b.close()
    srv.shutdown()
    print(f'出口の大きさ {size() / 1024:.0f}KB（ほかに 音 {snd() / 1024:.0f}KB・最初の タッチの あとに 読む）')
    print('\n'.join(errs[:10]) if errs else 'エラーなし')


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1:] or ['start', 'horde']))
