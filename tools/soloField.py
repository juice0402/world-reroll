"""ソロ実戦の試験。例 python3 tools/soloField.py smoke --web"""
import argparse, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from shot import serve, OUT
from buildLab import BASE, KITS, EXTREME

# 既存実験の構成は保持し、上限超過だけ別群で再測定。枝の途中に穴を作らない。
TRIM={'A召喚':{'h1'},'X1':{'o3'},'X2':{'o1','o2'},'X4':{'h1'}}

def adjust(row):
    b=row['build']
    key=row['label'].split('|')[-1].split(' ')[0]
    if key not in TRIM or not b:
        return None
    return dict(row,build=dict(b,tree=[x for x in b['tree'] if x not in TRIM[key]]))

def cases(group):
    if group.startswith('legal-'):
        for row in cases(group[6:]):
            fixed=adjust(row)
            if fixed:
                yield fixed
        return
    kits=list(KITS.items())
    def kit(i,w='sword'):
        return (w+'|'+kits[i][0],dict(weapon=BASE[w],**kits[i][1]))
    initial=('initial',None)
    def job(b,seed=11,start=0,seconds=60,style='orbit',**kwargs):
        return dict(label=b[0],build=b[1],seed=seed,start=start,seconds=seconds,style=style,**kwargs)
    if group=='smoke':
        yield job(initial)
        yield job(kit(1),start=9,boss=1,seconds=100,render=5)
    if group=='idle-control':
        # 比較用。回復ツリーの余剰回復→バリアだけ外し、浮いた2点は振り直さない。
        for row in cases('idle-boss'):
            b=row['build']
            yield dict(row,build=dict(b,tree=[x for x in b['tree'] if x!='h4']))
    if group=='idle-boss':
        # 近接後は移動・必殺技を止める。到達していない試行は区別する。
        for boss in range(1,7):
            yield job(kit(9),11,49,150,boss=boss,navigate=True,paired=True,idleBoss=True)
    if group=='sustain':
        # 回復型で武器だけを変更。星4種は共鳴3段と回復を両立した型も別に測る。
        heal=kits[9][1]
        for boss in range(1,7):
            for w in ('greatsword','bow','twinblade','staff','hammer'):
                yield job(kit(9,w),11,49,360,boss=boss,navigate=True,paired=True)
            for w,skill,custom,acc in [
                    ('prismSeed','chainBolt','frostEdge','stormCharm'),
                    ('chorusBell','callPen','pack','bellCharm'),
                    ('choirHorn','echoHit','echo','ripplePin'),
                    ('binaryNest','streamShot','pierce','pierceShard')]:
                hybrid=dict(heal,weapon=w,skills=[skill,*heal['skills'][1:]],
                            custom=[*heal['custom'][:-1],custom],acc=['mendEdge',acc])
                yield job((w+'回復-3',hybrid),11,49,360,boss=boss,navigate=True,paired=True)
    if group=='report':
        # 同じ初期配置・移動方針。初期6種は共通構成、星4種は共鳴3/3と共鳴なしを比較。
        common=kits[1][1]
        tuned={
            'prismSeed':dict(kits[6][1],custom=['frostEdge',*kits[6][1]['custom'][1:]]),
            'chorusBell':kits[10][1],
            'choirHorn':dict(common,acc=['ripplePin','amberFang'],custom=['echo',*common['custom'][1:]]),
            'binaryNest':kits[13][1],
        }
        for start in (49,9,29):
            for boss in range(1,7):
                builds=[kit(1,w) for w in ('sword','greatsword','bow','twinblade','staff','hammer')]
                builds.extend([kit(9),EXTREME[7]])
                for w,b in tuned.items():
                    # 汎用構成の反響撃だけ外し大声筒も共鳴0に
                    builds.append((w+'-0',dict(common,weapon=w,skills=['shock','critWave','mend'])))
                    builds.append((w+'-3',dict(b,weapon=w)))
                for b in builds:
                    yield job(b,11,start,360,boss=boss,navigate=True,paired=True)
    if group=='extended':
        for boss in range(1,7):
            for b in (kit(9),EXTREME[7]):
                yield job(b,11,49,360,boss=boss,navigate=True,paired=True)
    if group=='harvest':
        # 同じ出発地形で最初の60秒。星4種はスキル・カスタム・装飾品の3つが共鳴。
        for start in (50,30,40):
            for seed in (11,19,37):
                for weapon,index in [('amberBlade',1),('oakStaff',13),('ironHammer',2),
                                     ('kilnEdge',3),('cycloneEdge',12),('cometBow',13),('dawnStaff',10)]:
                    name,gear=kits[index]
                    build=dict(gear,weapon=weapon)
                    if weapon=='cycloneEdge':
                        build['acc']=['magnetStone','emberCrown']
                    label=weapon+'|'+name+('-3' if weapon not in BASE.values() else '')
                    style='kite' if weapon in ('oakStaff','cometBow','dawnStaff') else 'orbit'
                    yield job((label,build),seed,start,60,style,paired=True)
    if group=='high':
        for seed in (11,37,71):
            for b in (kit(1),kit(1,'bow'),EXTREME[2]):
                for style in ('orbit','kite'):
                    yield job(b,seed,50,120,style,paired=True)
    if group=='detour':
        # WebKit の足踏み再現。25秒で中央へ2秒だけ入力して同じ方策へ戻す。
        yield job(initial,11,0,75,paired=True,dt=1/60,detour=True)
    if group=='rate':
        for seed in (11,37,71):
            for dt in (.05,1/60):
                yield job(initial,seed,0,75,paired=True,dt=dt)
    if group=='heal':
        name,b=kit(9)
        alt=('noH4',dict(b,tree=[x for x in b['tree'] if x!='h4']))
        for seed in (11,37,71):
            for start in (30,50):
                for item in [(name,b),alt,kit(1)]:
                    yield job(item,seed,start,120,paired=True)
    if group=='pairs':
        for seed in (11,37,71):
            for start in (0,30):
                for b,style in [(initial,'orbit'),(initial,'flee'),(initial,'still'),
                                (kit(1),'orbit'),(kit(1),'kite'),(kit(1,'bow'),'orbit'),
                                (kit(1,'bow'),'kite'),(kit(9),'orbit'),(EXTREME[2],'orbit')]:
                    yield job(b,seed,start,75,style,paired=True)
    if group=='gate':
        for i in range(1,7):
            for b in (kit(1),kit(9),EXTREME[2]):
                yield job(b,start=9,boss=i,seconds=115,navigate=True)
    if group=='matrix':
        for seed in (11,37):
            for i in range(16):
                for w in BASE:
                    yield job(kit(i,w),seed,10)
    if group=='route':
        for seed in (11,37,71):
            for start in (0,10,30,50):
                for b,style in [(initial,'orbit'),(initial,'flee'),(initial,'still'),
                                (kit(1),'orbit'),(kit(1,'bow'),'kite'),(kit(9),'orbit'),
                                (kit(10,'relic'),'orbit'),(EXTREME[2],'kite')]:
                    yield job(b,seed,start,180,style)
    if group=='boss':
        for start in (9,29,49):
            for boss in range(1,7):
                for b in [initial,kit(1),kit(1,'bow'),kit(9),*EXTREME]:
                    yield job(b,11,start,115,boss=boss)
    if group=='grow':
        # 育ちぐあいの比較（12/16 夜）：そろえた型／自動スキルなし／育成の途中（カスタム4〔吸収あり〕・スキルは回復1つ・ツリー6点）を、ロール30と50のボスで
        name,b=kit(1)
        mid=dict(b,custom=['sharp','quick','keen','leech'],skills=['mend'],tree=b['tree'][:6],acc=[b['acc'][0],None])
        for start in (29,49):
            for boss in range(1,7):
                for item in [(name,b),('noSkill',dict(b,skills=[])),('mid',mid)]:
                    yield job(item,11,start,150,boss=boss)
    if group=='full':
        for seed in (11,37):
            for b in [initial,kit(1),kit(9),EXTREME[2]]:
                yield job(b,seed,0,1550)
    if group=='cycles':
        for i in range(100):
            yield job(kit(1),i+1,0,12,gate=True,navigate=True,renderGate=i%10==0)
    if group=='soak':
        for seed,seconds in [(11,1800),(37,3600)]:
            yield job(kit(9),seed,0,seconds,render=120,endless=True)

