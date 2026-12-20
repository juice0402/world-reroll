"""p5 の再同期・戦果・引きつぎを実際の2画面で比較する。docs/pairSyncAudit.md 参照。"""
import sys
from playwright.sync_api import sync_playwright
from pairAudit import API, room
from shot import serve

errors = []
failed = []
init = """async () => {
  const world = await import('/game/net/world.js'), roll = await import('/game/roll.js');
  const c = window.__ctx;
  // 描画時計だけ止め、両画面を同じ刻みで進める。受信処理と通信は実時間。
  c.paused = true;
  c.P.hp = c.P.max = 99999;
  __tune.spawnPerSec = 0;
  window.probe = {
    world, roll,
    foes: () => c.foesList.filter(e=>e.id && e.hp>0 && !e.fall),
    target: id => c.foesList.find(e=>e.id===id && e.hp>0 && !e.fall),
    kill(id) {
      const e = this.target(id);
      if (!e || e.drop>0) throw Error('対象がいない '+id);
      __hit(e,e.hp+5,0,0,'atk',{depth:0});
    },
    safe() { c.P.pos.set(c.R.side?-9:9,0,5); },
    net(n=1) { for(let i=0;i<n;i++)world.tickWorld(.05); }
  };
}"""


def check(label, ok, info):
    print('OK' if ok else '要確認', label, info, flush=True)
    if not ok:
        failed.append(label)


def wait(p, expr):
    p.wait_for_function('() => '+expr, polling=40, timeout=12000)


def cycle(pages, rounds=1, frames=3, net=False):
    for _ in range(rounds):
        for p in pages:
            p.evaluate(f'probe.net({frames})' if net else f'__step({frames})')
            p.wait_for_timeout(45)


def ids(p):
    return p.evaluate('probe.foes().map(e=>e.id).sort((x,y)=>x-y)')


def world(p):
    return p.evaluate('[__ctx.R.roll,__ctx.R.phase,__sides(0),__sides(1)]')


def cut(p, other):
    # WebKit では offline 設定中もローカルの WebSocket がつながる。
    # 実接続を閉じ、次の接続だけを「接続中」で止める。復帰時は本来のソケットに戻す。
    p.evaluate('window.savedWS=WebSocket; window.WebSocket=class {readyState=0;close(){}}; __link.kick()')
    wait(other, '!__link.mate()?.on')
    assert not p.evaluate('__link.s.on')
    cycle([p], net=True)


def restore(p, other):
    p.evaluate("() => {window.WebSocket=window.savedWS}")
    p.evaluate("window.dispatchEvent(new Event('online'))")
    wait(p, '__link.s.on && __link.mate()?.on')
    wait(other, '__link.mate()?.on')
    cycle([other, p], 6, net=True)


def begin(a, b):
    a.wait_for_selector('[data-a=pairGo]:not(.off)')
    a.eval_on_selector('[data-a=pairGo]', 'e=>e.click()')
    for p in (a, b):
        wait(p, 'window.__ctx.pair && __ctx.mode==="battle"')
        p.evaluate(init)
    cycle([a, b], 6, 4)
    wait(b, 'probe.world.worldStat().startsWith("写し")')
    assert ids(a) and ids(a) == ids(b)


def next_run(a, b, previous):
    for p in (a, b):
        p.evaluate('__ctx.onReturn()')
    for p in (a, b):
        wait(p, '__ctx.mode!=="battle"')   # 帰還は 最後の 戦果を 送り合ってから 確定する
    if previous is boss:
        loaded = [p.evaluate("""async()=>{
          const {loadSave}=await import('/game/build.js');
          const s=loadSave();
          return [s.unlock||0,s.exp-probe.exp,s.last.roll]
        }""") for p in (a,b)]
        check('帰還保存を読み直した開始地点と今回の経験値',loaded[0]==loaded[1] and loaded[0][0]==10,loaded)
    for p in (a, b):
        wait(p, '__link.s.phase==="lobby"')
        p.evaluate("async()=>{const base=await import('/game/base.js');base.showBase('pair')}")
    a.wait_for_timeout(680)
    begin(a,b)


