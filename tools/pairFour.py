"""ローカルWranglerと独立した2画面で敵・投票・両者のボス撃破・離脱を比較。docs/pairFour.md"""
import sys
from playwright.sync_api import sync_playwright
from pairAudit import room, API
from shot import serve, OUT

INIT = r"""async () => {
 const c=__ctx;
 c.paused=true; c.P.hp=c.P.max=99999; c.B.S.atk=0; __tune.spawnPerSec=0;
 c.canWait=()=>false;   // たおれた人がすぐ冒険を終える場面（あきらめたのと同じ）を検査する。蘇生待ちは tools/pairRevive.py
 const {BOSS_IDS}=await import('/game/data/bosses.js');
 const {hurt}=await import('/game/player.js');
 window.q={
   ids:BOSS_IDS, hurt,
   alive:()=>c.foesList.filter(e=>e.id && e.hp>0 && !e.fall),
   safe:()=>c.P.pos.set(c.R.side?-9:9,0,5),
   sign:i=>document.querySelectorAll('#signs .sign')[i],
   pick(i){this.sign(i).click()},
   marks(){return Array.from(document.querySelectorAll('#signs .sign.mate'),el=>{
     const pseudo=getComputedStyle(el,'::before'), rect=el.getBoundingClientRect();
     if(el.dataset.mate!=='相手'||!(/相手|attr\(data-mate\)/.test(pseudo.content))||
        pseudo.display==='none'||pseudo.visibility==='hidden'||rect.left<0||rect.right>innerWidth+1||
        rect.top<0||rect.bottom>innerHeight) throw Error('相手の表示 '+pseudo.content+' '+JSON.stringify(rect));
     return Number(el.dataset.i);
   })},
   hit(id,part){
     const e=this.alive().find(e=>e.id===id);
     if(!e||e.drop>0) throw Error('攻撃対象 '+id);
     __hit(e,part ? e.hp/4 : e.hp+5,0,0,'atk',{depth:0});
   },
   // 通常のシャッフルで指定した界主を先頭へ。裏ボスは既存の出現フラグで3枚目へ
   warn(k){
     if(k!=null){
       c.R.roll=9; c.R.kingReady=k===BOSS_IDS.length;
       const rnd=c.rnd; let i=BOSS_IDS.length-1;
       c.rnd=()=>{const j=i--;if(!i)c.rnd=rnd;return j===k ? 0 : .9999};
     }
     c.R.gauge=1;
   }
 };
}"""


def wait(p, expr):
    p.wait_for_function('() => '+expr, polling=30, timeout=10000)


def step(pages, n=4, rounds=1):
    for _ in range(rounds):
        for p in pages:
            p.evaluate('(n)=>{for(let i=0;i<n&&__ctx.mode==="battle";i++)__step(1)}', n)
            p.wait_for_timeout(22)


def same(pages, expr):
    values = [p.evaluate(expr) for p in pages]
    assert all(v == values[0] for v in values), (expr, values)
    return values[0]


def begin(pages):
    a,b = pages
    a.wait_for_selector('[data-a=pairGo]:not(.off)')
    a.eval_on_selector('[data-a=pairGo]', 'el=>el.click()')
    for p in pages:
        wait(p,'__ctx.pair && __ctx.mode==="battle"')
        p.evaluate(INIT)
    step(pages,4,6)
    assert [p.evaluate('!!__ctx.puppet') for p in pages]==[False,True]
    enemies(pages)


def enemies(pages):
    rows=same(pages,'q.alive().map(e=>[e.id,e.k,e.dim,Math.round(e.max*10)]).sort((a,b)=>a[0]-b[0])')
    assert rows and len(rows)==len({r[0] for r in rows})
    return len(rows)


