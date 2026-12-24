"""ローカルの2画面で生存者のHP・帰還抽選・門・持ち帰りを確認。"""
from playwright.sync_api import sync_playwright
from pairRevive import start, put, step, until
import sys

def test(br,first):
    errors=[]
    a,b,pages,_=start(br,errors)
    put(a,-4,6)
    put(b,-6,6)
    b.evaluate('__ctx.P.hp=__ctx.P.max/2')
    until(pages,a,"()=>{const m=document.querySelector('#partner');return !m.hidden&&Math.abs(m.hp-.5)<.05}",'HP')
    put(b,10,6)
    until(pages,a,"!!document.querySelector('#partner.outside')",'方向')
    for p in pages:
        p.evaluate("""()=>{__ctx.bag.leaf=3;window.before=__SAVE.mats.leaf||0;
          __ctx.P.spT=0;__step(1)}""")
        assert p.locator('#charged').count()==0 and p.evaluate('__ctx.P.chargeRing.step>0')
    a.evaluate('__ctx.R.post=true;__ctx.R.gauge=1;__step(1)')
    # 投票が届く前に次の段階まで時計を進めない。帰還の候補も両者で確認。
    assert a.evaluate('__ctx.R.phase==="warn"')
    b.wait_for_function('__ctx.R.phase==="warn"',polling=30,timeout=5000)
    cards=a.evaluate('__ctx.R.cands')
    assert 'home' in cards and b.evaluate('__ctx.R.cands')==cards,cards
    for p in pages:
        p.evaluate("async()=>{(await import('/game/roll.js')).choose(__ctx.R.cands.indexOf('home'))}")
    a.evaluate('__ctx.R.t=__ctx.R.warn')
    until(pages,b,'__ctx.R.phase==="escape"','決定',n=2)
    for p in pages:
        assert p.evaluate("!__ctx.foesList.length&&!__ctx.P.down")
        put(p, -8 if p.evaluate('__ctx.R.side===0') else 8,6)
    a.evaluate('__ctx.R.t=__ctx.R.warn')
    for p in pages:
        until(pages,p,'!!__ctx.portalAt()','門')
        p.evaluate('__tune.spawnPerSec=5;__tune.gaugeSec=.2;__tune.enemyDmg=1')
    a.evaluate("""async()=>{
        const {SNAP}=await import('/game/net/pack.js');
        const bin=__link.bin;
        window.snapshots=0;
        __link.bin=b=>{if(new Uint8Array(b)[0]===SNAP)snapshots++;bin(b)};
    }""")
    step(pages,8,5,True)
    sent=a.evaluate('snapshots')
    print('門の敵定期便 / 2秒',sent,flush=True)
    assert 7<=sent<=9, sent
    for p in pages:
        assert p.evaluate("!__ctx.foesList.length&&!__ctx.P.down&&!__ctx.fest&&__ctx.R.gauge===0")
    entering=pages if first==2 else [pages[first]]
    for p in entering:
        p.evaluate("()=>{const [x,z]=__ctx.portalAt();__ctx.P.pos.set(x,0,z)}")
    for p in entering:
        p.evaluate("if(__ctx.mode==='battle')__step(1)")
    for p in pages:
        p.wait_for_function("__ctx.mode==='base'",timeout=8000)
        assert p.evaluate("__SAVE.last.ok&&__SAVE.mats.leaf===before+3&&__link.inRoom()")
    assert not errors,errors
    print('OK 帰還',first,flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        br=pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else pw.chromium.launch(
            args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for first in range(3): test(br,first)
        br.close()
