"""Chromiumの隔離ページで混雑・連鎖・攻撃後の残留を検査。実機の描画fpsは測らない。"""
# python3 tools/comboLoad.py（各10秒） / python3 tools/comboLoad.py --long（高負荷候補を各60秒）
# peaks/rest は弾、予約、3D、軌跡、技演出、魔石、反響、巣、召喚、環境を含む粒の順。
# capped は深さ上限での打ち切り。発動数の上限超過は別途エラーにする。
import json, pathlib, subprocess, sys
from shot import serve, ROOT
from soloField import launch
from buildLab import EXTREME, KITS
from playwright.sync_api import sync_playwright

# 配布コードには計測用の配列・処理を追加しない。
probes={
    'combat':'BL', 'proc':'later', 'fx3d':'fx', 'fx16':'fx', 'skillStage':'signs,finales'
}
def observe(route):
    file=pathlib.Path(route.request.url.split('?')[0]).name
    src=(ROOT/'game'/file).read_text()
    if file=='proc.js':
        src+='\nexport function endInput(){for(const ev in H)H[ev].length=0;}'
        guard='if (--budget < 0) {'
        assert guard in src and 'export function dmgFoe(e, base, o) {' in src
        src=src.replace(guard,guard+" throw Error('proc budget');")
        src=src.replace('export function dmgFoe(e, base, o) {','''export function dmgFoe(e, base, o) {
          window.contacts++;
          if(!Number.isFinite(base)) throw Error('nonfinite damage '+o.src);
        ''')
    route.fulfill(content_type='text/javascript',body=src+'\nexport { '+probes[file[:-3]]+' };')

def main():
    data=json.loads(subprocess.check_output(['node','tools/comboScan.mjs','--json'],cwd=ROOT))
    tests=list(data['top'].items())+[(k.split()[0],dict(v,tree=data['trees'][(i*7)%60])) for i,(k,v) in enumerate(EXTREME)]
    for i,w in enumerate(['binaryNest','choirHorn','thornLace','prismSeed','sunFish','hailMortar','prismStaff','chorusBell']):
        kit=KITS[['D弾','C撃破連鎖','5毒','B会心','D弾','3炎','D弾','A召喚'][i]]
        tests.append((w,dict(kit,weapon=w,tree=data['trees'][i*6])))
    for i,key in enumerate(['8バリア','9回復']):
        tests.append((key,dict(KITS[key],weapon=['binaryNest','choirHorn'][i],tree=data['trees'][i])))
    if '--long' not in sys.argv: tests.insert(0,tests.pop())  # 最初の構成を長時間版と変えて初回負荷を区別
    tests.append(('repeat',data['top']['links']))
    if '--long' in sys.argv:
        tests=[(n,b) for n,b in tests if n in ('links','repeat','hooks','XA','XB','8バリア','9回復','army','spam','chain','binaryNest','hailMortar','thornLace','sunFish','choirHorn')]
    # 別起動で --rare と --skip-rare を比較。レア素材の取得処理と音はどちらも残す。
    rare='--rare' in sys.argv or '--skip-rare' in sys.argv
    if rare: tests=[(n,b) for n,b in tests if n=='9回復']
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=launch(pw,False)
            pg=br.new_page(viewport={'width':390,'height':844})
            for k in probes: pg.route('**/game/'+k+'.js',observe)
            errors=[]
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.goto(f'http://127.0.0.1:{srv.server_port}/?scene=start&dev=1',timeout=90000)
            pg.wait_for_function('window.__boot',timeout=90000)
            pg.evaluate('''async()=>{__ctx.paused=true;__ctx.stage.renderer.setPixelRatio(.35);
             window.runCase=(await import('/tools/comboLoad.mjs')).runCase}''')
            if rare:
                pg.evaluate('''skip=>{
                  const orig=__ctx.onRare;
                  window.times=[];
                  __ctx.onRare=(it,n)=>{
                    const t=performance.now();
                    if(!skip)orig(it,n);
                    times.push([it.id,performance.now()-t]);
                  };
                }''','--skip-rare' in sys.argv)
            for n,b in tests:
                r=pg.evaluate('cfg=>runCase(cfg)',dict(b=b,seconds=60 if '--long' in sys.argv else 10))
                if rare:
                    r['rareMs']=pg.evaluate('times.slice(0,5)')
                    assert r['rareMs'],'no rare pickup'
                print(n,json.dumps(r),flush=True)
                assert not errors,errors
            br.close()
    finally:
        srv.shutdown()
if __name__=='__main__':
    main()
