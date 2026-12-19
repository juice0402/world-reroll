"""ローカルの2画面で攻撃確定、遅い便と進行役の交代を調べる。docs/pairHit.md"""
import sys
from playwright.sync_api import sync_playwright
from pairAudit import API
from pairConverge import start,tick
from pairSyncAudit import cut,restore,check,failed,wait
from shot import serve


def init(p):
    p.evaluate("""async()=>{
      const {tickWorld}=await import('/game/net/world.js');
      const c=__ctx;
      probe.net=probe.tick;
      probe.frame=(fps)=>tickWorld(1/fps);
      probe.hp=id=>probe.target(id).hp;
      probe.next=()=>probe.live().find(e=>!e.d.loot).id;
      probe.hit=(id,d,src='atk')=>__hit(probe.target(id),d,0,0,src,{origin:src,depth:0});
      probe.kill=(id)=>probe.hit(id,probe.hp(id)+1);
      const kill=c.onKill;
      c.onKill=(e,s,m)=>{probe.last=[e.id,s,m?.origin];kill(e,s,m)};
    }""")


def stale(a,b):
    # 攻撃前の便を保存し、攻撃が確定した後で同じ便を再び渡す。
    target=a.evaluate('probe.next()')
    b.evaluate("""()=>{
      probe.rx=__link.onBin;
      __link.onBin=m=>{if(!probe.old && new Uint8Array(m)[0]===1)probe.old=m;probe.rx(m)};
    }""")
    a.evaluate('id=>probe.target(id).pk.aggro=true',target)
    tick(a,rounds=2)
    wait(b,'!!probe.old')
    b.evaluate('id=>probe.hit(id,7)',target)
    tick(b,a,rounds=3)
    expect=a.evaluate('id=>probe.hp(id)',target)
    actual=b.evaluate("""id=>{
      __link.onBin=probe.rx;
      const x=probe.hp(id);
      __link.onBin(probe.old);
      return [x,probe.hp(id)];
    }""",target)
    check('受領済みの攻撃より前の敵一覧を遅らせてもHPが戻らない',all(abs(x-expect)<.1 for x in actual),actual)
    tick(a,b,rounds=3)


def mixed(a,b):
    # 相方の削りがまだ見えていない間に同じ敵に連撃。1撃目で倒した場合の効果を調べる。
    for first,second in [('sp','atk'),('atk','sp')]:
        id=a.evaluate('probe.next()')
        hp=a.evaluate('id=>probe.hp(id)',id)
        a.evaluate('([id,d])=>probe.hit(id,d)',[id,hp*.5])
        b.evaluate("""([id,d,s,t])=>{
          __ctx.P.spT=10;__ctx.P.spCut=1;
          probe.hit(id,d,s);probe.hit(id,d,t);
        }""",[id,hp*.6,first,second])
        tick(b,a,rounds=4)
        actual=b.evaluate('[probe.last,__ctx.P.spT]')
        check('1撃目で倒した連撃 '+first+'→'+second,actual[0]==[id,first,first] and
              (actual[1]==10 if first=='sp' else actual[1]<10),actual)



def wrap(a,b):
    # 定期便をローカルで収集し、番号の一周と半周を超える中断を実際の受信口に渡す。
    frames=a.evaluate("""()=>{
      const send=__link.bin, all=[];
      __link.bin=m=>all.push([...new Uint8Array(m)]);
      try { probe.net(800); } finally { __link.bin=send; }
      return all;
    }""")
    assert len(frames)>=395
    stats=b.evaluate("""all=>{
      const before=probe.world.worldStat();
      const feed=m=>__link.onBin(new Uint8Array(m).buffer);
      all.slice(0,260).forEach(feed);
      const after=probe.world.worldStat();
      all.slice(-5).forEach(feed);
      return [before,after,probe.world.worldStat()];
    }""",frames)
    check('位置の通し番号が一周しても継続、長い欠落は再取得',stats[0]==stats[1] and stats[2].startswith('そろえ中'),stats)
    tick(b,a,rounds=4)
    assert b.evaluate('probe.world.worldStat().startsWith("写し")')


