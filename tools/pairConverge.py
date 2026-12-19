"""通信 p6 の取りこぼしと重複をローカルの2画面で再現。docs/pairConverge.md"""
import sys
from playwright.sync_api import sync_playwright
from pairAudit import API, room
from shot import serve


def wait(p, expr):
    p.wait_for_function('()=>' + expr, polling=40, timeout=12000)


def tick(*pages, rounds=1):
    for _ in range(rounds):
        for p in pages:
            p.evaluate("probe.tick(3)")
            p.wait_for_timeout(60)


def start(a, b):
    room(a, b)
    a.wait_for_selector('[data-a=pairGo]:not(.off)')
    a.eval_on_selector('[data-a=pairGo]', 'e=>e.click()')
    for p in (a, b):
        wait(p, 'window.__ctx.pair && __ctx.mode==="battle"')
        p.evaluate("""async()=>{
          const world=await import('/game/net/world.js'), roll=await import('/game/roll.js');
          const c=__ctx;
          c.paused=true; c.P.hp=c.P.max=99999; c.B.S.atk=0; __tune.spawnPerSec=0;
          window.probe={
            world,roll,
            tick(n){for(let i=0;i<n;i++)world.tickWorld(.05)},
            live(){return c.foesList.filter(e=>e.hp>0 && e.id && !e.fall)},
            target(id){return this.live().find(e=>e.id===id)},
            state(){return [c.kills,c.bonus,c.R.roll,c.R.phase,this.live().map(e=>e.id).sort((a,b)=>a-b)]}
          };
        }""")
    tick(a, b, rounds=5)
    wait(b, 'probe.world.worldStat().startsWith("写し")')
    assert a.evaluate('probe.state()') == b.evaluate('probe.state()')
    before = b.evaluate('probe.world.worldStat()')
    b.evaluate('probe.tick(22)')
    tick(a,b)
    assert b.evaluate('probe.world.worldStat()') == before
    print('OK 1.1秒の一時停止は全件の再取得なし')


def hits(a, b):
    # 1つのダメージ便を2度受けても、引くのは1回。次の1便を落としても仮のHPを戻せる。
    target, hp = a.evaluate('()=>{const e=probe.live()[0];return [e.id,e.hp]}')
    a.evaluate("""()=>{
      probe.bin=__link.onBin;
      __link.onBin=b=>{probe.bin(b);probe.bin(b)};
    }""")
    b.evaluate('id=>__hit(probe.target(id),5,0,0,"atk",{})', target)
    tick(b, a, rounds=3)
    for p in (a, b):
        assert abs(p.evaluate('id=>probe.target(id).hp', target)-(hp-5)) < .1
    a.evaluate('()=>{__link.onBin=()=>{}}')
    b.evaluate('id=>__hit(probe.target(id),8,0,0,"atk",{})', target)
    tick(b, a, rounds=2)
    assert b.evaluate('id=>probe.target(id).hp', target) < hp-10
    a.evaluate('()=>{__link.onBin=probe.bin}')
    tick(a, b, rounds=8)
    assert abs(b.evaluate('id=>probe.target(id).hp', target)-(hp-5)) < .1
    print('OK ダメージの重複・最後の便の欠落')


def chain(a, b):
    # ゲストの必殺技確定中に、撃破効果でもう1体を攻撃。本人の効果と共有の数を区別。
    b.evaluate("""()=>{
      const c=__ctx, [x,y]=probe.live(), kill=c.onKill;
      c.P.spT=10;c.P.spCut=1;
      probe.personal=c.REP.kills;
      c.onKill=(e,...args)=>{
        kill(e,...args);
        if(e===x){
          c.onKill=kill;
          __hit(y,y.hp+1,0,0,'sp',{depth:1,origin:'sp'});
        }
      };
      __hit(x,x.hp+1,0,0,'sp',{depth:0,origin:'sp'});
    }""")
    n=a.evaluate('__ctx.kills')
    tick(b,a,rounds=6)
    assert a.evaluate('__ctx.kills') == b.evaluate('__ctx.kills') == n+2
    assert b.evaluate('[__ctx.REP.kills-probe.personal,__ctx.P.spT]') == [2,10]
    print('OK 確定から連鎖した攻撃・必殺技の待ち時間')


