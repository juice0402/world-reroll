"""ローカル2画面。p8の切断境界で拾得の欠落・重複、帰還後のセーブを調べる。"""
import sys
from playwright.sync_api import sync_playwright
from pairAudit import API
from pairConverge import start,tick
from pairSyncAudit import cut,restore
from shot import serve

INIT = """async()=>{
  const p=probe, c=__ctx, D=await import('/game/drops.js');
  const {SPECIAL_MATS}=await import('/game/data/dims.js');
  const {sideOf}=await import('/game/field.js');
  p.net=p.tick;
  const {updMate,M}=await import('/game/mate.js');
  p.mate=M;
  p.frame=()=>updMate(1/60);
  const send=__link.pos;
  p.packets=0;
  __link.pos=q=>{p.packets++;send(q)};
  p.key=SPECIAL_MATS.starShard.id;
  p.count=()=>c.bag[p.key]||0;
  p.status=()=>[p.world.worldStat(),__link.s.on,__link.mate()?.on,__link.session,__drops.length];
  p.here=id=>__drops.find(d=>d.id===id&&!d.fall);
  p.at=(x,z)=>c.P.pos.set(x,0,z);
  p.at(-8,8); c.B.S.magnet=0;
  p.spawn=(n=1)=>{for(let i=0;i<n;i++)D.spawnItem(8,-5,SPECIAL_MATS.starShard);return __drops.at(-1).id};
  p.fly=(n=80)=>{for(let i=0;i<n;i++)D.updDrops(.05)};
  p.take=id=>{
    const d=p.here(id);
    if(!d)return;
    p.at(d.x,d.z);d.t=1;D.updDrops(.05);
    p.fly();
    p.at(-8,8);
  };
  p.collapse=id=>{const d=p.here(id);if(d)D.fallDrops(sideOf(d.x,d.z))};
}"""