def launch(p,web):
    return p.webkit.launch(executable_path=p.webkit.executable_path) if web else p.chromium.launch(args=[
        '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])

def run(args):
    server=serve()
    OUT.mkdir(exist_ok=True)
    name=f"solo-{args.group}-{'wk' if args.web else 'cr'}-{args.part}"
    errors=[]
    jobs=list(cases(args.group))[args.part::args.parts][:args.limit]
    assert jobs
    try:
        with sync_playwright() as pw, (OUT/(name+'.jsonl')).open('w') as out:
            br=launch(pw,args.web)
            pg=br.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            pg.goto(f'http://127.0.0.1:{server.server_port}/index.html?dev=1',timeout=90000)
            pg.wait_for_function('window.__ctx && window.__boot',timeout=90000)
            pg.evaluate(Path(__file__).with_suffix('.js').read_text())
            if args.group in ('harvest','idle-control','idle-boss','sustain','report','soak','cycles','rate','detour'):
                pg.evaluate('window.requestAnimationFrame=()=>0')
            client=None if args.web else pg.context.new_cdp_session(pg)
            begin=time.monotonic()
            paired={}
            for i,j in enumerate(jobs):
                r=pg.evaluate('a=>fieldTest(a)',j)
                if r['sp']>r['cap']:
                    assert adjust(j) and not args.group.startswith('legal-'),j['label']
                    r['referenceOnly']=True
                if 'initial' in r:
                    key=(j['seed'],j['start'])
                    assert paired.setdefault(key,r['initial'])==r['initial']
                if args.group=='cycles' and i%10==9 and client:
                    client.send('HeapProfiler.collectGarbage')
                    r['heap']=client.send('Runtime.getHeapUsage')
                assert not errors,errors[:3]
                print(json.dumps(r,ensure_ascii=False),file=out,flush=True)
                print(i+1,len(jobs),round(time.monotonic()-begin,2),j['label'],
                      r['why'],r['roll'],r['kills'],r['bag'],r['time'],flush=True)
            br.close()
    finally:
        server.shutdown()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('group',choices=('harvest','idle-control','idle-boss','sustain','report','smoke','grow','pairs','matrix','route','boss','gate','full',
                    'cycles','soak','high','heal','rate','detour','extended','legal-matrix','legal-route','legal-boss'))
    ap.add_argument('--web',action='store_true')
    ap.add_argument('--part',type=int,default=0)
    ap.add_argument('--parts',type=int,default=1)
    ap.add_argument('--limit',type=int)
    run(ap.parse_args())