def recovery(a, b):
    before = b.evaluate('probe.state()')
    # 画面のこまを一度も回さず、切断→再接続。切れた間に生まれた敵も含めて倒す。
    b.evaluate("""()=>{
      probe.ws=WebSocket; window.WebSocket=class {readyState=0;close(){}};
      probe.receive=__link.onWorld; probe.packets=[];
      __link.onWorld=m=>{
        if(m.sy){
          probe.packets.push(m);
          if(m.sy.i===1 && !probe.retry) return;
        }
        probe.receive(m);
      };
      __link.kick()
    }""")
    wait(a,'!__link.mate()?.on')
    a.evaluate("""()=>{
      for(let i=0;i<8;i++)__wave(i%2,14);
      probe.tick(1);
      for(const e of probe.live().slice(0,37))__hit(e,e.hp+1,0,0,'atk',{depth:0});
      probe.tick(3);
    }""")
    after = a.evaluate('probe.state()')
    assert after[0] == before[0]+37 and len(after[-1])>64
    b.evaluate("()=>{window.WebSocket=probe.ws;dispatchEvent(new Event('online'))}")
    wait(b, '__link.s.on && __link.mate()?.on')
    wait(a, '__link.mate()?.on')
    tick(b)
    wait(b, 'probe.packets.at(-1)?.sy.i===probe.packets[0]?.sy.of-1')
    assert b.evaluate('probe.state()') == before, '途中の便だけで世界が変わった'
    b.evaluate('probe.retry=true')
    tick(a, b, rounds=8)
    wait(b,'probe.world.worldStat().startsWith("写し")')
    assert b.evaluate('probe.state()') == after
    b.evaluate("""()=>{
      __link.onWorld=probe.receive;
      for(const m of probe.packets)probe.receive(m);
    }""")
    assert b.evaluate('probe.state()') == after
    print('OK 瞬断・分割便の途中欠落・再送・重複、撃破37体、生存',len(after[-1]))


def vote(a,b):
    # ゲストだけが古いロール。次の警告で取り直し、同じ札の前ロールの投票は拒否。
    b.evaluate('__ctx.R.roll++')
    a.evaluate('__ctx.R.gauge=1;__step(1)')
    tick(a,b,rounds=5)
    wait(b,'__ctx.R.phase==="warn"')
    assert a.evaluate('__ctx.R.roll') == b.evaluate('__ctx.R.roll')
    a.evaluate("""()=>{
      const R=__ctx.R;
      for(const [r,s] of [[R.roll-1,R.seed],[R.roll,R.seed-1]])
        __link.onWorld({r:__link.cur(),g:0,ev:[['v',R.cands[0],r,s]]});
    }""")
    assert not a.evaluate('__ctx.R.mate')
    b.evaluate('probe.roll.choose(2)')
    wait(a,'__ctx.R.mate===__ctx.R.cands[2]')
    print('OK ロールのずれを修復・前の投票を拒否・今の投票を反映')


def run(br, url):
    pages = [br.new_page(viewport={'width':390,'height':844},has_touch=True) for _ in range(2)]
    errors = []
    try:
        for p in pages:
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.set_default_timeout(60000)
            p.goto(url)
            p.wait_for_function('window.__boot && window.__link',timeout=60000)
            if '--light' in sys.argv:
                p.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
        start(*pages)
        hits(*pages)
        chain(*pages)
        recovery(*pages)
        vote(*pages)
        assert not errors, errors
    finally:
        for p in pages:
            p.evaluate('window.__link?.leave()')


if __name__ == '__main__':
    server = serve()
    try:
        with sync_playwright() as pw:
            br = (pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv
                  else pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            run(br, f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        server.shutdown()
