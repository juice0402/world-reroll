"""（いちどだけの しらべ）出撃 → ペアを 間を あけずに 押すと、速い 機械で ペアの ページへ 行けない わけを 見る。結果は 注記に 出す。"""
import json
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:8799'
CAP = """()=>{window.__log=[];document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');__log.push([Math.round(performance.now()),b&&b.dataset.a,b&&b.dataset.p,b&&b.id,document.querySelector('[data-a=pairMake]')?1:0,e.isTrusted?1:0])},true)}"""
NOW = """()=>({t:Math.round(performance.now()),make:!!document.querySelector('[data-a=pairMake]'),card:!!document.querySelector('.card[data-a=nav][data-p=pair]'),go:!!document.querySelector('[data-a=nav][data-p=go]'),log:window.__log,text:(document.getElementById('bpage')?.innerText||'').replace(/\\s+/g,' ').slice(0,60)})"""
out = []
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for i in range(8):
        cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True); pg = cx.new_page()
        pg.goto(BASE + '/?dev=1&net=1'); pg.wait_for_function('window.__boot'); pg.wait_for_timeout(600 if i < 6 else 1500)
        pg.evaluate(CAP)
        pg.click('[data-a=nav][data-p=go]'); pg.click('[data-a=nav][data-p=pair]')
        a = pg.evaluate(NOW); pg.wait_for_timeout(1500); b = pg.evaluate(NOW)
        out.append({'i': i, 'at': a, 'later': {k: b[k] for k in ('make', 'card', 'go', 'text')}})
        cx.close()
    br.close()
print('::notice title=pairNavProbe::' + json.dumps(out, ensure_ascii=False).replace('%', '%25'))