def fight(pages):
    a,b=pages
    a.evaluate('for(let i=0;i<8;i++)__wave(i%2,14)')
    step(pages,4,5)
    total=enemies(pages)
    assert total>60
    ids=a.evaluate('q.alive().filter(e=>!e.d.loot&&e.drop<=0).map(e=>e.id)')
    for i,p in enumerate(pages):
        p.evaluate('id=>q.hit(id,true)',ids[i])
        step(pages,3,4)
        ratios=[pg.evaluate('id=>{const e=q.alive().find(e=>e.id===id);return e.hp/e.max}',ids[i]) for pg in pages]
        assert max(abs(r-.75) for r in ratios)<.005, ratios
        p.evaluate('id=>q.hit(id,false)',ids[i])
        step(pages,3,4)
        assert same(pages,f'q.alive().every(e=>e.id!=={ids[i]})')
    # 通信の処理だけを止めずに攻撃後の座標を追う。敵IDと種類が一致するかも連続で見る。
    movement=[]
    for _ in range(12):
        step(pages,2)
        coord=[p.evaluate('q.alive().map(e=>[e.id,e.k,e.x,e.z]).sort((a,b)=>a[0]-b[0])') for p in pages]
        assert [r[:2] for r in coord[0]]==[r[:2] for r in coord[1]]
        movement.extend(((x-u)**2+(z-v)**2)**.5 for (_,_,x,z),(_,_,u,v) in zip(*coord))
    movement.sort()
    print('座標差 サンプル数・p95・最大',len(movement),round(movement[int(.95*len(movement))],3),round(max(movement),3))
    print('敵の番号・種類・世界・最大HPと双方の攻撃',total,enemies(pages),flush=True)


def safe(pages):
    for p in pages:
        p.evaluate('q.safe()')


def received_phase(pages,phase):
    # 残った1人だけなら相手を待たない。再送や時計の早送りで直さず、受信だけを待つ。
    assert pages[0].evaluate('__ctx.R.phase')==phase
    for guest in pages[1:]:
        guest.wait_for_function('value=>__ctx.R.phase===value',arg=phase,polling=30,timeout=2500)
    assert same(pages,'__ctx.R.phase')==phase


def warn(pages, k=None):
    if k is not None:
        for p in pages:
            p.evaluate('__ctx.R.roll=9')
    pages[0].evaluate('k=>q.warn(k)',k)
    step(pages,4,3)
    # ホストが送った3択の到着だけを待つ。ゲーム内時計は止めたまま、受信側の状態は変更しない。
    received_phase(pages,'warn')
    safe(pages)
    step(pages,12,2)
    cards=same(pages,'__ctx.R.cands')
    assert len(set(cards))==3
    assert same(pages,'q.marks()')==[]
    return cards


def vote(pages, picks):
    for p,k in zip(pages,picks):
        if k is not None:
            p.evaluate('k=>q.pick(k)',k)
    step(pages,3,3)
    want=[[k if k is not None else -1,other if other is not None else -1,[] if other is None else [other]] for k,other in zip(picks,reversed(picks))]
    look=lambda:[p.evaluate('[__ctx.R.cands.indexOf(__ctx.R.pick),__ctx.R.cands.indexOf(__ctx.R.mate),q.marks()]') for p in pages]
    for _ in range(24):   # 相手の 票が 届くまで 待つ（速い 機械・混んだ 機械で 3回の 小きざみでは 足りない ことが あった・12/24 自動の 点検）
        if look()==want: break
        step(pages,1,1); pages[0].wait_for_timeout(60)
    actual=look()
    assert actual==want,actual


def resolve(pages, choices):
    first=pages[0]
    first.evaluate('__ctx.R.t=__ctx.R.warn')
    step(pages,3,2)
    received_phase(pages,'escape')
    assert same(pages,'__ctx.R.pick') in choices
    first.evaluate('__ctx.R.t=__ctx.R.warn')
    step(pages,3,2)
    received_phase(pages,'fall')
    chosen=same(pages,'__ctx.R.pick')
    assert chosen in choices,(chosen,choices)
    for _ in range(24):
        step(pages,8)
        if all(p.evaluate('["hunt","boss"].includes(__ctx.R.phase)') for p in pages):
            break
    step(pages,4,4)
    state=same(pages,'[__ctx.R.roll,__ctx.R.phase,__sides(0),__sides(1)]')
    assert state[1] in ('boss','hunt'),state
    assert same(pages,'q.marks()')==[]
    return state


