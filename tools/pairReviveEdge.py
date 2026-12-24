"""ローカルの2画面で連続蘇生・再接続・崩落と完了・ボスから実際の帰還の門までを検査。"""
import sys
from playwright.sync_api import sync_playwright
from pairRevive import start, down, put, ME, TAG, revive_by, step, until, same
from pairFour import INIT, start_boss, wait
from pairSyncAudit import cut, restore
from shot import OUT

def capture(p, name):
    if '--shot' not in sys.argv: return
    OUT.mkdir(exist_ok=True,parents=True)
    p.evaluate("""()=>{const {renderer,scene,cam}=__ctx.stage;
        renderer.setPixelRatio(1);__vox.sync();renderer.render(scene,cam)}""")
    p.screenshot(path=str(OUT/('revive-'+name+'.png')))

def run(br):
    errors=[]
    a,b,pages,home=start(br,errors)
    for p in pages:
        p.evaluate("""async()=>{const c=__ctx;
          window.life=(await import('/game/reviveState.js')).life;
          const world=await import('/game/net/world.js');
          window.probe={net(n=1){for(let i=0;i<n;i++)world.tickWorld(.05)}};
          window.saveWait=c.canWait;
        }""")
        p.evaluate(INIT)
        p.evaluate('__ctx.canWait=saveWait')
    chain='[life.n,life.sec]'
    put(a,8,6);put(b,8,6);step(pages,4,4)
    down(a);step(pages,5,5)
    assert .5<a.evaluate(ME)['t']<2
    for p in pages: assert '蘇生' in p.evaluate(TAG),p.evaluate(TAG)
    capture(a,'waiting');capture(b,'help')
    cut(b,a)
    before=a.evaluate(ME)['t']
    step(pages,3,3)
    assert a.evaluate(ME)['t']<=before
    restore(b,a);step(pages,4,4)
    assert same(a,b,pages,chain,'復帰')==[0,3]
    print('OK 蘇生中の回線断・復帰')
    # 同じ安全側で蘇生中に、床の崩壊が完了と同じこまに来る。
    a.evaluate('__ctx.R.gauge=1;__step(1)')
    step(pages,2,4)
    assert a.evaluate('__ctx.R.phase==="warn"')
    wait(b,'__ctx.R.phase==="warn"')
    assert a.evaluate("__ctx.R.cands")==b.evaluate("__ctx.R.cands")
    t=a.evaluate(ME)['t'];step(pages,8,3);assert a.evaluate(ME)['t']==t
    a.evaluate('__ctx.R.t=__ctx.R.warn')
    step(pages,2,4)
    assert a.evaluate('__ctx.R.phase==="escape"')
    a.evaluate('__ctx.P.reviveT=2.99;__ctx.R.t=__ctx.R.warn')
    step(pages,2,3)
    assert a.evaluate('__ctx.P.wait&&__ctx.R.phase==="fall"&&__ctx.P.reviveT===0')
    assert same(a,b,pages,chain,'中断')==[0,3]
    until(pages,a,'__ctx.R.phase==="hunt"','再構築')
    revive_by(b,a,pages,'中断後')
    step(pages,3,3)
    assert same(a,b,pages,chain,'初回')==[1,3.5]
    print('OK 崩壊優先・やり直し')
    # 両側の戦闘時計だけを境界直前へ進める。実際のtickで確認。
    for p in pages: p.evaluate('life.safe=44.9')
    step(pages,1)
    assert all(p.evaluate('life.sec===3.5') for p in pages)
    step(pages,1)
    assert same(a,b,pages,chain,'45秒')==[1,3]
    print('OK 45秒で初期化')
    boss=start_boss(pages,0)
    side=a.evaluate('__ctx.R.next')
    x=8 if side else -8
    put(b,x,6);put(a,-x,6);step(pages,4,4)
    down(b);step(pages,4,3)
    a.evaluate('id=>q.hit(id,false)',boss[0])
    step(pages,4,5)
    assert b.evaluate('__ctx.P.wait && __ctx.R.post && __ctx.R.phase==="warn"')
    a.evaluate("q.pick(__ctx.R.cands.indexOf('home'))")
    step(pages,2,4)
    a.evaluate('__ctx.R.t=__ctx.R.warn')
    step(pages,2,4)
    assert a.evaluate('__ctx.R.pick==="home"')
    a.evaluate('__ctx.R.t=__ctx.R.warn')
    until(pages,b,'__ctx.P.air>0','落下後の再登場',n=2)
    assert b.evaluate('Math.abs(__ctx.P.pos.x)>=10 && __ctx.P.pos.y>0 && __ctx.P.reviveT===0')
    capture(b,'landing')
    until(pages,b,'__ctx.R.phase==="hunt"','門のある次元')
    assert b.evaluate('__ctx.P.wait&&!__ctx.P.air&&__ctx.P.pos.y===0')
    capture(a,'edge')
    assert same(a,b,pages,chain,'落下後')==[1,3]
    a.evaluate("()=>{const [x,z]=__ctx.portalAt();__ctx.P.pos.set(x,0,z);__step(1)}")
    for p in pages: until(pages,p,"__ctx.mode==='base'",'門')
    assert all(p.evaluate('__SAVE.last.ok===true && document.querySelector("#revive").hidden') for p in pages)
    assert not errors,errors
    print('OK ダウン中の界主撃破・外周着地・実際の門で2人帰還')

if __name__=='__main__':
    with sync_playwright() as pw:
        br=pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try: run(br)
        finally: br.close()
