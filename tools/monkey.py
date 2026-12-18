"""拠点の 画面の ボタンを でたらめに 押す（出撃は のぞく）。例外・コンソールの エラー・素材の マイナス・持って いない 物の 装備・同じ 物の 二重・NaN の 字を 見る。
python3 tools/monkey.py [seed] [回数] [rich|poor]（rich＝素材と 入荷を たっぷり）"""
import sys, json, random, pathlib
a = sys.argv[1:] + ['1', '400', 'rich'][len(sys.argv) - 1:]
seed = int(a[0]); steps = int(a[1]); rich = a[2] == 'rich'
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from playwright.sync_api import sync_playwright
from shot import serve
srv = serve(); rnd = random.Random(seed)
CHECK = """()=>{
  const S=window.__SAVE, bad=[];
  for(const k in S.mats) if(!(S.mats[k]>=0)||!Number.isFinite(S.mats[k])) bad.push('mats '+k+' '+S.mats[k]);
  if(new Set(S.custom.filter(Boolean)).size!==S.custom.filter(Boolean).length) bad.push('custom dup');
  for(const id of [S.gear.weapon,S.gear.armor,...S.gear.acc,...S.custom,...S.skills,S.special]) if(id&&!S.own[id]) bad.push('not owned '+id);
  if(!S.gear.weapon) bad.push('no weapon');
  if(S.gear.acc[0]&&S.gear.acc[0]===S.gear.acc[1]) bad.push('acc dup');
  if(new Set(S.skills.filter(Boolean)).size!==S.skills.filter(Boolean).length) bad.push('skill dup');
  const b=document.querySelector('#base'); if(b.hidden && window.__ctx.mode==='base') bad.push('base hidden');
  if(/NaN|undefined|\\[object/.test(b.innerText)) bad.push('text '+(b.innerText.match(/.{0,20}(NaN|undefined|\\[object).{0,20}/)||[''])[0]);
  return bad;
}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
    pg.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1', timeout=90000)
    pg.wait_for_function('window.__ctx && window.__boot', timeout=90000)
    pg.evaluate("""rich=>{const S=window.__SAVE; if(rich){for(const k of ['leaf','sand','frost','gleaf','amber','wood','gemShard','starShard','crystal','ember','spiritLeaf']) S.mats[k]=400; S.unlock=50; S.exp=1e6;} window.__goBase('home');}""", rich)
    pg.wait_for_timeout(800)
    log = []; found = []
    for i in range(steps):
        els = pg.evaluate("""()=>[...document.querySelectorAll('#base [data-a], #base .back, #sheet [data-a]')].map((e,i)=>{const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&!e.disabled&&getComputedStyle(e).visibility!=='hidden'?[i,e.dataset.a||'',e.dataset.id||e.dataset.k||e.dataset.p||'']:null}).filter(Boolean)""")
        els = [e for e in els if e[1] not in ('solo', 'pair', 'practice', 'firstGo', 'range')]
        if not els:
            pg.evaluate("window.__goBase('home')"); pg.wait_for_timeout(300); continue
        idx, a, k = rnd.choice(els)
        log.append((a, k))
        try:
            pg.evaluate("""i=>{const e=[...document.querySelectorAll('#base [data-a], #base .back, #sheet [data-a]')][i]; e&&e.click()}""", idx)
        except Exception as e:
            found.append(('eval', str(e)[:200], log[-6:])); break
        if rnd.random() < .25: pg.wait_for_timeout(rnd.choice([30, 120, 700]))
        if pg.evaluate("window.__ctx.mode") != 'base':
            pg.evaluate("window.__step(40,.05); window.__goBase('home')"); pg.wait_for_timeout(300)
        bad = pg.evaluate(CHECK)
        if bad or errors:
            found.append((i, bad, errors[:3], log[-8:])); errors.clear()
            if len(found) >= 6: break
    print(json.dumps(dict(seed=seed, rich=rich, steps=len(log), found=found), ensure_ascii=False)[:3000], flush=True)
    b.close()
srv.shutdown()
assert not found