def latency(a,b):
    # 受信を片道150msずつ遅らせ、順序を保ったまま連続ヒットさせる。
    target = a.evaluate('probe.foes().find(e=>e.drop<=0 && !e.d.loot).id')
    for p in (a,b):
        p.evaluate("""() => {
          for(const k of ['onWorld','onBin']) {
            const handle = probe[k] = __link[k];
            __link[k] = m=>setTimeout(()=>handle(m),150);
          }
        }""")
    try:
        hp = []
        maximum = a.evaluate('id=>probe.target(id).hp',target)
        for _ in range(5):
            hp.append(b.evaluate("""([id,d])=>{
              const e=probe.target(id); __hit(e,d,0,0,'atk',{depth:0});return e.hp
            }""",[target,maximum/10]))
            cycle([b,a],net=True)
        cycle([b,a],9,net=True)
        left = [p.evaluate('id=>probe.target(id).hp',target) for p in (a,b)]
        check('往復300ms相当で5連撃後のHP', all(abs(v-maximum/2)<.15 for v in left)
              and all(x>y for x,y in zip(hp,hp[1:])),[maximum,hp,left])
    finally:
        for p in (a,b):
            p.wait_for_timeout(200)
            p.evaluate("() => {for(const k of ['onWorld','onBin']) __link[k]=probe[k]}")


def missed_kill(a,b):
    target = a.evaluate('probe.foes().find(e=>e.drop<=0 && !e.d.loot).id')
    for p in (a,b):
        p.evaluate("""id=>{
          const onKill = __ctx.onKill;
          probe.count=0;
          probe.reset=()=>{__ctx.onKill=onKill};
          __ctx.onKill=(e,...args)=>{if(e.id===id) probe.count++; return onKill(e,...args)};
        }""",target)
    cut(b,a)
    b.evaluate('id=>probe.kill(id)',target)
    cycle([a,b],3,net=True)
    restore(b,a)
    # まだホストでは生存。見失った敵の再取得を促し、同じ番号の再撃破を観測。
    if target in ids(a):
        a.evaluate('id=>probe.target(id).pk.aggro=true',target)
        cycle([a,b],17,6)
        back = target in ids(b)
        if back and target in ids(a):
            a.evaluate('id=>probe.kill(id)',target)
            cycle([a,b],5,net=True)
    else:
        back = False
    counts = [p.evaluate('()=>{probe.reset();return probe.count}') for p in (a,b)]
    check('復帰後も同じ敵の戦果は各1回',counts==[1,1],[target,back,counts])


def simultaneous(a,b):
    target = a.evaluate('probe.foes().find(e=>e.drop<=0 && !e.d.loot).id')
    before = [p.evaluate('[__ctx.kills,__ctx.REP.kills]') for p in (a,b)]
    # 通信を送るこまに入る前に、2人が同じ敵を倒しきる。
    for p in (a,b):
        p.evaluate('id=>{__ctx.P.spT=10;__ctx.P.spCut=1;probe.kill(id)}',target)
    cycle([a,b],6,net=True)
    result = [p.evaluate('x=>[__ctx.kills-x[0],__ctx.REP.kills-x[1],__ctx.P.spT]',x)
              for p,x in zip((a,b),before)]
    check('同時攻撃で共有撃破は各1回',all(r[0]==1 for r in result),result)
    check('同時攻撃で本人の撃破効果は片方のみ',sum(r[1] for r in result)==1,result)


def missing(a,b):
    # 同じ1体を見失ったとき、待機中と戦闘中でそれぞれ復元できるか。
    target = a.evaluate('probe.foes().find(e=>e.pk && !e.pk.aggro && e.drop<=0 && !e.d.loot)?.id')
    assert target
    b.evaluate('id=>{const e=probe.target(id);e.hp=0;e.dead=-1;__step(1)}',target)
    assert target not in ids(b)
    for active in (False,True):
        if active:
            a.evaluate('id=>probe.target(id).pk.aggro=true',target)
            if target in ids(b):
                b.evaluate('id=>{const e=probe.target(id);e.hp=0;e.dead=-1;__step(1)}',target)
        cycle([a,b],14,6,net=True)
        check(('戦闘中' if active else '待機中')+'の敵の復元',target in ids(b),[len(ids(a)),len(ids(b))])


def crowd(a,b):
    a.evaluate('for(let i=0;i<8;i++) __wave(i%2,14)')
    cycle([a,b],4,net=True)
    before = ids(a)
    assert len(before)>50
    cut(b,a)
    a.evaluate('__wave(0,5)')
    cycle([a],3,net=True)
    restore(b,a)
    x, y = ids(a), ids(b)
    check('複数便の敵一覧', x == y and len(y)==len(set(y)), [len(before),len(x),len(y)])


def warn(a,b,roll):
    for p in (a,b):
        p.evaluate('(r)=>{__ctx.R.roll=r}',roll)
    a.evaluate('__ctx.R.gauge=1')
    cycle([a,b],2)
    wait(b,'__ctx.R.phase==="warn"')
    for p in (a,b):
        p.evaluate('probe.safe()')
    cards = [p.evaluate('__ctx.R.cands') for p in (a,b)]
    assert len(cards[0])==3 and cards[0]==cards[1]
    return cards[0]


