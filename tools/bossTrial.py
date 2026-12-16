"""python3 tools/bossTrial.py --roll 10 30 50 --seed 7 --style orbit read > tools/out/trials.jsonl"""
import argparse, json, pathlib
from playwright.sync_api import sync_playwright
from buildLab import BASE, KITS, EXTREME
from shot import serve

def builds(group):
    for w, wid in BASE.items():
        for k, kit in KITS.items():
            if group=='all' or (group=='sample' and w=='sword') or (group=='quick' and (w,k) in [('sword','1汎用'),('bow','1汎用'),('sword','9回復'),('sword','0素')]):
                yield w+'|'+k,dict(kit,weapon=wid,tree=[x for x in kit['tree'] if not (k=='A召喚' and x=='h1')])
    if group in ('quick','special'):
        for name,b in EXTREME:
            k=name.split()[0]
            skip={'X1':['o3'],'X2':['o1','o2'],'X4':['h1']}.get(k,[])
            yield k,dict(b,tree=[x for x in b['tree'] if x not in skip])

def run(a):
    server=serve()
    try:
        with sync_playwright() as pw:
            br=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if a.webkit else
                pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            page=br.new_page(viewport={'width':390,'height':844})
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_address[1]}/index.html?dev=1')
            page.wait_for_function('window.__ctx?.P && window.__boot')
            page.evaluate(pathlib.Path(__file__).with_suffix('.js').read_text())
            ids=page.evaluate("async()=> (await import('./game/data/bosses.js')).BOSS_IDS")
            for roll in a.roll:
                for seed in a.seed:
                    for label,build in builds(a.group):
                        if a.only and label not in a.only: continue
                        for id in ids:
                            for style in a.style:
                                r=page.evaluate('a=>trial(a)',dict(label=label,build=build,id=id,seed=seed,roll=roll,style=style,dt=a.dt,limit=a.limit))
                                if errors: raise RuntimeError(errors[:3])
                                print(json.dumps(r,ensure_ascii=False),flush=True)
            br.close()
    finally:
        server.shutdown()

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--roll',type=int,nargs='+',default=[30])
    p.add_argument('--seed',type=int,nargs='+',default=[7])
    p.add_argument('--style',nargs='+',choices=['orbit','read','kite'],default=['orbit'])
    p.add_argument('--group',choices=['quick','special','sample','all'],default='quick')
    p.add_argument('--only',nargs='+')
    p.add_argument('--webkit',action='store_true')
    p.add_argument('--dt',type=float,default=.05)
    p.add_argument('--limit',type=int,default=120)
    run(p.parse_args())
