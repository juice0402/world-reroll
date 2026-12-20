"""ペア通信の境界検査。ローカルの2画面にだけ遅延・欠落・送信待ちを入れる。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from pairAudit import API, room
from pairFour import begin, step, same, warn, resolve, wait, enemies
from pairResume import one_hp
from pairSyncAudit import cut, restore

INIT = """async()=>{
 const c=__ctx, link=__link, w=await import('/game/net/world.js');
 const wire=link.world, receive=link.onWorld, binary=link.bin;
 const p=window.probe={
   world:w, size:0, packets:0, count:0, lost:0, bytes:0,
   net(n=1,dt=.05){for(let i=0;i<n;i++)w.tickWorld(dt)},
   down(){
     c.P.iT=c.P.bar=0;c.P.hp=1;
     q.hurt(9999,'境界','最後の一撃');
     if(!c.P.down||c.P.hp!==0)throw Error('ダウンしなかった');
   },
   revert(){link.world=wire;link.onWorld=receive;link.bin=binary}
 };
 link.world=m=>{
   if(m.ev?.some(e=>e[0]==='st')){p.size=Math.max(p.size,JSON.stringify(m).length+16);p.packets++}
   if(m.ev?.some(e=>e[0]==='v')){
     p.count++;
     if(p.drop){p.drop=false;p.lost++;return}
     if(p.hold){p.held=m;return}
   }
   wire(m);
 };
 p.release=()=>{p.hold=false;wire(p.held)};
 link.bin=b=>{if(new Uint8Array(b)[0]===1)p.bytes+=b.byteLength;binary(b)};
}"""


def start(pages):
    begin(pages)
    for p in pages:
        p.evaluate(INIT)


def next_run(pages):
    for p in pages:
        p.evaluate('''()=>{
          probe.revert();
          if(__ctx.mode==='battle')__ctx.onReturn()
        }''')
    for p in pages:
        wait(p,'__link.s.phase==="lobby"')
        p.evaluate("async()=>{const base=await import('/game/base.js');base.showBase('pair')}")
    pages[0].wait_for_timeout(720)


def traffic(a,b,stress=False):
    # 状態付与の集中。通常上限に近い数を出し、凍結・毒・燃焼が同じ送信間隔内に重なる。
    a.evaluate('''()=>{for(let i=0;i<8;i++)__wave(i%2,16)}''')
    if stress:
        a.evaluate('''()=>{
          const n=__ctx.foesList.length;
          for(let i=n;i<400;i++)__foe('slime','grass',(i%10)-5,Math.floor(i/20)-10)
          for(const e of __ctx.foesList)e.drop=0;
        }''')
        for _ in range(5):
            for p in (a,b):
                p.evaluate('probe.net(3)')
                p.wait_for_timeout(55)
    else:
        step([a,b],4,5)
    count=enemies([a,b])
    assert count>=120 and (not stress or count==400),count
    b.evaluate('''()=>{
      const c=__ctx;c.B.S.atk=70;
      for(let i=0;i<3;i++) for(const e of q.alive()){
        e.psn=e.brn=e.frz=5;e.psnD=e.brnD=70;
        for(const k of ['frz','psn','brn'])c.onStatus(e,k)
      }
      probe.net(2)
    }''')
    for _ in range(30):
        a.wait_for_timeout(40)
        if a.evaluate('q.alive().every(e=>e.psn>0 && e.brn>0 && e.frz>0)'):
            break
    size,packets=b.evaluate('[probe.size,probe.packets]')
    got=a.evaluate('q.alive().filter(e=>e.psn>0 && e.brn>0 && e.frz>0).length')
    check('状態付与の集中',0<size<=12000 and count==got,[count,got,size,packets])
    # 実際の通信はつないで、送信済みデータが消えない状況だけを模擬する。
    stats=a.evaluate('''()=>{
      const proto=WebSocket.prototype, desc=Object.getOwnPropertyDescriptor(proto,'bufferedAmount');
      const w=probe;
      try {
        Object.defineProperty(proto,'bufferedAmount',{configurable:true,get(){return 64000}});
        w.bytes=0;w.net(30); const stuck=w.bytes;
        Object.defineProperty(proto,'bufferedAmount',desc);
        w.bytes=0;w.net(2);return [stuck,w.bytes];
      }finally{Object.defineProperty(proto,'bufferedAmount',desc)}
    }''')
    check('送信待ち中の敵の定期便と再開後の全体',stats==[0,12+12*count],stats)


def overload(a,b):
    # Chromium では状態異常をかける側だけ CPU の処理速度を下げる。
    session=None
    if '--webkit' not in sys.argv:
        session=b.context.new_cdp_session(b)
        session.send('Emulation.setCPUThrottlingRate',{'rate':4})
    try:
        traffic(a,b,True)
        # 同じこまで両者が同じ敵集団を攻撃。撃破加算・残り敵・同期が分岐しないこと。
        ids=a.evaluate('q.alive().filter(e=>e.drop<=0&&!e.d.loot).slice(-90).map(e=>e.id)')
        assert len(ids)==90
        before=same([a,b],'__ctx.kills')
        for p in [a,b]:
            p.evaluate('ids=>{for(const id of ids)q.hit(id,false)}',ids)
        for _ in range(8):
            for p in (b,a):
                p.evaluate('probe.net(2)')
                p.wait_for_timeout(60)
        result=same([a,b],'__ctx.kills')-before
        check('大群で同じ90体への同時攻撃',result==90 and enemies([a,b])==310,result)
    finally:
        if session:
            session.send('Emulation.setCPUThrottlingRate',{'rate':1})
            session.detach()


def votes(a,b):
    pages=[a,b]
    cards=warn(pages)
    b.evaluate('for(let i=0;i<30;i++)q.pick(0)')
    step(pages,2,3)
    count=b.evaluate('probe.count')
    check('同じ札の30連打',count==1 and a.evaluate('q.marks()')==[0],count)
    b.evaluate('probe.drop=true;q.pick(2)')
    step(pages,4,7)
    seen=a.evaluate('q.marks()')
    check('変更票1通欠落後の相手札',seen==[2] and b.evaluate('probe.lost')==1,seen)
    num=b.evaluate('probe.count')
    step(pages,4,5)
    check('受領後は再送なし',num==b.evaluate('probe.count'),num)
    resolve(pages,cards)
    cards=warn(pages)
    # 進行役の残り1ms。到着後に締切を越える。
    a.evaluate('__ctx.R.t=__ctx.R.warn-.001')
    b.evaluate('q.pick(1)')
    wait(a,'__ctx.R.mate===__ctx.R.cands[1]')
    step(pages,2,3)
    check('1ms手前で受け付けた札',same(pages,'__ctx.R.pick')==cards[1],cards[1])
    finish(pages)
    cards=warn(pages)
    a.evaluate('q.pick(0)')
    b.evaluate('probe.hold=true;q.pick(2)')
    a.evaluate('__ctx.R.t=__ctx.R.warn-.001;__step(2)')
    b.evaluate('probe.release()')
    step(pages,2,3)
    check('締切後に届いた札は不採用',same(pages,'__ctx.R.pick')==cards[0],cards[0])
    finish(pages)
    warn(pages)
    b.evaluate('probe.release()')
    step(pages,3,3)
    check('前のロールの票を再送しても表示なし',same(pages,'q.marks()')==[],a.evaluate('q.marks()'))


def finish(pages):
    for _ in range(40):
        step(pages,6)
        if all(p.evaluate('__ctx.R.phase==="hunt"') for p in pages):
            break
    step(pages,3,3)
    result=same(pages,'[__ctx.R.roll,__ctx.R.phase,__sides(0),__sides(1)]')
    assert result[1]=='hunt',result


def last_hit(a,b,depart):
    pages=[a,b]
    boss=one_hp(pages,0)
    out,stay=pages[depart],pages[1-depart]
    before=out.evaluate('[__ctx.kills,__ctx.bonus,__SAVE.exp||0]')
    old=stay.evaluate('[__ctx.kills,__ctx.bonus]')
    # 演出が終わる直前の相打ち。相方は復帰直後、まだ最初の再取得要求を送っていない。
    if depart==0:
        stay.evaluate('probe.world.resumeWorld()')
    out.evaluate('''id=>{
      probe.down();__ctx.P.downT=1.799;q.hit(id,false);__step(1)
    }''',boss)
    step(pages,2,4)
    wait(stay,'__link.mate()?.run===0')
    step([stay],4,5)
    state=stay.evaluate('''([n,v])=>[__ctx.kills-n,+(__ctx.bonus-v).toFixed(2),
        __ctx.R.bossKills,__ctx.R.phase,__SAVE.unlock,!!__ctx.puppet,__ctx.P.down,
        q.alive().filter(e=>e.big?.boss).length]''',old)
    check('HP1の界主と相打ち・離脱側'+str(depart),
          state[0]==1 and state[1]>0 and state[2:]==[1,'warn',10,False,False,0],state)
    assert out.evaluate('[__ctx.mode,__SAVE.last.ok]')==['base',False]
    earned=out.evaluate('__SAVE.exp')-before[2]
    expected=round(before[0]+before[1]+1+state[1])
    check('相打ち後の撃破と加点もセーブした側'+str(depart),earned==expected and state[1]>0,[earned,expected])



def deadline(a,b):
    # 終盤に変更票を落とす。締切が来るまでに再送できるか。
    pages=[a,b]
    cards=warn(pages)
    for p in pages:
        p.evaluate('__ctx.R.t=__ctx.R.warn-.25')
    b.evaluate('probe.drop=true;q.pick(2);__step(2)')
    a.wait_for_timeout(180)
    got=a.evaluate('__ctx.R.mate')
    check('残り0.25秒で欠落した票を再送',got==cards[2],got)
    resolve(pages,[cards[2]])
    cards=warn(pages)
    # 本来の終了処理で相手がダウン。進行役の時計が止まる間に写しが投票。
    a.evaluate('__ctx.R.t=__ctx.R.warn-.001;probe.down()')
    b.evaluate('q.pick(1)')
    step(pages,4,10)
    wait(b,'__link.mate()?.run===0')
    step([b],3,3)
    state=b.evaluate('[__ctx.R.pick,__ctx.R.phase,!!__ctx.puppet,__ctx.P.down]')
    check('締切直前の進行役ダウンで残った側が決定',state==[cards[1],'escape',False,False],state)
    finish([b])
    assert b.evaluate('__ctx.R.roll===2 && __ctx.crowd===1')


def no_response(a,b):
    # 通信の返事がなくても処理を止めない。未確認の一撃で経験値や解放を増やさない。
    boss=one_hp([a,b],2)
    before=b.evaluate('[__SAVE.exp,__SAVE.unlock||0]')
    b.evaluate('''id=>{
       const bin=__link.bin;
       try {
         __link.bin=()=>{};
         probe.down();__ctx.P.downT=1.799;q.hit(id,false);
         for(let i=0;i<20&&__ctx.mode==='battle';i++)__step(1);
       }finally{__link.bin=bin}
    }''',boss)
    wait(a,'__link.mate()?.run===0')
    actual=b.evaluate('[__SAVE.exp,__SAVE.unlock||0]')
    check('とどめの通信が消えた場合も期限内に終了、未確定の加点なし',
          before==actual and b.evaluate('__ctx.mode==="base"') and a.evaluate('!!q.alive().find(e=>e.big?.boss)'),actual)
    a.evaluate('id=>q.hit(id,false)',boss)
    step([a],2,3)
    assert a.evaluate('__ctx.R.bossKills===1 && __ctx.R.post')


def both_down(a,b):
    # 2人残りHP1→同時ダウン。片方だけ回線も切り替え、両端の終了と次回の出撃を確認。
    for p in (a,b):
        p.evaluate('probe.down()')
    cut(b,a)
    step([a,b],5,4)
    restore(b,a)
    step([a,b],4,6)
    for p in (a,b):
        wait(p,'__link.s.phase==="lobby"')
    result=same([a,b],'[__ctx.mode,__SAVE.last.ok,__link.cur(),__link.s.seats.map(s=>s?.run)]')
    check('両者同時ダウンと途中の回線復帰',result==['base',False,0,[0,0]],result)


def mixed(a,b):
    # 片側だけ描画が進まない間に、大群、床崩壊、最後の票が重なる。
    pages=[a,b]
    a.evaluate('for(let i=0;i<8;i++)__wave(i%2,16)')
    step(pages,4,5)
    n=enemies(pages)
    cards=warn(pages)
    b.evaluate('q.pick(0)')
    step(pages,2,2)
    a.evaluate('__ctx.R.t=__ctx.R.warn-.06')
    # 同じ投票中の前の選択が遅れて再び届いても、最後の変更を取り消さない。
    b.evaluate('probe.hold=true;q.pick(1);probe.hold=false;q.pick(2);probe.release()')
    a.wait_for_timeout(150)
    check('同じロールの古い票は無効',a.evaluate('__ctx.R.mate')==cards[2],a.evaluate('__ctx.R.mate'))
    b.evaluate('probe.world.resumeWorld()')
    a.evaluate('__step(10)')
    # 一方の描画が止まったままでも、通信だけを進めて世界を取り直す。
    for _ in range(5):
        b.evaluate('probe.net(3)')
        a.wait_for_timeout(60)
    finish(pages)
    state=same(pages,'[__ctx.R.roll,__sides(0),__sides(1)]')
    check('大群＋締切＋画面停止から復帰',n>=120 and state[0]==1 and
          any(v.startswith(cards[2]+':') for v in state[1:]),[n,state,enemies(pages)])



def remainder(a,b):
    # 切断中の控えは保持し、明示的に冒険を終えた相手への再送だけを止める。
    for p in (a,b):
        p.evaluate("""async()=>{
          const L=await import('/game/net/loot.js'), D=await import('/game/drops.js');
          const {SPECIAL_MATS}=await import('/game/data/dims.js');
          const it=SPECIAL_MATS.starShard;
          probe.receipts=()=>[L.mine().length,L.syncOut().filter(r=>r.length===3).length];
          probe.collect=n=>{
            const c=__ctx, old=c.bag[it.id]||0;
            c.P.pos.set(-6,0,8);
            for(let i=0;i<n;i++){D.spawnItem(-6,8,it);__drops.at(-1).t=1}
            for(let i=0;i<4;i++)D.updDrops(.05);
            return (c.bag[it.id]||0)-old;
          };
        }""")
    cut(b,a)
    assert a.evaluate('probe.collect(6)')==6
    assert a.evaluate('probe.receipts()')==[6,6]
    restore(b,a)
    step([a,b],3,4)
    assert a.evaluate('probe.receipts()')==[6,0]
    b.evaluate('__ctx.onReturn()')
    wait(a,'__link.mate()?.run===0')
    step([a],3,2)
    got=a.evaluate('Array.from({length:8},()=>probe.collect(64)).reduce((a,b)=>a+b)')
    counts=a.evaluate('probe.receipts()')
    check('片方が帰還後の512個は袋だけに加算',got==512 and counts==[0,0],[got,counts])



def boundary(a,b):
    cards=warn([a,b])
    # 境目の左右0.001マス。さらに飛行中の2個は片側の描画だけ1こま進んだ状態にする。
    ids,side=a.evaluate("""async()=>{
      const D=await import('/game/drops.js'), {sideOf}=await import('/game/field.js');
      const {SPECIAL_MATS}=await import('/game/data/dims.js');
      const z=-8.5, old=__ctx.onDrop, ids=[];
      let x=-8;
      while(x<8 && !sideOf(x,z))x++;
      if(sideOf(x-.001,z)!==0||sideOf(x+.001,z)!==1)throw Error('境界');
      try{
        for(const offset of [-.001,.001,-.04,.04]){
          __ctx.onDrop=d=>{
            d.vx=d.vz=0;old(d);ids.push(d.id)
          };
          D.spawnItem(x+offset,z,SPECIAL_MATS.starShard);
        }
      }finally{__ctx.onDrop=old}
      return [ids,__ctx.R.side]
    }""")
    step([a,b],2,3)
    b.evaluate("""ids=>{
      for(const [i,dx] of [[2,.08],[3,-.08]]){
        const d=__drops.find(d=>d.id===ids[i]);d.x+=dx
      }
    }""",ids)
    a.evaluate('q.pick(0);__ctx.R.t=__ctx.R.warn')
    step([a,b],2,3)
    assert same([a,b],'__ctx.R.phase')=='escape'
    a.evaluate('__ctx.R.t=__ctx.R.warn')
    step([a,b],2,3)
    expected=[ids[1-side],ids[3-side]]
    actual=[p.evaluate('ids=>ids.filter(id=>__drops.some(d=>d.id===id&&!d.fall&&!d.mag))',ids) for p in (a,b)]
    check('床の境界と1こまのずれで残る素材の番号',actual==[expected,expected],actual)
    assert same([a,b],'__ctx.R.pick')==cards[0]
    finish([a,b])


failures=[]
def check(name,ok,details):
    print('OK' if ok else 'NG',name,details,flush=True)
    if not ok:
        failures.append(name)


def run(br,url):
    errors=[]
    pages=[br.new_page(viewport={'width':390,'height':844},has_touch=True) for _ in range(2)]
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(60000)
        p.goto(url)
        p.wait_for_function('window.__boot && window.__link')
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    room(*pages)
    try:
        cases=[traffic,votes,lambda a,b:last_hit(a,b,0),lambda a,b:last_hit(a,b,1)]
        extra=[no_response,both_down,deadline,mixed,remainder,boundary]
        for case in ([overload,boundary] if '--stress' in sys.argv else cases+extra):
            start(pages)
            case(*pages)
            next_run(pages)
        assert not errors,errors
        assert not failures,failures
    finally:
        for p in pages:
            p.evaluate('window.__link?.leave()')


if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            br=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
                pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            try:
                run(br,f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
            finally:
                br.close()
    finally:
        server.shutdown()
