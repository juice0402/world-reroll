#!/usr/bin/env python3
"""Game Center の 実績の バッジを ゲームの アイコン（箱を 積んだ 絵）から 作る（1024x1024・RGB・すきとおりなし・字なし）。

使い方:  python3 tools/badges.py          → docs/kobo/achievements/<id>.png と、ならべた 見本 tools/out/badges.png
表:      BADGES（実績の id・アイコンの id〔game/data/iconmodels.js〕・地の 色）。実績の 表は docs/kobo/gamecenter.json・game/gamecenter.js
いる物:  Python の playwright（chromium）と Pillow
"""
import asyncio, base64, functools, http.server, io, json, pathlib, threading
from PIL import Image
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'docs' / 'kobo' / 'achievements'
BADGES = [   # id・アイコン・地の 色（かんたん＝緑・ふつう＝青・むずかしい＝紫・やりこみ＝金・かくし＝夜）
    ('reroll_first', 'ironSword', '#3f8f5a'), ('reroll_ten', 'shock', '#3f8f5a'),
    ('reroll_boss', 'horn', '#3b6fa8'), ('reroll_home', 'gleaf', '#3b6fa8'),
    ('reroll_pair', 'heartLocket', '#b5567e'), ('reroll_home5', 'luckyCharm', '#6a4fa3'),
    ('reroll_crowd', 'blast', '#6a4fa3'), ('reroll_deep', 'featherPin', '#b98a2c'),
    ('reroll_roll30', 'frostRing', '#b98a2c'), ('reroll_roll50', 'amberBlade', '#b98a2c'),
    ('reroll_echo', 'royalJelly', '#2c3654'), ('reroll_lords', 'giantCore', '#2c3654'), ('reroll_rare', 'starShard', '#2c3654'),
]
DRAW = """async (list) => {
  const { iconURL } = await import('/game/icons.js'), out = {};
  const load = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
  for (const [id, icon, col] of list) {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    const bg = g.createRadialGradient(512, 430, 60, 512, 512, 760); bg.addColorStop(0, '#ffffff'); bg.addColorStop(.18, col); bg.addColorStop(1, '#14121f');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = '#ffffff14'; for (let k = 0; k < 9; k++) for (let j = 0; j < 9; j++) if ((k + j) % 2) g.fillRect(k * 128 - 64, j * 128 - 64, 128, 128);   // うすい 市松
    g.strokeStyle = '#f6dd9a'; g.lineWidth = 26; g.strokeRect(45, 45, 934, 934); g.strokeStyle = '#7a5a1f'; g.lineWidth = 8; g.strokeRect(70, 70, 884, 884);
    const im = await load(iconURL(icon)); g.imageSmoothingEnabled = false;
    g.shadowColor = '#0009'; g.shadowBlur = 40; g.shadowOffsetY = 26; g.drawImage(im, 162, 150, 700, 700);
    out[id] = c.toDataURL('image/png');
  }
  return out;
}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(); await pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?scene=home'); await pg.wait_for_timeout(3500)
        got = await pg.evaluate(DRAW, [list(x) for x in BADGES]); await b.close()
    srv.shutdown(); OUT.mkdir(parents=True, exist_ok=True); ims = []
    for id, _, _ in BADGES:
        im = Image.open(io.BytesIO(base64.b64decode(got[id].split(',')[1]))).convert('RGB'); im.save(OUT / f'{id}.png', optimize=True); ims.append(im)
    sheet = Image.new('RGB', (5 * 210 + 10, 3 * 210 + 10), '#222231')
    for i, im in enumerate(ims):
        sheet.paste(im.resize((200, 200), Image.LANCZOS), (10 + (i % 5) * 210, 10 + (i // 5) * 210))
    (ROOT / 'tools' / 'out').mkdir(parents=True, exist_ok=True); sheet.save(ROOT / 'tools' / 'out' / 'badges.png')
    print(f'docs/kobo/achievements/ {len(ims)}枚・tools/out/badges.png')


if __name__ == '__main__':
    asyncio.run(main())
