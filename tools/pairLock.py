"""選択・床が崩れる瞬間・1ロール分の回線断を2画面で検査。ローカルの部屋を起動して実行。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from pairAudit import room, API
from pairEdge import start
from pairFour import step, same, wait
from pairSyncAudit import cut, restore


INIT = """async()=>{
 window.field=await import('/game/field.js');
 window.byId=id=>__ctx.foesList.find(e=>e.id===id);
 window.foeState=ids=>ids.map(id=>{
   const e=byId(id);return e?[e.id,e.fall,e.hp>0]:null;
 });
 window.seam=()=>{
   for(let z=-8.5;z<9;z++){
     const x=field.splitX(z);if(field.free(x,z,.4))return [x,z];
   }
   throw Error('歩ける境目なし');
 };
 // 移動の最後に、まだ相手に送れていない距離を残す。
 __ctx.P.pos.x+=.72;__ctx.P.moving=true;
}"""


def lock(a,b):
    pages=[a,b]
    step(pages,3,4)
    for p in pages:
        p.evaluate(INIT)
    ids=a.evaluate("""()=>{
      const es=q.alive().filter(e=>!e.d.loot&&!e.big&&e.drop<=0).slice(0,3);
      if(es.length!==3) throw Error('敵が3体未満');
      // 移動と同じこまで3択。1体は待機中として通常の位置間引きの対象にする。
      // 壁や穴へ押すと退避中に落ち、後の境界検査を始める前に失格になる。
      for(const [i,e] of es.entries()) {
        e.pk={aggro:i!==1};
        const dx=[1.15,-1.15,.5,-.5].find(d=>field.free(e.x+d,e.z,.05));
        if(dx===undefined) throw Error('移動先の床なし '+e.id);
        e.x+=dx;
      }
      __ctx.R.gauge=1; __step(1); return es.map(e=>e.id);
    }""")
    wait(b,"__ctx.R.phase==='warn'")
    step(pages,3,3)
    assert same(pages,'__ctx.R.cands') and same(pages,"!rollSeal.hidden")
    xy="ids=>ids.map(id=>[byId(id).x,byId(id).z])"
    host,guest=[p.evaluate(xy,ids) for p in pages]
    err=max(abs(x-y) for u,v in zip(host,guest) for x,y in zip(u,v))
    assert err<=.00126,(host,guest)
    for p,other in [(a,b),(b,a)]:
        assert p.evaluate('__mate().g.visible')
        for axis in ['x','z']:
            pos=p.evaluate('__mate().g.position.'+axis)
            want=other.evaluate('__ctx.P.pos.'+axis)
            assert abs(pos-want)<=.0051,(axis,pos,want)
    def clocks():
        return [p.evaluate('[__ctx.t,__ctx.P.hp,__ctx.P.atkT,__ctx.P.spT]') for p in pages]
    initial=clocks()
    step(pages,4,5)
    assert initial==clocks() and b.evaluate(xy,ids)==guest
    print('OK 選択中の敵と相手の停止位置・戦闘時計、敵の最大軸差',round(err,5),flush=True)
    return ids


def collapse(a,b,ids):
    pages=[a,b]
    for p in pages:
        p.evaluate('q.safe()')
    b.evaluate('q.pick(2)')
    step(pages,3,2)
    # 受信は非同期。投票の時計は止めて待ち、次の1こまで表示を確認。
    wait(a,"__ctx.R.mate===__ctx.R.cands[2]")
    step(pages,1)
    assert a.evaluate('q.marks()')==[2]
    a.evaluate('__ctx.R.t=__ctx.R.warn;__step(1)')
    wait(b,"__ctx.R.phase==='escape'")
    step(pages,4,2)
    assert same(pages,'__ctx.R.pick===__ctx.R.cands[2]')
    side=same(pages,'__ctx.R.side')
    before=[p.evaluate('foeState',ids[1:]) for p in pages]
    assert before==[[[i,False,True] for i in ids[1:]]]*2,before
    # 境界から左右0.08マス。片側は1こま前の逆側に見える。位置の定期便だけ送信待ち。
    for p,sign in [(a,1),(b,-1)]:
        p.evaluate("""([ids,sign])=>{
          const [x,z]=seam();
          for(let i=1;i<=2;i++)Object.assign(byId(ids[i]),{
            x:x+sign*(i===1 ? .08 : -.08),z,frz:3,kx:0,kz:0
          });
        }""",[ids,sign])
    a.evaluate("""()=>{
      probe.releaseSnap=__link.snapBlocked;__link.snapBlocked=()=>true;
      __ctx.R.t=__ctx.R.warn;__step(1)
    }""")
    wait(b,"__ctx.R.phase==='fall'")
    step(pages,2,2)
    states=[p.evaluate('foeState',ids[1:]) for p in pages]
    print('崩壊時の敵 [番号, 落下, HPあり]',states,flush=True)
    assert states[0]==states[1]==[[ids[1],side==1,True],[ids[2],side==0,True]],(side,states)
    a.evaluate('__link.snapBlocked=probe.releaseSnap')
    uneven(pages,5,2)
    assert same(pages,'[__ctx.R.roll,__ctx.R.phase,__sides(0),__sides(1)]')[:2]==[1,'hunt']
    print('OK 退避投票と送信待ち中の落下、次の世界',flush=True)


def uneven(pages,host_steps,guest_steps):
    # 同じ実時間で片側のゲーム時計だけ4割進む。通信の到着と描画を分けて比較する。
    a,b=pages
    for _ in range(55):
        step([a],host_steps)
        phase=a.evaluate('__ctx.R.phase')
        if phase=='build':
            wait(b,"__ctx.R.phase==='build'")
        if phase=='hunt':
            wait(b,"field.sideState(__ctx.R.side)==='ok'")
        step([b],guest_steps)
        assert same(pages,'__ctx.R.phase')==phase
        if phase=='hunt':
            same(pages,'[__ctx.R.roll,__ctx.R.seed,__sides(0),__sides(1)]')
            print('OK 速度差',host_steps,guest_steps,'組み上げ・完成・ロール一致',flush=True)
            return
        if phase=='build':
            assert same(pages,"field.sideState(__ctx.R.side)")=='build'
    raise AssertionError('速度差で進行停止')


def lost(pages,kind):
    a,b=pages
    before=same(pages,'__ctx.R.roll')
    a.evaluate('q.warn()')
    step(pages,6,3)
    wait(b,"__ctx.R.phase==='warn'")
    assert same(pages,'__ctx.R.phase')=='warn'
    for p in pages:
        p.evaluate('q.safe()')
    a.evaluate("""kind=>{
      const send=__link.world;probe.lost=0;
      __link.world=m=>{
        if (m.ev?.some(e=>e[0]===kind)) {
          probe.lost++;__link.world=send;return;
        }
        send(m);
      };
      q.pick(0);__ctx.R.t=__ctx.R.warn;__step(1);
    }""",kind)
    wait(b,"__ctx.R.phase==='escape'")
    a.evaluate('__ctx.R.t=__ctx.R.warn;__step(1)')
    wait(b,"__ctx.R.phase==='fall'")
    finish(pages)
    assert a.evaluate('probe.lost')==1
    assert same(pages,'[__ctx.R.roll,__sides(0),__sides(1)]')[0]==before+1
    assert same(pages,'[field.sideState(0),field.sideState(1)]')==['ok','ok']
    print('OK 欠落した通知から復帰',kind,flush=True)


def finish(pages):
    for _ in range(30):
        step(pages,6)
        if all(p.evaluate('__ctx.R.phase==="hunt"') for p in pages):
            return
    raise AssertionError('次の世界に進まない')


def missed(a,b):
    # 一方の回線を閉じたまま地形が入れ替わり、さらに次の投票が始まる。
    cut(b,a)
    a.evaluate("""()=>{
      const r=__ctx.R;r.gauge=1; __step(1);q.safe(); __step(16);q.pick(1);
      r.t=r.warn;__step(1);r.t=r.warn;__step(1)
    }""")
    finish([a])
    a.evaluate('__ctx.R.gauge=1;__step(34);q.pick(0)')
    restore(b,a)
    pages=[a,b]
    step(pages,2,3)
    assert same(pages,'[__ctx.R.phase,__ctx.R.roll,__sides(0),__sides(1)]')[:2]==['warn',2]
    assert same(pages,'[field.sideState(0),field.sideState(1)]')==['ok','ok']
    assert b.evaluate('q.marks()')==[0]
    floor="""()=>{
      const cells=[];for(let i=0;i<field.F.W;i++)for(let j=0;j<field.F.H;j++)
        cells.push(+field.walkCell(i,j));
      return cells.join('');
    }"""
    assert '1' in same(pages,floor)
    b.evaluate('q.pick(0)')
    step(pages,3,3)
    wait(a,"__ctx.R.mate===__ctx.R.cands[0]")
    step(pages,1)
    assert a.evaluate('q.marks()')==[0]
    a.evaluate('__ctx.R.t=__ctx.R.warn;__step(1)')
    wait(b,"__ctx.R.phase==='escape'")
    step(pages,2)
    assert same(pages,"field.sideState(1-__ctx.R.side)==='ok' && __ctx.R.pick===__ctx.R.cands[0]")
    assert '1' in same(pages,floor)
    print('OK 切断をまたぐ投票、完成した両方の床の通行判定、退避先',flush=True)


def missed_boss(pages):
    # 完成と界主の出現が同時の便を落とす。再取得後に同じ1体だけが残るか。
    a,b=pages
    for p in pages:
        p.evaluate('__ctx.R.roll=9')
    a.evaluate('q.warn(0);__step(1)')
    wait(b,"__ctx.R.phase==='warn'")
    boss=same(pages,'__ctx.R.cands[0]')
    for p in pages:
        p.evaluate('q.safe();__step(24)')
    a.evaluate("""()=>{
      const send=__link.world;
      probe.lostBoss=0;
      __link.world=m=>{
        if(m.ev?.some(e=>e[0]==='s' && e[1].b?.boss)){
          probe.lostBoss++;__link.world=send;return;
        }
        send(m);
      };
      q.pick(0);__ctx.R.t=__ctx.R.warn;__step(1);
    }""")
    wait(b,"__ctx.R.phase==='escape'")
    a.evaluate('__ctx.R.t=__ctx.R.warn;__step(1)')
    wait(b,"__ctx.R.phase==='fall'")
    query="""()=>[__ctx.R.phase,__ctx.R.roll,!!__ctx.puppet,
        __ctx.foesList.filter(e=>e.big?.boss && e.hp>0 && !e.fall)
        .map(e=>[e.id,e.k,Math.round(e.max*10)])]"""
    for _ in range(40):
        step(pages,5)
        states=[p.evaluate(query) for p in pages]
        if all(s[0]=='boss' and s[3] for s in states): break
    assert a.evaluate('probe.lostBoss')==1,states
    for i,s in enumerate(states):
        assert s[:3]==['boss',10,bool(i)] and len(s[3])==1,states
        assert s[3]==states[0][3] and s[3][0][0] and s[3][0][1]==boss,states
    print('OK 界主出現の便が欠落しても両画面で同じ1体',states,flush=True)


def run(br,url):
    errors=[]
    pages=[br.new_page(viewport={'width':w,'height':h},has_touch=True)
           for w,h in [(390,844),(320,568)]]
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='warning' and m.text.startswith('pair ') else None)
        p.goto(url,timeout=90000)
        p.wait_for_function('window.__boot&&window.__link',timeout=90000)
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    room(*pages)
    start(pages)
    ids=lock(*pages)
    collapse(*pages,ids)
    missed(*pages)
    for p in pages:
        p.evaluate('q.safe()')
    pages[0].evaluate('__ctx.R.t=__ctx.R.warn;__step(1)')
    wait(pages[1],"__ctx.R.phase==='fall'")
    uneven(pages,2,5)
    for kind in ['rb','rn']:
        lost(pages,kind)
    missed_boss(pages)
    assert not errors,errors


if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
                pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            run(br,f'http://127.0.0.1:{srv.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        srv.shutdown()