def lost_notice(a,b):
    id=a.evaluate('probe.next()')
    hp=a.evaluate('id=>probe.hp(id)',id)
    a.evaluate('([id,d])=>probe.hit(id,d)',[id,hp*.5])
    b.evaluate("""([id,d])=>{
      const receive=__link.onWorld;
      __link.onWorld=m=>{
        if(m.ev?.some(e=>e[0]==='k'&&e[1]===id)){
          probe.missed=true;__link.onWorld=receive;return;
        }
        receive(m);
      };
      __ctx.P.spT=10;
      probe.hit(id,d,'sp');probe.hit(id,d,'atk');
    }""",[id,hp*.6])
    tick(b,a,rounds=6)
    actual=b.evaluate('[probe.missed,probe.last,__ctx.P.spT]')
    check('撃破通知の欠落後も最初の一撃を復元',actual==[True,[id,'sp','sp'],10],actual)
    assert a.evaluate('probe.state()')==b.evaluate('probe.state()')


def timing(a,b):
    # 定期便の直後に攻撃。送信までの描画フレーム数を両者で計る。
    for fps in (30,60,120):
        for p,other in [(a,b),(b,a)]:
            target=p.evaluate('probe.next()')
            frames=p.evaluate("""([id,fps])=>{
              const kind=__ctx.puppet?'bin':'world', send=__link[kind];
              let emitted=false;
              __link[kind]=m=>{
                if(kind==='bin'||m.ev?.some(e=>e[0]==='k'&&e[1]===id)) emitted=true;
                send(m);
              };
              try{
                probe.frame(10);
                probe.kill(id);
                for(let i=1;i<=fps;i++){probe.frame(fps);if(emitted)return i}
              }finally{__link[kind]=send}
            }""",[target,fps])
            tick(b,a,rounds=3)
            label=('進行役' if p==a else '相方')+str(fps)+'fps 撃破の送信待ち'
            check(label,frames==1 and other.evaluate('id=>!probe.target(id)',target),frames)


def handoff(a,b):
    # 受領されなかったダメージを保留して進行役を2度交代。元の宛先へ旧世代の便を渡す。
    id=a.evaluate('probe.next()')
    hp=a.evaluate('id=>probe.hp(id)',id)
    b.evaluate("""id=>{
      const send=__link.bin;
      __link.bin=m=>probe.held=Array.from(new Uint8Array(m));
      probe.kill(id);probe.net(4);
      __link.bin=send;
    }""",id)
    old=b.evaluate('probe.held')
    cut(a,b)
    b.evaluate('probe.net(110)')
    assert b.evaluate('!__ctx.puppet')
    value=b.evaluate('id=>probe.hp(id)',id)
    check('交代時に未確定の致死ダメージを取り消す',abs(value-hp)<.1,[hp,value])
    restore(a,b)
    assert a.evaluate('!!__ctx.puppet')
    cut(b,a)
    a.evaluate('probe.net(110)')
    assert a.evaluate('!__ctx.puppet')
    restore(b,a)
    state=a.evaluate("""([id,bytes])=>{
      const e=probe.target(id), prev=e.hp;
      __link.onBin(new Uint8Array(bytes).buffer);
      return [prev,e.hp]
    }""",[id,old])
    check('2回の交代前に出た古い攻撃を除外',state[0]==state[1],state)
    tick(a,b,rounds=3)
    check('両者の敵一覧と戦果が一致',a.evaluate('probe.state()')==b.evaluate('probe.state()'),id)


def run(br,url):
    pages=[br.new_page(viewport={'width':390,'height':844},has_touch=True) for _ in range(2)]
    errors=[]
    try:
        for p in pages:
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.set_default_timeout(60000)
            p.goto(url)
            p.wait_for_function('window.__boot && window.__link')
            if '--light' in sys.argv:
                p.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
        start(*pages)
        for p in pages:
            init(p)
        stale(*pages)
        wrap(*pages)
        mixed(*pages)
        lost_notice(*pages)
        timing(*pages)
        handoff(*pages)
        check('画面例外なし',not errors,errors)
    finally:
        for p in pages:
            p.evaluate('window.__link?.leave()')


if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            br=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
                pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            run(br,f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        server.shutdown()
    if failed:
        sys.exit('要確認 '+str(failed))