def brname():
    return 'webkit' if '--webkit' in sys.argv else 'chromium'


def votes(pages):
    for i,picks in enumerate([(0,0),(1,2),(None,1),(2,None),(None,None)]):
        cards=warn(pages)
        vote(pages,picks)
        if i==0:
            for j,p in enumerate(pages):
                p.screenshot(path=str(OUT/f'pairFour-{brname()}-same-{j}.png'))
        if i==1:
            for j,p in enumerate(pages):
                p.screenshot(path=str(OUT/f'pairFour-{brname()}-split-{j}.png'))
            picks=(2,0)
            vote(pages,picks)
        state=resolve(pages,[cards[k] for k in picks if k is not None] or cards)
        assert state[0]==i+1
        print('投票',picks,state,flush=True)


def start_boss(pages,k):
    cards=warn(pages,k)
    idx=2 if k==6 else 0
    boss='starKing' if k==6 else pages[0].evaluate('k=>q.ids[k]',k)
    assert cards[idx]==boss,(cards,boss)
    vote(pages,(idx,idx))
    state=resolve(pages,[boss])
    assert state[:2]==[10,'boss']
    alive=same(pages,'q.alive().filter(e=>e.big?.boss).map(e=>[e.id,e.k,Math.round(e.max*10)])')
    assert len(alive)==1 and alive[0][1]==boss,alive
    pages[1].evaluate('id=>q.hit(id,true)',alive[0][0])
    # 先読みのHPだけで合格にしない。計算側の反映と写しへの返事を両方確認する。
    history=[]
    for turn in range(12):
        step(pages,3)
        state=[p.evaluate("""id=>{
          const e=q.alive().find(o=>o.id===id && o.big?.boss);
          if(!e) throw Error('界主が消失 '+id);
          return [e.hp/e.max,e.pend||0,!!__ctx.puppet,__link.s.on];
        }""",alive[0][0]) for p in pages]
        history.append(state)
        assert [r[2] for r in state]==[False,True] and all(r[3] for r in state),history
        assert all(r[0]>=.745 for r in state),history
        if turn>=3 and all(abs(r[0]-.75)<.005 and not r[1] for r in state):
            if turn>3: print('界主初撃の確認待ち',history,flush=True)
            break
    else:
        raise AssertionError(('界主初撃 未確定 [HP比,未確認量,写し,接続]',history))
    return alive[0]


def kill(pages,who,boss,home):
    prev=same(pages,'__ctx.R.bossKills')
    bonus=[p.evaluate('__ctx.bonus') for p in pages]
    pages[who].evaluate('id=>q.hit(id,false)',boss[0])
    step(pages,4,6)
    result=same(pages,'[__ctx.R.phase,__ctx.R.bossKills,!!__ctx.R.post,__ctx.R.cands,q.alive().some(e=>e.big?.boss),__SAVE.unlock]')
    assert result[:3]==['warn',prev+1,True] and 'home' in result[3] and result[4:]==[False,10],result
    gained=[round(p.evaluate('__ctx.bonus')-v,3) for p,v in zip(pages,bonus)]
    assert min(gained)>0 and len(set(gained))==1,gained
    safe(pages)
    idx=next(i for i,v in enumerate(result[3]) if (v=='home')==home)
    for p in pages:
        p.evaluate('k=>q.pick(k)',idx)
    step(pages,3,3)
    state=resolve(pages,[result[3][idx]])
    assert state[:2]==[11,'hunt']
    print('界主',boss,'撃破側',who,'加点',gained,'次',state,flush=True)


def check_exit(stay):
    detail=stay.evaluate("""async()=>{
      const {M}=await import('/game/mate.js');
      let sent=0;
      const pos=__link.pos;
      __link.pos=(...a)=>{sent++;pos(...a)};
      try{
        __step(1);
        const visible=!!__mate()?.g.visible, target=M.on, marks=!!__ctx.marks;
        __step(6);
        return {visible,target,marks,sent};
      } finally { __link.pos=pos; }
    }""")
    print('離脱通知後',detail,flush=True)
    if '--strict' in sys.argv:
        assert not any(detail.values()),detail


