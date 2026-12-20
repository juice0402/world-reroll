"""片側だけの回線切替とホーム復帰をローカル2画面で検査。docs/pairResume.md"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from pairAudit import API, room
from pairFour import begin, step, same, warn, resolve, start_boss, safe
from pairSyncAudit import cut, restore, cycle, check, failed


def hide(p):
    # 画面だけ止め、WebSocket の受信は続く場合。pagehide と visibility の両方を通す。
    p.evaluate("""()=>{
      __ctx.paused=false;
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      dispatchEvent(new Event('pagehide'));
    }""")
    assert p.evaluate('__ctx.paused && !document.querySelector("#pause").hidden')


def show(p):
    p.evaluate("""()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:false});
      dispatchEvent(new Event('pageshow'));
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    assert p.evaluate('__ctx.paused')
    p.evaluate("""()=>{
      document.querySelector('#pGo').click();
      if(__ctx.paused)throw Error('再開不可');
      __ctx.paused=true;  // ここからは両端を同じ刻みで進める
    }""")


def freeze(p):
    # Chromium では片側の JavaScript をデバッガで止め、受信処理も止める。
    hide(p)
    if '--freeze' not in sys.argv:
        return None
    session=p.context.new_cdp_session(p)
    session.send('Debugger.enable')
    events=[]
    session.on('Debugger.paused',lambda _:events.append('paused'))
    session.on('Debugger.resumed',lambda _:events.append('resumed'))
    session.send('Debugger.pause')
    return session,events


def thaw(p,frozen):
    if frozen:
        session,events=frozen
        session.send('Debugger.resume')
        p.evaluate('1')
        session.detach()
        assert events==['paused','resumed'], events
        print('OK Chromium 片側の JS 停止と復帰',flush=True)
    show(p)


def votes(a,b):
    pages=[a,b]
    cards=warn(pages)
    for p in pages:
        p.evaluate('__ctx.R.t=__ctx.R.warn-2')
    cut(a,b)
    b.evaluate('q.pick(1)')
    cycle([b],2,net=True)
    restore(a,b)
    step(pages,2,2)
    x=a.evaluate('[__ctx.R.mate,q.marks()]')
    check('進行役の回線切替中に相手が投票',x==[cards[1],[1]],x)
    cut(b,a)
    b.evaluate('q.pick(2)')
    restore(b,a)
    step(pages,2,2)
    x=a.evaluate('[__ctx.R.mate,q.marks()]')
    check('写しの回線切替中に投票変更',x==[cards[2],[2]],x)
    resolve(pages,[cards[2]])
    cards=warn(pages)
    hide(b)
    a.evaluate('q.pick(0)')
    step([a],8,5)
    show(b)
    step(pages,3,4)
    t=[p.evaluate('__ctx.R.warn-__ctx.R.t') for p in pages]
    check('写しがホーム復帰後の残り時間と相手札',abs(t[0]-t[1])<.3 and b.evaluate('q.marks()')==[0],t)
    hide(a)
    step([b],7,4)
    show(a)
    step(pages,3,4)
    t=[p.evaluate('__ctx.R.warn-__ctx.R.t') for p in pages]
    check('進行役がホーム復帰後の残り時間',abs(t[0]-t[1])<.3,t)
    resolve(pages,[cards[0]])
    # 残り0.1秒で、両端の次の描画より先に接続が戻る。
    cards=warn(pages)
    for p in pages:
        p.evaluate('__ctx.R.t=__ctx.R.warn-.1')
    cut(a,b)
    b.evaluate('q.pick(1)')
    restore(a,b)
    check('締切直前の投票復元',a.evaluate('__ctx.R.mate')==cards[1],a.evaluate('__ctx.R.mate'))
    resolve(pages,[cards[1]])
    # 片側だけ裏に回して回線切替。復帰前に締切と地形の入れ替えが完了する。
    cards=warn(pages)
    a.evaluate('q.pick(0)')
    step(pages,2,3)
    cut(b,a)
    b.evaluate('q.pick(2)')
    hide(b)
    expected=resolve([a],[cards[0]])
    restore(b,a)
    show(b)
    step(pages,5,6)
    state=same(pages,'[__ctx.R.roll,__ctx.R.phase,__sides(0),__sides(1)]')
    check('締切後の古い票で巻き戻らない',state==expected and same(pages,'q.marks()')==[],state)


