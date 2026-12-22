#!/usr/bin/env python3
"""お店の 点検（指南書 45・46 を ほかの お店へ 広げる ときの 決まりを 自動で たしかめる・決まりの 本は docs/SHOPS.md）

使い方:  python3 tools/shopcheck.py               … game/data/shops.js の とおりに 全部の お店
         python3 tools/shopcheck.py --try jeweler  … jeweler を 試しに 46 の 画面に して たしかめる（表は かえない）
見る 所:
  舞台（stage の ある お店）  ① ズームと わくが 鍛冶屋と 同じ（390×844・768×1024）
                              ② 舞台の すきまから うしろが すけない（うしろを 赤紫に して、工房の 中に 1点も 出ない・390×844）
  画面（ui46 の お店・5つの 大きさ・タブ ごと）
                              ③ タブ・一覧・素材の すきまと はしが そろう（2つの タブの さかい＝一覧の 2こ目と 3こ目の さかい）
                              ④ 一覧の はしで 品が 半分 のぞかない  ⑤ 最後の 品を えらんでも 一覧の 見える 所に
                              ⑥ 横に はみ出さない・解放の ボタンまで とどく  ⑦ 解放の 字が 18点 以上  ⑧ 展示が 描けて いる
                              ⑪ 5段の 並び（タブ・一覧・展示・素材・解放。タブが 1つでも 段は ある）と 展示の 高さ（390×844 で 120点 以上）
  解放（ui46 の お店・390×844）⑨ 5回 連打しても 素材は 1回分  ⑩ 待つ あいだに もどると 何も 使わない
出力:    「お店の 点検 OK」か だめな 所の 一覧（終わりの コード 1）。いる 物は shot.py と 同じ
"""
import asyncio, sys
from PIL import Image
from playwright.async_api import async_playwright
from shot import serve, OUT

SIZES = [(390, 844), (360, 740), (375, 667), (768, 1024), (1024, 768)]
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
bad = []
def ng(where, what): bad.append(f'{where}：{what}')

async def page(b, port, shop, w, h, tryk):
    pg = await b.new_page(viewport={'width': w, 'height': h})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(f'http://127.0.0.1:{port}/index.html?scene={shop}&dev=1'); await pg.wait_for_timeout(2200)
    for _ in range(40):   # 品が ふえると 起動が おそい：できあがるまで 待つ
        if await pg.evaluate('!!window.__base3d'): break
        await pg.wait_for_timeout(500)
    if tryk: await pg.evaluate(f"async()=>{{(await import('./game/data/shops.js')).SHOP_LOOK['{tryk}'].ui46=true;(await import('./game/base.js')).render()}}"); await pg.wait_for_timeout(400)
    for e in errs: ng(f'{shop} {w}×{h}', 'エラー ' + e[:80])
    return pg

RECTS = """()=>{const R=e=>e.getBoundingClientRect(),row=document.querySelector('.arow'),rr=R(row),pad=parseFloat(getComputedStyle(row).paddingLeft);
  return {tabs:[...document.querySelectorAll('.atabs button')].map(R).map(r=>[r.left,r.right]),cells:[...row.children].map(R).map(r=>[r.left,r.right]),clip:[rr.left+pad,rr.right-pad],
    mats:[...document.querySelectorAll('.amat')].map(R).map(r=>[r.left,r.right]),sel:(e=>e&&[R(e).left,R(e).right])(row.querySelector('.sel'))}}"""

