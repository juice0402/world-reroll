"""ローカル2画面。p9の切断境界で拾得の欠落・重複、帰還後のセーブを調べる。"""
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
  p.loot=await import('/game/net/loot.js');
  // 写し→計算側の拾得通知、計算側→写しの受領通知を1回ずつ落とす。
  const world=__link.world, receive=__link.onWorld, bin=__link.onBin;
  p.trace=[];p.snapshots=0;
  p.record=(direction,m)=>{
    p.trace.push([direction,__link.session,m.g,m.n,m.sy?.i,m.ev?.map(e=>e[0])]);
    if(p.trace.length>12)p.trace.shift();
  };
  __link.onWorld=m=>{p.record('in',m);receive(m)};
  __link.onBin=m=>{p.snapshots++;bin(m)};
  p.lost=p.claims=p.size=0;
  __link.world=m=>{
    p.size=Math.max(p.size,JSON.stringify(m).length);
    if(m.ev?.some(e=>e[0]==='p'))p.claims++;
    if(m.ev?.some(e=>e[0]===p.omit)){
      p.lost++; const key=p.omit; p.omit=null;
      m={...m,ev:m.ev.filter(e=>e[0]!==key)};
    }
    p.record('out',m);
    world(m);
  };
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
        raise AssertionError(('準備時の素材',id,status,[p.evaluate('[probe.status(),probe.loot.mine().slice(-3),probe.trace,probe.snapshots,__link.s.seats.map(s=>s?.run),__link.cur()]') for p in (a,b)]))
    start(a,b)
    for p in (a,b): p.evaluate(INIT)

    if '--handoff' in sys.argv:
        # 同じ物を両方で回収。さらに旧進行役で生成・回収し、まだ通信に載っていない物を作る。
        shared=item()
        before=counts()
        cut(a,b)
        for p in (a,b): p.evaluate('id=>probe.take(id)',shared)
        unseen=a.evaluate('probe.spawn()')
        a.evaluate('id=>probe.take(id)',unseen)
        tick(a,rounds=2)
        b.evaluate('probe.tick(110)')
        assert b.evaluate("probe.world.worldStat().startsWith('計算1')")
        restore(a,b)
        settle()
        check('進行役交代中の同時拾得と片側で確定した分',diff(before),[2,2])
        check('復帰後の進行役は1人',[p.evaluate('!__ctx.puppet') for p in (a,b)],[False,True])
        for p in (a,b): p.evaluate('probe.at(-8,8)')
        cut(b,a)
        restore(b,a)
        settle()
        check('交代直後に再び切断しても増えない',diff(before),[2,2])

        # 今度は写しが拾ったこまに帰還する。残る進行役も1回だけ回収する。
        last=b.evaluate('probe.spawn()')
        tick(b,a,rounds=4)
        a.evaluate('id=>{probe.take(id);__ctx.onReturn()}',last)
        for p in (a,b):
            p.wait_for_function('__ctx.mode==="base"')
            assert p.evaluate('__SAVE.last.ok && __link.inRoom()')
        check('写しの帰還直前の拾得が新進行役にも届く',b.evaluate('__SAVE.mats[probe.key]||0'),3)
        check('再読込後の素材',[p.evaluate('''async()=>{
          const {loadSave}=await import('/game/build.js');
          return loadSave().mats[probe.key]||0
        }''') for p in (a,b)],[3,3])
        check('次のソロは従来通り演出終了で1度だけ回収',a.evaluate('''async()=>{
          const D=await import('/game/drops.js');
          __newRun(0);
          const clear=!__ctx.onDrop&&!__ctx.onGrab&&!probe.loot.mine().length;
          probe.spawn(); const d=__drops.at(-1);
          probe.at(d.x,d.z);d.t=1;D.updDrops(.05);
          const initial=probe.count();probe.fly();
          return [clear,initial,probe.count()];
        }'''),[True,0,1])
        if failures: raise AssertionError(failures)
        return

    # 進行役がいない間に相方だけが既存の物を拾う。敵やロールの変化はなし。
    id=item()
    before=counts()
    cut(a,b)
    b.evaluate('id=>probe.take(id)',id)
    tick(b,rounds=3)
    restore(a,b)
    settle()
    check('進行役の瞬断中に相方が拾った分',diff(before),[1,1])

    if '--repeat' in sys.argv:
        # 両方の実接続を閉じる。切断・復帰の順を4通り×5周。部屋番号だけでなく各席を確認。
        for i in range(20):
            ref=counts()
            d=item()
            left,right=(a,b) if i%2==0 else (b,a)
            cut(left,right)
            right.evaluate('window.savedWS=WebSocket; window.WebSocket=class {readyState=0;close(){}}; __link.kick()')
            assert not right.evaluate('__link.s.on')
            b.evaluate('id=>probe.take(id)',d)
            tick(a,b,rounds=2)
            first,second=(a,b) if i%4<2 else (b,a)
            first.evaluate('()=>{window.WebSocket=window.savedWS;dispatchEvent(new Event("online"))}')
            first.wait_for_function('__link.s.on && !__link.mate()?.on')
            restore(second,first)
            for p in (a,b):
                assert p.evaluate('__link.s.seats.every(s=>s.run===__link.cur()&&s.run>0)'), p.evaluate('probe.status()')
            settle()
            check('両方の切断・復帰'+str(i+1),diff(ref),[1,1])
        item()  # 最後の復帰後も新しい生成通知が届くこと
        if failures: raise AssertionError(failures)
        return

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

    before=counts()
    first=item()
    a.evaluate("probe.omit='pa'")
    b.evaluate("probe.omit='p';probe.claims=0")
    b.evaluate('id=>probe.take(id)',first)
    tick(a,b,rounds=21)
    settle()
    check('拾得・受領の両方が1度ずつ消えても1個ずつ',diff(before),[1,1])
    check('送信元ごとに1回だけ消失',[p.evaluate('probe.lost') for p in (a,b)],[1,1])
    check('受領後は再送を止める',b.evaluate('probe.claims'),3)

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

    # 300件より前の同じ番号を再受信しても再び入らない。
    before=counts()
    for p in (a,b):
        p.evaluate('id=>probe.loot.matePicked([[id,probe.key,1]])',first)
    settle()
    check('古い拾得の再送',diff(before),[0,0])

    # 地面いっぱいの360個と直接袋に入る1個。途中の分割便を落としても再取得で復元する。
    cut(b,a)
    a.evaluate('probe.spawn(361)')
    tick(a,rounds=3)
    b.evaluate('''()=>{
      const receive=__link.onWorld;
      probe.missing=0;
      __link.onWorld=m=>{
        if(m.sy?.i===1 && !probe.missing){ probe.missing++; return }
        receive(m);
      };
    }''')
    restore(b,a)
    tick(a,b,rounds=10)
    check('分割された復帰通知を1通欠落',b.evaluate('probe.missing'),1)
    check('満杯時に直接袋に入った1個',diff(before),[1,1])
    floor='__drops.filter(d=>d.id&&!d.mag&&!d.fall).map(d=>d.id).sort((a,b)=>a-b)'
    ground=a.evaluate(floor)
    check('満杯時の地面360個が復元される',len(ground)==360 and ground==b.evaluate(floor),True)
    b.evaluate('id=>{__ctx.B.S.magnet=6;probe.take(id);__ctx.B.S.magnet=0}',ground[0])
    settle()
    check('相方が満杯の地面を回収',diff(before),[361,361])
    check('1通はサーバーの上限以内',all(p.evaluate('probe.size+40<=12000') for p in (a,b)),True)

    # 相方が拾った瞬間に進行役側で床が崩れ、落下演出も終わってから通知が届く。
    before=counts()
    id=item()
    b.evaluate('id=>probe.take(id)',id)
    a.evaluate('id=>{probe.collapse(id);probe.fly()}',id)
    settle()
    check('崩壊より遅れた拾得',diff(before),[1,1])

    # 帰還時に飛行中の共有素材も保存したか。
    id=item()
    before=counts()
    prev=[p.evaluate('__SAVE.mats[probe.key]||0') for p in (a,b)]
    b.evaluate("""id=>{
      const back=__ctx.onReturn;
      window.arrivals=[];
      __ctx.onReturn=()=>{ arrivals.push(!!probe.here(id)?.mag); back(); };
    }""",id)
    # 進行役は吸い寄せ開始と同じこまに帰還。相方への通知は定期便を待てない。
    a.evaluate('''async id=>{
       const d=probe.here(id), D=await import('/game/drops.js');
       probe.at(d.x,d.z); d.t=1; D.updDrops(.05);
       if(!d.mag)throw Error('吸い寄せ開始前');
       __ctx.onReturn();
    }''',id)
    # 現仕様は1人が入ると2人帰還。相方に手動の帰還を重ねず、両方の保存結果を確認。
    for i,p in enumerate((a,b)):
        p.wait_for_function('__ctx.mode==="base"')
        saved=p.evaluate("""()=>{
          const s=JSON.parse(localStorage.getItem("world-reroll.save.v1"));
          return [s.last.ok,(s.mats[probe.key]||0),__link.inRoom()];
        }""")
        check(['進行役の帰還','相方も自動帰還'][i],saved,[True,prev[i]+before[i]+1,True])
    check('相方の吸い寄せ中に1度だけ帰還',b.evaluate('arrivals'),[True])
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
