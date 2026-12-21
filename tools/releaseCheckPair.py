"""ローカルの部屋で、界主への攻撃だけを意図的に遅らせて二度届ける。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch
from pairAudit import API, room
from pairFour import begin, start_boss, step, wait, same

def run(browser,url):
    host,guest=pages=[browser.new_page(viewport={'width':w,'height':h},has_touch=True)
                      for w,h in [(390,844),(320,568)]]
    errors=[]
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000)
        p.wait_for_function('window.__boot && window.__link',timeout=90000)
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
    room(host,guest)
    begin(pages)
    boss=start_boss(pages,3)
    for p in pages:
        p.evaluate('id=>q.boss=()=>q.alive().find(e=>e.id===id)',boss[0])
    host.evaluate("""async()=>{
      const {HITS}=await import('./game/net/pack.js');
      const receive=__link.onBin;
      q.held=[];
      __link.onBin=b=>new Uint8Array(b)[0]===HITS ? q.held.push(b) : receive(b);
      q.release=()=>{const b=q.held.shift();receive(b);receive(b)};
    }""")
    maximum=host.evaluate('q.boss().max')
    expected=host.evaluate('q.boss().hp')
    assert abs(expected/maximum-.75)<.005
    for damage in [maximum/32]*8+[expected-maximum/4-1]:
        guest.evaluate('d=>__hit(q.boss(),d,0,0,"atk",{depth:0})',damage)
        step(pages,3,4)
        wait(host,'q.held.length===1')
        # ホストは受け取る前のHP、ゲストは手元の命中分を引いたHP。
        assert abs(host.evaluate('q.boss().hp')-expected)<.1
        expected-=damage
        assert abs(guest.evaluate('q.boss().hp')-expected)<.2
        host.evaluate('q.release()')
        step(pages,3,4)
        wait(guest,'!q.boss().pend')
        for p in pages:
            hp=p.evaluate('q.boss().hp')
            assert abs(hp-expected)<.2,(expected,hp)
    assert abs(expected-1)<.1
    prior=same(pages,'__ctx.R.bossKills')
    guest.evaluate('id=>q.hit(id,false)',boss[0])
    step(pages,3,3)
    wait(host,'q.held.length===1')
    assert host.evaluate('q.boss().hp')==1
    host.evaluate('q.release()')
    step(pages,4,6)
    state=same(pages,'[__ctx.R.phase,__ctx.R.bossKills,__SAVE.unlock,__ctx.R.cands,!!q.boss()]')
    assert state[:3]==['warn',prior+1,10] and 'home' in state[3] and not state[4],state
    assert not errors,errors
    print(browser.browser_type.name,boss[1],'遅延と重複10便・残り1HP・撃破1回・両者の次の札 OK')

if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            br=launch(pw,'--webkit' in sys.argv)
            try:
                run(br,f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
            finally:
                br.close()
    finally:
        server.shutdown()