def resolve(a,b):
    a.evaluate('__ctx.R.t=__ctx.R.warn')
    cycle([a,b],2)
    assert a.evaluate('__ctx.R.phase') == 'escape'
    a.evaluate('__ctx.R.t=__ctx.R.warn')
    cycle([a,b],2)
    assert a.evaluate('__ctx.R.phase') == 'fall'
    chosen = a.evaluate('__ctx.R.pick')
    for _ in range(24):
        cycle([a,b],1,8)
        if all(p.evaluate('["boss","hunt"].includes(__ctx.R.phase)') for p in (a,b)):
            break
    cycle([a,b],3)
    assert world(a) == world(b) and world(a)[1] in ('hunt','boss'), [world(a),world(b)]
    return chosen


def votes(a,b):
    for i, (h,g) in enumerate([(0,0),(1,2),(None,None),(None,1)]):
        cards = warn(a,b,i)
        for p,k in ((a,h),(b,g)):
            if k is not None:
                p.evaluate('(k)=>probe.roll.choose(k)',k)
        cycle([a,b],2)
        choices = [cards[k] for k in (h,g) if k is not None] or cards
        chosen = resolve(a,b)
        check('投票と島', chosen in choices, [h,g,choices,chosen,world(a)])
    cards = warn(a,b,4)
    cut(b,a)
    b.evaluate('probe.roll.choose(1)')
    cycle([a],5,5)
    restore(b,a)
    state = [p.evaluate('[__ctx.R.pick,__ctx.R.mate,__ctx.R.t]') for p in (a,b)]
    check('切断中の投票の再送または取消', state[0][1]==state[1][0], [cards[1],state])


def boss(a,b):
    for p in (a,b):
        p.evaluate('probe.exp=__SAVE.exp')
    cards = warn(a,b,9)
    a.evaluate('probe.roll.choose(0)')
    cycle([a,b],2)
    assert resolve(a,b)==cards[0]
    cycle([a,b],4,4)
    target = a.evaluate('probe.foes().find(e=>e.big?.boss).id')
    assert b.evaluate('(id)=>!!probe.target(id)?.big?.boss',target)
    cut(b,a)
    a.evaluate('id=>probe.kill(id)',target)
    cycle([a],3)
    assert a.evaluate('__ctx.R.post && __ctx.R.cands.includes("home")')
    restore(b,a)
    cycle([a,b],3)
    result = [p.evaluate('[__SAVE.unlock||0,__ctx.kills,__ctx.bonus,__ctx.R.bossKills,__ctx.R.post]') for p in (a,b)]
    check('界主討伐直後の警告と島', world(a)==world(b) and result[0][3:]==result[1][3:], world(b))
    check('界主の開始地点解放と加点', result[0]==result[1] and result[0][0]==10, result)


def transfer(a,b):
    # ゲスト側だけが切れた状態で、ホストは警告へ進む。接続前後の両方の役割を記録。
    cut(b,a)
    a.evaluate('__ctx.R.gauge=1')
    cycle([a,b],22,5)
    state = [p.evaluate('[!__ctx.puppet,__link.s.on,__ctx.R.phase]') for p in (a,b)]
    restore(b,a)
    cycle([a,b],5,net=True)
    after = [p.evaluate('[!__ctx.puppet,__link.s.on,__ctx.R.phase]') for p in (a,b)]
    check('ゲスト回線断でホストの警告が巻き戻らない', after[0][2]=='warn' and after[1][2]=='warn', [state,after])


def run(br,url):
    pages = [br.new_page(viewport={'width':390,'height':844}, has_touch=True) for _ in range(2)]
    a,b = pages
    for p in pages:
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(60000)
        p.goto(url)
        p.wait_for_function('window.__boot && window.__link')
    room(a,b)
    try:
        begin(a,b)
        cases = [latency, simultaneous, missed_kill, missing, crowd, votes, boss, transfer]
        for i, case in enumerate(cases):
            if i:
                next_run(a,b,cases[i-1])
            print(case.__name__,flush=True)
            case(a,b)
    finally:
        for p in pages:
            print(p.evaluate('[__link.s.run,__link.s.on,__ctx.mode,__ctx.R?.phase,window.probe?.world.worldStat()]'))
            p.evaluate('__link.leave()')
        check('画面例外なし', not errors, errors)


if __name__ == '__main__':
    server = serve()
    try:
        with sync_playwright() as pw:
            br = (pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv
                  else pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            run(br,f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        server.shutdown()
    if failed:
        sys.exit('要確認 '+str(failed))
