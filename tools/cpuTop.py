#!/usr/bin/env python3
"""重い 関数を さがす：ふつうの 描画ループで 戦闘を 回し、CPU を おそくして 関数ごとの 時間を 出す（軽量化の あたりを つける 道具）。

使い方:  python3 tools/cpuTop.py [--roll 30] [--secs 12] [--slow 4] [--top 30] [--still] [--pair なし]
出力:    1こまの JS の 時間（中央・p95）・ファイルごとの 割合・関数の 上位。数は この PC の ソフト描画での めやす（前と あとを くらべる）
見方:    (program)・(garbage collector)・(idle) は ブラウザの 中の 時間。GL の 命令（drawElements など）は three の 行に 出る
"""
import argparse, collections, json
from playwright.sync_api import sync_playwright
from shot import serve

ap = argparse.ArgumentParser()
ap.add_argument('--roll', type=int, default=30); ap.add_argument('--secs', type=float, default=12); ap.add_argument('--slow', type=float, default=4)
ap.add_argument('--top', type=int, default=30); ap.add_argument('--still', action='store_true', help='歩かない'); ap.add_argument('--json')
ap.add_argument('--crowd', type=int, default=0, help='敵を この 数まで わかせ つづける（終盤の 混み方）')
ap.add_argument('--atk', type=float, default=6, help='攻撃力に かける 倍（たくさん たおして 手ごたえと かけらを 出す）')
A = ap.parse_args()

SETUP = """([roll,atk,still,crowd])=>{
  const c=window.__ctx; window.__newRun(); c.R.roll=roll; c.stage.renderer.setPixelRatio(.5);
  window.__tune.enemyDmg=0; c.P.hp=c.P.max=1e7; c.B.S.atk*=atk; c.tgt='near';   // たおれない・よく たおす
  if(crowd) setInterval(()=>{ if(c.mode==='battle'&&c.foesList.filter(e=>e.hp>0).length<crowd){ window.__wave(0,8); window.__wave(1,8); for(const e of c.foesList) if(e.pk) e.pk.aggro=true; } },400);
  if(!still) setInterval(()=>{   // いちばん 近い 敵へ 歩く（近すぎたら 横へ）
    const P=c.P.pos; let best=null,d=1e9; for(const e of c.foesList){ if(!(e.hp>0)||e.fall) continue; const q=(e.x-P.x)**2+(e.z-P.z)**2; if(q<d){d=q;best=e} }
    if(!best||c.mode!=='battle'){ c.hold.stick.sim(null); return; }
    const a=Math.atan2(best.z-P.z,best.x-P.x)+(d<2?1.3:0)+c.cam.yaw; c.hold.stick.sim(Math.cos(a),Math.sin(a));
  },200);
  window.__frames=[]; let last=0;
  const raf=window.requestAnimationFrame.bind(window);       // 1こまの JS の 時間を はかる
  window.requestAnimationFrame=f=>raf(t=>{const a=performance.now();f(t);window.__frames.push(performance.now()-a)});
}"""
STAT = """()=>{const c=window.__ctx,f=window.__frames.slice().sort((a,b)=>a-b);
  return {frames:f.length,mid:f[f.length>>1],p95:f[Math.floor(f.length*.95)],foes:c.foesList.filter(e=>e.hp>0).length,kills:c.kills,roll:c.R.roll,mode:c.mode,phase:c.R.phase}}"""