def one_hp(pages,k):
    boss=start_boss(pages,k)
    pages[0].evaluate("""id=>{
      const e=q.alive().find(e=>e.id===id);
      __hit(e,e.hp-1,0,0,'atk',{depth:0});
    }""",boss[0])
    cycle(pages,4,net=True)
    for p in pages:
        assert abs(p.evaluate('id=>q.alive().find(e=>e.id===id).hp',boss[0])-1)<.15
    return boss[0]


def result(pages,initial,label):
    step(pages,3,6)
    states=[p.evaluate("""([n,bonus,boss])=>[__ctx.kills-n,+(__ctx.bonus-bonus).toFixed(3),
        __ctx.R.bossKills-boss,__SAVE.unlock,__ctx.R.phase,__ctx.R.post,__ctx.R.cands,
        q.alive().filter(e=>e.big?.boss).length,!!__ctx.puppet]""",s) for p,s in zip(pages,initial)]
    x,y=states
    check(label,x[:-1]==y[:-1] and x[0]==1 and x[2:6]==[1,10,'warn',True] and
          'home' in x[6] and x[7:]==[0,False] and y[8],states)
    if x[4]==y[4]=='warn':
        safe(pages)
        for p in pages:
            p.evaluate('q.pick(__ctx.R.cands.findIndex(k=>k!=="home"))')
        step(pages,3,3)
        resolve(pages,x[6])


def bosses(a,b):
    for i,mode in enumerate(['guest-cut','guest-home','host-home','host-cut']):
        pages=[a,b]
        id=one_hp(pages,i)
        initial=[p.evaluate('[__ctx.kills,__ctx.bonus,__ctx.R.bossKills]') for p in pages]
        if mode.startswith('guest'):
            if mode=='guest-cut':
                cut(b,a)
            else:
                session=freeze(b)
            a.evaluate('id=>q.hit(id,false)',id)
            step([a],3,4)
            if mode=='guest-cut':
                restore(b,a)
            else:
                thaw(b,session)
        else:
            if mode=='host-home':
                session=freeze(a)
            else:
                cut(a,b)
                # 回線を失った瞬間に進行役の手元でとどめ。相手にはまだ届いていない。
                a.evaluate('id=>q.hit(id,false)',id)
                step([a],3,2)
            b.evaluate('probe.net(110)')
            assert b.evaluate('!__ctx.puppet')
            b.evaluate('id=>q.hit(id,false)',id)
            step([b],3,4)
            if mode=='host-home':
                thaw(a,session)
            else:
                restore(a,b)
            a,b=b,a
            pages.reverse()
            initial.reverse()
        result(pages,initial,mode)


def run(br,url):
    pages=[br.new_page(viewport={'width':390,'height':844},has_touch=True) for _ in range(2)]
    errors=[]
    try:
        for p in pages:
            p.set_default_timeout(60000)
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.goto(url)
            p.wait_for_function('window.__boot && window.__link')
            if '--light' in sys.argv:
                p.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
        room(*pages)
        begin(pages)
        for p in pages:
            p.evaluate("""async()=>{
              const w=await import('/game/net/world.js');
              window.probe={net(n){for(let i=0;i<n;i++)w.tickWorld(.05)}};
            }""")
        votes(*pages)
        bosses(*pages)
        for p in pages:
            p.evaluate('__ctx.onReturn()')
        for p in pages:
            p.wait_for_function('__ctx.mode==="base" && __SAVE.last?.ok',timeout=5000)
        saved=same(pages,"""async()=>{
          const {loadSave}=await import('/game/build.js');
          const s=loadSave();
          return [s.unlock,s.exp,s.last.roll];
        }""")
        check('帰還セーブ再読込の解放・経験値・到達ロール',saved[0]==10 and saved[2]==11,saved)
    finally:
        for p in pages:
            print(p.evaluate('[__ctx?.R?.phase,__ctx?.R?.roll,__ctx?.P?.down,__link.s.on]'))
            p.evaluate('__link.leave()')
        check('画面例外なし',not errors,errors)


if __name__=='__main__':
    if '--freeze' in sys.argv and '--webkit' in sys.argv:
        sys.exit('--freeze は Chromium 専用')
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