async def ui(b, port, shop, tryk):
    for w, h in SIZES:
        pg = await page(b, port, shop, w, h, tryk); at = f'{shop} {w}×{h}'
        if not await pg.query_selector('.pnl.at'): ng(at, '46 の 画面に なって いない'); await pg.close(); return
        rows = await pg.evaluate("()=>[[...document.querySelector('.pnl.at').children].map(e=>e.className.split(' ')[0]),document.querySelector('.ashow').getBoundingClientRect().height]")   # ⑪
        if rows[0] != ['atabs', 'arow', 'ashow', 'afoot', 'abtn']: ng(at, f'5段の 並びが ちがう {rows[0]}')
        if w == 390 and h == 844 and rows[1] < 120: ng(at, f'展示が 低い（{rows[1]:.0f}点）')
        ntab = max(1, len(await pg.query_selector_all('.atabs button')))
        for ti in range(ntab):
            if ntab > 1:
                # 負荷が高いと選択演出の開始自体が遅れる。タブの拡縮が終わってから端を測る。
                await pg.evaluate('''async i=>{
                  document.querySelectorAll('.atabs button')[i].click();
                  const tab=document.querySelectorAll('.atabs button')[i];
                  await Promise.allSettled(tab.getAnimations().map(a=>a.finished));
                }''',ti)
            r = await pg.evaluate(RECTS); a = f'{at} タブ{ti + 1}'; l, rr = r['clip']; vis = [c for c in r['cells'] if c[1] > l + .6 and c[0] < rr - .6]
            for c in vis:   # ④（スクロールの 位置は 1点 きざみなので 1点 まで よい）
                if c[0] < l - 1 or c[1] > rr + 1: ng(a, f'一覧の はしで 品が のぞく（{c[0]:.1f}〜{c[1]:.1f}・見える 所 {l:.1f}〜{rr:.1f}）')
            if len(r['tabs']) == 2 and len(vis) >= 4:   # ③
                t = r['tabs']; c = vis
                for x, y, k in [(t[0][0], c[0][0], '左はし'), (t[0][1], c[1][1], 'タブの さかい（左）'), (t[1][0], c[2][0], 'タブの さかい（右）'), (t[1][1], c[3][1], '右はし')]:
                    if abs(x - y) > .6: ng(a, f'{k}が 一覧と ずれる（タブ {x:.1f}・一覧 {y:.1f}）')
                if len(r['mats']) == 2 and (abs(r['mats'][0][1] - t[0][1]) > .6 or abs(r['mats'][1][0] - t[1][0]) > .6): ng(a, '素材の すきまが タブと ずれる')
            await pg.evaluate('''async()=>{
              const cells=document.querySelectorAll('.arow .acell');
              cells[cells.length-1].click();
              const selected=document.querySelector('.arow .acell.sel');
              if (selected) await Promise.allSettled(selected.getAnimations()
                .filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished));
              await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
            }''')
            r = await pg.evaluate(RECTS)   # ⑤
            if not r['sel'] or r['sel'][0] < r['clip'][0] - 1 or r['sel'][1] > r['clip'][1] + 1: ng(a, f"最後の 品を えらぶと 一覧の 外（品 {r['sel']}・見える 所 {r['clip']}）")
        # 品を選ぶと canvas が交換される。描画ループが一巡した後に実際の画素数を判定。
        await pg.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")
        o = await pg.evaluate("""()=>{const d=document.documentElement,p=document.querySelector('.pnl.at'),b=document.querySelector('.abtn button');p.scrollTop=1e6;document.getElementById('base').scrollTop=1e6;
          const k=b.getBoundingClientRect(),c=document.getElementById('aShow'),x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<x.length;i+=16)if(x[i])n++;
          return [d.scrollWidth-innerWidth,k.bottom-innerHeight,b.classList.contains('oct')?parseFloat(getComputedStyle(b).fontSize):99,n]}""")
        if o[0] > 1: ng(at, f'横に {o[0]}点 はみ出す')   # ⑥
        if o[1] > 1: ng(at, '解放の ボタンまで とどかない')
        if o[2] < 18: ng(at, f'解放の 字が {o[2]}点（#base button の font:inherit に 負けて いる）')   # ⑦
        if o[3] < 50: ng(at, '展示が 描けて いない')   # ⑧
        await pg.close()