srv = serve()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1'); pg.wait_for_function('window.__boot && window.__ctx', timeout=90000)
    pg.evaluate(SETUP, [A.roll, A.atk, A.still, A.crowd]); pg.wait_for_timeout(1500)
    cdp = pg.context.new_cdp_session(pg)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': A.slow})
    pg.evaluate("()=>{window.__frames.length=0;window.__seen=new Set(window.__ctx.stage.renderer.info.programs.map(p=>p.cacheKey))}")
    cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 500}); cdp.send('Profiler.start')
    t = 0
    while t < A.secs:
        pg.wait_for_timeout(1500); t += 1.5
        pg.evaluate("()=>{const c=window.__ctx;if(c.R.phase!=='hunt')return;c.R.gauge=0}")   # 3択で 止まらない ように
    prof = cdp.send('Profiler.stop')['profile']; st = pg.evaluate(STAT)
    # はかって いる 間に 新しく 作られた シェーダー（戦闘の とちゅうで 作ると 一瞬 止まる＝warm.js で 先に 作る 物）
    made = pg.evaluate("""()=>{const c=window.__ctx,r=c.stage.renderer,out=[];c.stage.scene.traverse(o=>{const m=o.material;if(!m||Array.isArray(m))return;const p=r.properties.get(m);
      if(p&&p.currentProgram&&!window.__seen.has(p.currentProgram.cacheKey))out.push(o.type+(o.isInstancedMesh?'(むれ)':'')+'/'+m.type+(o.name?' @'+o.name:'')+(o.parent&&o.parent.name?' ⊂'+o.parent.name:''))});
      return {n:r.info.programs.filter(p=>!window.__seen.has(p.cacheKey)).length,who:[...new Set(out)].slice(0,8)}}""")
    b.close()
srv.shutdown()

nodes = {n['id']: n for n in prof['nodes']}; dts = prof['timeDeltas']; self_us = collections.Counter(); parent = {}
for n in prof['nodes']:
    for c in n.get('children', []): parent[c] = n['id']
for nid, dt in zip(prof['samples'], dts): self_us[nid] += dt
def where(nid):   # ブラウザの 中の 関数（fillText・bufferSubData…）は、呼んだ JS の 関数の 名前を そえる
    cf = nodes[nid]['callFrame']; name = cf['functionName'] or '(名なし)'; url = cf['url'].split('/')[-1].split('?')[0]
    if url or name.startswith('('): return name, url, cf['lineNumber'] + 1
    q = parent.get(nid)
    while q and not nodes[q]['callFrame']['url']: q = parent.get(q)
    pf = nodes[q]['callFrame'] if q else None
    return (name + ' ← ' + (pf['functionName'] or '(名なし)'), pf['url'].split('/')[-1], pf['lineNumber'] + 1) if pf else (name, '', 0)
by_fn, by_file = collections.Counter(), collections.Counter(); total = native = 0
for nid, us in self_us.items():
    name, url, line = where(nid)
    if name == '(idle)': continue
    if name in ('(program)', '(garbage collector)') : native += us if name == '(program)' else 0
    if name == '(program)': continue
    total += us; by_fn[(name, url, line)] += us; by_file[url or name] += us
print(f"戦闘 {A.secs}秒・CPU ×{A.slow} おそく・ロール {st['roll']}・敵 {st['foes']}・撃破 {st['kills']}・{st['mode']}/{st['phase']}")
print(f"1こまの JS：中央 {st['mid']:.1f}ms・p95 {st['p95']:.1f}ms（{st['frames']}こま）／JS の 合計 {total/1000:.0f}ms・ブラウザの 中（ソフト描画ほか）{native/1000:.0f}ms")
print('── ファイルごと（JS の 中の 割合）'); [print(f"{us/total*100:5.1f}%  {f}") for f, us in by_file.most_common(22)]
print('── 関数（自分の 中の 時間）'); [print(f"{us/total*100:5.1f}%  {n}  {f}:{l}") for (n, f, l), us in by_fn.most_common(A.top)]
print(f"── はかって いる 間に 作られた シェーダー：{made['n']}こ", *made['who'], sep='\n   ')
if errs: print('エラー', errs[:3])
if A.json: json.dump({'stat': st, 'fn': [[n, f, l, us] for (n, f, l), us in by_fn.most_common(200)]}, open(A.json, 'w'), ensure_ascii=False)