def run(a,b):
    failures=[]
    def check(name,got,expected):
        if got!=expected:
            failures.append(name)
        print('OK' if got==expected else 'NG',name,got,'期待',expected,flush=True)
    def counts():
        return [p.evaluate('probe.count()') for p in (a,b)]
    def diff(prev):
        return [x-y for x,y in zip(counts(),prev)]
    def settle():
        tick(a,b,rounds=4)
        for p in (a,b):
            p.evaluate('probe.fly()')
        tick(a,b,rounds=2)
    def item():
        # 次の条件の準備中は、両方がつながり進行役と写しがそろってから生成する。
        for _ in range(12):
            status=[p.evaluate('probe.status()') for p in (a,b)]
            if (all(s[1] and s[2] for s in status) and
                    status[0][0].startswith('計算') and status[1][0].startswith('写し')):
                break
            tick(a,b)
        else:
            raise AssertionError(('準備時の接続',status))
        id=a.evaluate('probe.spawn()')
        tick(a,b,rounds=3)
        for _ in range(10):
            if b.evaluate('id=>!!probe.here(id)',id):
                return id
            tick(a,b)
        raise AssertionError(('準備時の素材',id,status,[p.evaluate('probe.status()') for p in (a,b)]))
    start(a,b)
    for p in (a,b): p.evaluate(INIT)

    # 進行役がいない間に相方だけが既存の物を拾う。敵やロールの変化はなし。
    id=item()
    before=counts()
    cut(a,b)
    b.evaluate('id=>probe.take(id)',id)
    tick(b,rounds=3)
    restore(a,b)
    settle()
    check('進行役の瞬断中に相方が拾った分',diff(before),[1,1])

    # 旧回線がサーバーではまだ生きたまま、新回線が先に同じ席に戻る。
    # 進行役は旧回線からの受信を無視する。相方には「席が空いた」が届かない。
    overlap=item()
    prev=counts()
    a.evaluate('''()=>{
      window.savedWS=WebSocket;
      const close=WebSocket.prototype.close;
      WebSocket.prototype.close=function(){window.staleSocket=this};
      window.WebSocket=class {readyState=0;close(){}};
      try {__link.kick()} finally {savedWS.prototype.close=close}
    }''')
    assert b.evaluate('__link.mate().on')
    b.evaluate('id=>probe.take(id)',overlap)
    tick(b,rounds=3)
    restore(a,b)
    a.evaluate('window.staleSocket.close()')
    settle()
    check('切断通知より先に進行役が同じ席を取り直した場合',diff(prev),[1,1])
    before=counts()

    # 交互に通信を切り、静止したままでも復帰直後に位置を送るか。
    for i in range(6):
        left,right=(a,b) if i%2==0 else (b,a)
        cut(left,right)
        for p in (left,right):
            assert p.evaluate('()=>{const n=probe.packets;probe.frame();return n===probe.packets}')
        left.evaluate('x=>probe.at(x,8)',i-3)
        restore(left,right)
        for p in (left,right):
            assert p.evaluate('()=>{const n=probe.packets;probe.frame();return n+1===probe.packets}')
        right.wait_for_timeout(100)
        right.evaluate('probe.frame()')
        assert right.evaluate('probe.mate.on&&probe.mate.pos.x===('+str(i-3)+')')
        tick(a,b,rounds=2)
        assert a.evaluate('probe.state()')==b.evaluate('probe.state()')
    check('交互に6回つなぎ直した後も二重回収なし',diff(before),[0,0])
    for p in (a,b): p.evaluate('probe.at(-8,8)')
    if '--loot-boundaries' not in sys.argv:
        if failures: raise AssertionError(failures)
        return

    # 撃破通知に付かない後発の素材。切断中に出て拾われた場合と地面にある場合。
    before=counts()
    cut(b,a)
    id=a.evaluate('probe.spawn()')
    a.evaluate('id=>probe.take(id)',id)
    tick(a,rounds=2)
    other=a.evaluate('probe.spawn()')
    tick(a,rounds=2)
    restore(b,a)
    settle()
    check('切断中に出て回収した星のかけら',diff(before),[1,1])
    check('切断中に出て地面に残った星のかけら',b.evaluate('id=>!!probe.here(id)',other),True)
    a.evaluate('id=>probe.take(id)',other)
    settle()

    # 拾った直後に床が落ちる。まだ拾っていない物は失う。
    before=counts()
    id=item()
    a.evaluate('id=>probe.take(id)',id)
    tick(a,b,rounds=2)
    b.evaluate('id=>probe.collapse(id)',id)
    settle()
    check('飛んでいる途中の床崩壊',diff(before),[1,1])

    # 地面は360個。300件の控えからあふれる320個を切断中に連続で回収。
    before=counts()
    last=a.evaluate('probe.spawn(320)')
    tick(a,b,rounds=6)
    assert b.evaluate('id=>!!probe.here(id)',last)
    cut(b,a)
    a.evaluate('id=>{__ctx.B.S.magnet=6;probe.take(id);__ctx.B.S.magnet=0}',last)
    tick(a,rounds=3)
    restore(b,a)
    settle()
    check('切断中の320個連続拾得',diff(before),[320,320])

    # 帰還時に飛行中の共有素材も保存したか。
    id=item()
    before=counts()
    a.evaluate('id=>probe.take(id)',id)
    tick(a,b,rounds=2)
    prev=b.evaluate('__SAVE.mats[probe.key]||0')
    b.evaluate('__ctx.onReturn()')
    saved=b.evaluate('''()=>JSON.parse(localStorage.getItem("world-reroll.save.v1")).mats[probe.key]||0''')
    check('相方への飛行中に帰還',saved-prev,before[1]+1)
    if failures: raise AssertionError(failures)


def main():
    server=serve()
    try:
        with sync_playwright() as pw:
            br=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
                pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            pages=[br.new_page(viewport={'width':390,'height':844},has_touch=True) for _ in range(2)]
            errors=[]
            try:
                for p in pages:
                    p.on('pageerror',lambda e: errors.append(str(e)))
                    p.goto(f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
                    p.wait_for_function('window.__boot && window.__link')
                    p.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
                run(*pages)
                assert not errors,errors
            finally:
                for p in pages:p.evaluate('window.__link?.leave()')
                br.close()
    finally:
        server.shutdown()


if __name__=='__main__': main()
