"""#158 反映後にローカル部屋でダウン側の投票→切断→復帰→帰還。serverで npm run public と npm run dev の後に実行。"""
from playwright.sync_api import sync_playwright
from pairRevive import start, step, down, put
from pairSyncAudit import cut, restore
from soloField import launch

def run(br,seat):
    errors=[]
    a,b,pages,_=start(br,errors)
    fallen=pages[seat]
    live=pages[1-seat]
    for i,p in enumerate(pages):
        p.evaluate("""async()=>{
          const w=await import('/game/net/world.js');
          window.probe={net:n=>{for(let i=0;i<n;i++)w.tickWorld(.05)}};
          window.state=()=>[w.worldStat(),__link.session,__link.s.on,__ctx.mode,__ctx.R.phase,__ctx.R.t,
            __ctx.R.pick,__ctx.R.mate,__ctx.P.wait,__ctx.P.down,__ctx.paused];
          __ctx.bag.leaf=7;
        }""")
        put(p,6 if i else -6,5)
    def states():
        return [p.evaluate('state()') for p in pages]
    def both(expr,what,n=1):
        for _ in range(45):
            if all(p.evaluate(expr) for p in pages):return
            step(pages,n,keep=True)
        raise AssertionError((what,states(),errors))
    step(pages,5,3)
    down(fallen)
    step(pages,5,3)
    assert fallen.evaluate('__ctx.P.wait')
    print('ダウン',seat,states(),flush=True)
    host=next(p for p in pages if p.evaluate('!__ctx.puppet'))
    host.evaluate('__ctx.R.post=true;__ctx.R.gauge=1;__step(1)')
    both("__ctx.R.phase==='warn'",'3択')
    step(pages,23,keep=True)
    print('投票',states(),flush=True)
    assert fallen.locator('#signs .sign:enabled:visible').count()==3
    idx=fallen.evaluate("__ctx.R.cands.indexOf('home')")
    assert idx>=0
    fallen.locator('.sign').nth(idx).tap(timeout=12000)
    # 手動時計を進めて、進行役の次の送信枠を通す。
    both("__ctx.R.pick==='home' || __ctx.R.mate==='home'",'相手の投票')
    assert live.evaluate("__ctx.R.mate==='home'")
    cut(fallen,live)
    restore(fallen,live)
    step(pages,2,4,True)
    print('再接続',states(),flush=True)
    assert fallen.evaluate("__ctx.P.wait && __ctx.R.pick==='home'")
    assert live.evaluate("__ctx.R.mate==='home'")
    host=next(p for p in pages if p.evaluate('!__ctx.puppet'))
    host.evaluate('__ctx.R.t=__ctx.R.warn;__step(1)')
    both("__ctx.R.phase==='escape' && __ctx.R.pick==='home'",'選択確定')
    for p in pages:
        put(p,-8 if p.evaluate('__ctx.R.side===0') else 8,6)
    host.evaluate('__ctx.R.t=__ctx.R.warn')
    both("!!__ctx.portalAt()",'帰還の門',6)
    live.evaluate("()=>{const [x,z]=__ctx.portalAt();__ctx.P.pos.set(x,0,z);__step(1)}")
    for p in pages:
        p.wait_for_function("__ctx.mode==='base'",timeout=10000)
        assert p.evaluate("""()=>{
          const s=JSON.parse(localStorage.getItem('world-reroll.save.v1'));
          return s.last.ok && s.mats.leaf===7 && __link.inRoom() &&
            JSON.parse(localStorage.getItem('world-reroll.guide.v1')).returns===1;
        }"""),states()
    assert not errors,errors
    print('OK 2人帰還・各7個・ペア継続',seat,flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        br=launch(pw,False)
        try:
            for seat in (0,1):run(br,seat)
        finally:
            br.close()
