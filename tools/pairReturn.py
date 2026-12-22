"""ローカルの2画面で、帰還時に通信が切れても両者が一度だけ持ち帰れることを確認。"""
from playwright.sync_api import sync_playwright
from pairRevive import start, down

def check(br, seat, fault):
    errors=[]
    a,b,pages,_=start(br,errors)
    peer,leader=pages[seat],pages[1-seat]
    for p in pages:
        p.evaluate('''async()=>{
          window.before=__SAVE.mats.leaf||0;__ctx.bag={leaf:7};
          __ctx.R.pick='home';__ctx.R.phase='hunt';
          (await import('/game/adventure.js')).placePortal(0);
        }''')
    if fault=='offline':
        down(peer)
        peer.evaluate('__ctx.P.downT=4')
        assert peer.evaluate('__ctx.P.wait')
        peer.evaluate("""()=>{
          window.RealWS=WebSocket;
          window.WebSocket=class {constructor(){throw Error('offline')}};
          __link.kick()
        }""")
        leader.wait_for_function('!__link.mate()?.on',timeout=8000)
    elif fault=='vote':
        peer.evaluate("__ctx.R.phase='warn';__ctx.R.pick=null")
    else:
        # 進行役の世代がずれて直接の清算が届かない場合。
        peer.evaluate("""()=>{
          const recv=__link.onWorld;
          __link.onWorld=m=>recv(m.end?{...m,g:m.g+1}:m)
        }""")
    leader.evaluate("()=>{const [x,z]=__ctx.portalAt();__ctx.P.pos.set(x,0,z);__step(1)}")
    leader.wait_for_function("__ctx.mode==='base'",timeout=8000)
    if fault=='offline':
        peer.evaluate('window.WebSocket=RealWS;__link.kick()')
    for p in pages:
        p.wait_for_function("__ctx.mode==='base'&&__link.s.phase==='lobby'",timeout=12000)
        assert p.evaluate('__SAVE.last.ok && !__SAVE.pend && __SAVE.mats.leaf===before+7 && __link.inRoom()')
    assert not errors,errors
    print('OK',seat,fault,flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for seat, fault in [(1,'offline'),(0,'offline'),(1,'vote'),(0,'generation')]:
            check(br,seat,fault)
        br.close()