FLOW = """async(leave)=>{const b=await import('./game/build.js'),B=await import('./game/base.js'),s=ms=>new Promise(r=>setTimeout(r,ms));
  const e=document.querySelector('[data-a=unlock]');if(!e)return 'skip';const id=e.dataset.id,c=B.dataOf(id).cost;delete b.SAVE.own[id];for(const m in c)b.SAVE.mats[m]=c[m]+1;B.render();
  const before=Object.keys(c).map(m=>b.SAVE.mats[m]);for(let i=0;i<5;i++){document.querySelector('[data-a=unlock]')?.click();await s(30);if(leave&&i===0){document.querySelector('[data-a=back]').click();break;}}
  // 描画1回で進める工房の時計は最大50ms。処理が重い場合も仕上げ前に残高を読まない。
  const a=await import('./game/atelier.js'),until=performance.now()+15000;
  while(!leave&&a.forging()&&performance.now()<until)await s(50);
  await s(leave?2600:300);
  if(a.forging())throw Error('解放処理が終了しない '+id);
  if(!leave){
    const cells=[...document.querySelectorAll(".arow [data-a=spick]")];
    const first=cells.findIndex(el=>b.SAVE.own[el.dataset.id]);
    if(first<0||!cells.slice(first).every(el=>b.SAVE.own[el.dataset.id])||!cells.some(el=>el.dataset.id===id&&el.classList.contains("sel")))throw Error("購入後の並び "+id);
  }
  return JSON.stringify([Object.keys(c).map((m,i)=>before[i]-b.SAVE.mats[m]),Object.values(c),!!b.SAVE.own[id]])}"""

async def flow(b, port, shop, tryk):
    for leave in (False, True):
        pg = await page(b, port, shop, 390, 844, tryk); r = await pg.evaluate(FLOW, leave); await pg.close()
        if r == 'skip': ng(shop, '解放の ボタンが ない（ぜんぶ 解放ずみ？）'); return
        used, cost, own = __import__('json').loads(r)
        if not leave and (used != cost or not own): ng(shop, f'⑨ 連打で 素材が {used}（1回分は {cost}）・解放 {own}')
        if leave and (any(used) or own): ng(shop, f'⑩ 待つ あいだに もどったのに 素材が {used}・解放 {own}')

async def stage(b, port, shop, frame):
    for w, h in [(390, 844), (768, 1024)]:   # ①
        pg = await page(b, port, shop, w, h, None)
        v = await pg.evaluate("async()=>{const v=(await import('./game/base.js')).stageInfo();return [v.cw,v.hh]}")
        if (w, h) not in frame: frame[(w, h)] = v
        elif max(abs(v[0] - frame[(w, h)][0]), abs(v[1] - frame[(w, h)][1])) > .5: ng(f'{shop} {w}×{h}', f'ズームが 鍛冶屋と ちがう（{v[0]:.0f}/{v[1]:.0f}・鍛冶屋 {frame[(w, h)][0]:.0f}/{frame[(w, h)][1]:.0f}）')
        if w == 390:   # ②
            y = await pg.evaluate("async()=>{const {T}=await import('./engine/core.js');window.__base3d.scene.background=new T.Color(0xff00ff);document.querySelectorAll('.say').forEach(e=>e.remove());return document.getElementById('st3d').getBoundingClientRect().bottom}")
            await pg.wait_for_timeout(400); f = OUT / f'shopcheck-{shop}.png'; await pg.screenshot(path=str(f), clip={'x': 0, 'y': 0, 'width': w, 'height': y})
            im = Image.open(f).convert('RGB'); px = im.load(); n = 0
            for yy in range(0, im.height, 2):
                for xx in range(0, im.width, 2):
                    r_, g_, b_ = px[xx, yy]
                    if r_ > 100 and b_ > 100 and g_ < 70 and abs(r_ - b_) < 60: n += 1
            if n: ng(shop, f'② 舞台の すきまから うしろが {n}点 すける（tools/out/shopcheck-{shop}.png の 赤紫）')
        await pg.close()

async def main(tryk):
    port = serve().server_address[1]; OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        pg = await page(b, port, 'smith', 390, 844, None); look = await pg.evaluate("async()=>(await import('./game/data/shops.js')).SHOP_LOOK"); await pg.close()
        frame = {}
        for shop in sorted(look, key=lambda k: k != 'smith'):   # 鍛冶屋が 見本（さいしょ）
            if look[shop]['stage']: await stage(b, port, shop, frame)
            if look[shop]['ui46'] or shop == tryk: await ui(b, port, shop, tryk); await flow(b, port, shop, tryk)
        await b.close()
    print('\n'.join(bad) if bad else 'お店の 点検 OK（' + '・'.join(k for k in look if look[k]['stage'] or look[k]['ui46'] or k == tryk) + '）')
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    a = sys.argv[1:]; asyncio.run(main(a[a.index('--try') + 1] if '--try' in a else None))