def leave(pages,side,portal,boss=None):
    out,stay=pages[side],pages[1-side]
    assert stay.evaluate('!!__mate()?.g.visible'), '離脱前に相手が表示されていない'
    if portal:
        assert same(pages,'__ctx.portalAt()')
        out.evaluate('()=>{const [x,z]=__ctx.portalAt();__ctx.P.pos.set(x,0,z);__step(1)}')
    else:
        out.evaluate('()=>{__ctx.bag={};__ctx.P.iT=0;q.hurt(1e8)}')
        assert out.evaluate('__ctx.P.down')
        step(pages,4,10)
    wait(stay,'__link.mate()?.run===0')
    check_exit(stay)
    step([stay],4,4)
    assert out.evaluate('[__ctx.mode,__SAVE.last.ok]')==['base',portal]
    if portal:   # 帰還の門は 1人が 入ると 同じ 冒険の 2人で 帰還（#141）。のこった 側も 帰還成功で 拠点へ
        assert stay.evaluate('[__ctx.mode,__SAVE.last.ok,__ctx.P.down]')==['base',True,False]
        print('離脱側',side,'門','2人で 帰還OK',flush=True)
        for p in pages:
            wait(p,'__link.s.phase==="lobby"')
            p.evaluate("async()=>{const base=await import('/game/base.js');base.showBase('pair')}")
        stay.wait_for_timeout(700)
        return
    assert stay.evaluate('[__ctx.mode,!!__ctx.puppet,__link.s.phase,__ctx.P.down]')==['battle',False,'run',False]
    if boss:
        remaining=stay.evaluate('q.alive().filter(e=>e.big?.boss).map(e=>[e.id,e.k,Math.round(e.max*10)])')
        assert remaining==[boss],remaining
        kill([stay],0,boss,False)
    else:
        prev=stay.evaluate('__ctx.R.roll')
        cards=warn([stay])
        stay.evaluate('q.pick(1)')
        state=resolve([stay],[cards[1]])
        assert state[0]==prev+1
    assert stay.evaluate('__ctx.crowd===1')
    print('離脱側',side,'門' if portal else 'HPダウン','残留側の続行OK',flush=True)
    stay.evaluate('__ctx.onReturn()')
    for p in pages:
        wait(p,'__link.s.phase==="lobby"')
        p.evaluate("async()=>{const base=await import('/game/base.js');base.showBase('pair')}")
    stay.wait_for_timeout(700)


def run(br,url):
    pages=[br.new_page(viewport={'width':w,'height':h},has_touch=True) for w,h in [(390,844),(320,568)]]
    errors=[]
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(60000)
        p.goto(url)
        p.wait_for_function('window.__boot && window.__link')
        if '--light' in sys.argv:
            p.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
    room(*pages)
    try:
        if '--depart' in sys.argv:
            for side in (0,1):
                begin(pages)
                leave(pages,side,False)
            assert not errors,errors
            return
        for side in (0,1):
            begin(pages)
            if side==0:
                fight(pages)
                votes(pages)
            for k in range(7):
                boss=start_boss(pages,k)
                kill(pages,side,boss,k==6)
            leave(pages,side,True)
        for side in (0,1):
            begin(pages)
            leave(pages,side,False,start_boss(pages,side))
        assert not errors,errors
        print('OK 4項目',flush=True)
    finally:
        for p in pages:
            print(p.evaluate('[__ctx.mode,__ctx.R?.phase,__ctx.R?.roll,__ctx.P.down,__link.s.on,__ctx.R?.cands]'))
            p.evaluate('__link.leave()')
        if errors:
            print(errors)


if __name__=='__main__':
    server=serve()
    OUT.mkdir(parents=True,exist_ok=True)
    try:
        with sync_playwright() as pw:
            br=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
                pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            run(br,f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        server.shutdown()
