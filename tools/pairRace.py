"""同じこまの攻撃・戦利品と離脱をローカルの2画面で照合する。"""
import sys
import traceback
from playwright.sync_api import sync_playwright
from shot import serve
from pairAudit import API, room
from pairEdge import start, next_run
from pairFour import step, same, wait, start_boss, warn
from pairSyncAudit import cut, restore, cycle

INIT = """async()=>{
  const c=__ctx,D=await import('/game/drops.js'), {SPECIAL_MATS}=await import('/game/data/dims.js');
  const {beginEvent}=await import('/game/festival.js');
  c.P.iT=100; c.B.S.magnet=0;
  c.fest.ids=[]; c.fest.nextPower=Infinity; c.fest.dropChest=false;
  Object.assign(probe,{
    before:__SAVE.mats.starShard||0,
    boxes:()=>q.alive().filter(e=>e.festival==='rainbow').map(e=>e.id).sort((a,b)=>a-b),
    spawn(){beginEvent(c.fest,['rainbow'])},
    // 箱の 中身は 抽選で 決まる。ここは 同時の 撃破と 報酬の ずれを 見るので、星のかけら 4個だけ・逃げない 箱に 固定する（計算する 側で 決めて 相手へ 送り直す）
    plain(){if(!c.puppet)for(const e of q.alive())if(e.box){e.box={tier:3,mimic:false,child:false,gifts:['reset']};e.boxChanged=true}},
    spawnStar(x,amount=1){D.spawnItem(x,-7,SPECIAL_MATS.starShard,true,amount);
      const d=__drops.at(-1);d.t=1;d.vx=d.vz=d.vy=0;return d.id},
    take(id){const d=__drops.find(o=>o.id===id);
      d.t=1;c.P.pos.set(d.x,0,d.z);D.updDrops(.01);if(!d.credited)throw Error('回収失敗')},
    earned:()=>(__SAVE.mats.starShard||0)-probe.before,
    hit(id,n){const e=q.alive().find(o=>o.id===id);__hit(e,n,0,0,'atk',{depth:0})},
    stars:()=>__drops.filter(d=>d.it.id==='starShard'&&!d.fall&&!d.credited).reduce((n,d)=>n+d.amount,0)+(c.bag.starShard||0)
  })
}"""

def boxes(a,b):
    for p in (b,a):
        p.evaluate('probe.spawn()')
    step([a,b],4,6)
    for p in (b,a):
        p.evaluate('probe.plain()')
    step([a,b],2,4)
    ids=same([a,b],'probe.boxes()')
    assert len(ids)==5,ids
    return ids

def chest(a,b):
    # 同じ箱に双方が致死量を与え、同じ報酬を2人で同時に拾う。
    pages=[a,b]
    box=boxes(a,b)[0]
    for p in (b,a):
        p.evaluate('id=>q.hit(id)',box)
    step(pages,3,5)
    assert same(pages,'[__ctx.kills,probe.stars(),probe.boxes().length]')==[1,4,4]
    for p in pages:
        p.evaluate('''()=>{const c=__ctx,o=c.fest.ground.find(o=>o.id==='core');
          c.P.pos.set(o.x,0,o.z);__step(1)}''')
    step(pages,2,4)
    cut(b,a)
    restore(b,a)
    step(pages,3,4)
    assert same(pages,'[__ctx.kills,probe.stars(),__ctx.bag.starShard]')==[1,4,4]

def down_reward(a,b):
    # 進行役のダウン演出中も、相方の撃破報酬は残る。
    box=boxes(a,b)[0]
    a.evaluate('probe.down();__step(1)')
    b.evaluate('id=>{q.hit(id);probe.net(3)}',box)
    wait(a,'__ctx.kills===1')
    step([a,b],3,3)
    assert same([a,b],'[__ctx.kills,probe.stars()]')==[1,4]

def closing_reward(a,b):
    # 発射時は戦闘中、到着時は投票中。直前の攻撃が認められた場合の報酬。
    box=boxes(a,b)[0]
    b.evaluate('id=>q.hit(id)',box)
    a.evaluate('__ctx.R.gauge=1;__step(1)')
    wait(b,'__ctx.R.phase==="warn"')
    step([a,b],3,4)
    assert same([a,b],'[__ctx.kills,probe.stars(),__ctx.R.phase]')==[1,4,'warn']

def together(a,b):
    # 進行役で先に半分以上削る。写しが見ているHPには届かない一撃が、合算ではとどめ。
    pages=[a,b]
    boss=start_boss(pages,1)[0]
    a.evaluate('id=>{const e=q.alive().find(o=>o.id===id);probe.hit(id,e.hp-10)}',boss)
    cycle(pages,4,net=True)
    before=b.evaluate('__SAVE.exp||0')
    a.evaluate('id=>probe.hit(id,6)',boss)
    b.evaluate('id=>{probe.down();__ctx.P.downT=1.799;probe.hit(id,6);__step(1)}',boss)
    step(pages,2,5)
    wait(b,'__ctx.mode==="base"')
    expected=a.evaluate('Math.round(__ctx.kills+__ctx.bonus)')
    result=b.evaluate('[__SAVE.exp,__SAVE.unlock||0,__ctx.kills]')
    assert expected>0 and result==[before+expected,10,1],(result,before,expected)
    assert a.evaluate('__ctx.R.bossKills===1&&__ctx.R.post')

def both_fall(a,b):
    # 両方がダウン演出の終端。二人の一撃を出し切る前に片方だけ結果を保存しない。
    pages=[a,b]
    boss=start_boss(pages,1)[0]
    before=[p.evaluate('__SAVE.exp||0') for p in pages]
    a.evaluate('id=>{const e=q.alive().find(o=>o.id===id);probe.hit(id,e.hp-10)}',boss)
    cycle(pages,4,net=True)
    for p in pages:
        p.evaluate('id=>{probe.down();__ctx.P.downT=1.799;probe.hit(id,6)}',boss)
    step(pages,1)
    for p in pages:
        wait(p,'__ctx.mode==="base"')
    got=[p.evaluate('n=>[__ctx.kills,__SAVE.exp-n,__SAVE.unlock,__SAVE.last.ok]',n)
         for p,n in zip(pages,before)]
    assert got[0]==got[1] and got[0][0]==1 and got[0][1]>1 and got[0][2:]==[10,False],got

def returning(a,b,first):
    # 互いに別の素材を吸い寄せたこまの、次の定期送信より前に帰還。
    pages=[a,b]
    ids=a.evaluate('[probe.spawnStar(-8,2),probe.spawnStar(8,3)]')
    cycle(pages,4,net=True)
    for p,i in zip(pages,ids):
        p.evaluate('id=>probe.take(id)',i)
    for i in (first,1-first):
        pages[i].evaluate('__ctx.onReturn()')
    for p in pages:
        wait(p,'__ctx.mode==="base"')
    result=[p.evaluate('probe.earned()') for p in pages]
    assert result==[5,5],result

def host_first(a,b):
    returning(a,b,0)

def guest_first(a,b):
    returning(a,b,1)

def last_drop(a,b,collector):
    # 片方が最後に拾った1通だけ失われる。片方はその直後に帰還し、残った側も続けて帰る。
    pages=[a,b]
    stay,out=pages[collector],pages[1-collector]
    item=a.evaluate('probe.spawnStar(-8,3)')
    cycle(pages,3,net=True)
    stay.evaluate("""id=>{
        probe.take(id);
        const send=__link.world;
        __link.world=m=>{
          if(!probe.lost && m.ev?.some(e=>e[0]==='p')){probe.lost++;return}
          send(m)
        }
    }""",item)
    out.evaluate('__ctx.onReturn()')
    wait(out,'__ctx.mode==="base"')
    wait(stay,'__link.mate()?.run===0')
    assert stay.evaluate('probe.lost')==1
    stay.evaluate('__ctx.onReturn()')
    result=[p.evaluate('probe.earned()') for p in pages]
    assert result==[3,3],result

def host_lost(a,b):
    last_drop(a,b,0)

def guest_lost(a,b):
    last_drop(a,b,1)

def no_reply(a,b):
    item=a.evaluate('probe.spawnStar(8,3)')
    cycle([a,b],3,net=True)
    b.evaluate("""id=>{
        probe.take(id);
        const send=__link.world;
        __link.world=m=>{if(!m.end)send(m)};
        probe.at=performance.now();
        __ctx.onReturn();__ctx.onReturn()
    }""",item)
    assert b.evaluate('__ctx.paused && __ctx.mode==="battle"')
    wait(b,'__ctx.mode==="base"')
    cost=b.evaluate('performance.now()-probe.at')
    assert 700<=cost<2000,cost
    wait(a,'__link.mate()?.run===0')
    assert b.evaluate('probe.earned()')==3 and a.evaluate('__ctx.bag.starShard')==3
    print('応答なしの帰還',round(cost),'ms',flush=True)

def late_vote(a,b):
    cards=warn([a,b])
    # 残り1msの時点で両端が同じ札へ変更。旧票は退避開始後にようやく届く。
    b.evaluate('probe.hold=true;q.pick(0);probe.hold=false')
    a.evaluate('__ctx.R.t=__ctx.R.warn-.001;q.pick(1)')
    b.evaluate('q.pick(1)')
    wait(a,'__ctx.R.mate===__ctx.R.pick')
    a.evaluate('__step(1,.002)')
    wait(b,'__ctx.R.phase==="escape"')
    b.evaluate('probe.release()')
    step([a,b],2,3)
    assert same([a,b],'[__ctx.R.pick,__ctx.R.mate,q.marks()]')==[cards[1],None,[]]
    cut(a,b)
    restore(a,b)
    assert same([a,b],'[__ctx.R.phase,__ctx.R.pick]')==['escape',cards[1]]

def gauge(a,b):
    # 表示用の丸めを進行役の交代に使うと、まだ0.24秒あるのに満タンになる。
    a.evaluate('__ctx.R.gauge=.996;__endRun()')   # ひとりで やめる
    wait(b,'__link.mate()?.run===0')
    b.evaluate('probe.net(1);__step(1,.01)')
    result=b.evaluate('[__ctx.R.phase,__ctx.R.gauge,!!__ctx.puppet]')
    assert result[0]=='hunt' and .996<result[1]<1 and not result[2],result

def last_millisecond(a,b):
    cards=warn([a,b])
    b.evaluate('q.pick(2)')
    wait(a,'__ctx.R.mate===__ctx.R.cands[2]')
    a.evaluate('__ctx.R.t=__ctx.R.warn-.001;__endRun()')   # ひとりで やめる（帰還は p21 から 2人で 帰るので、ここでは 使わない）
    wait(b,'__link.mate()?.run===0')
    b.evaluate('probe.net(1);__step(1,.0005)')
    result=b.evaluate('[__ctx.R.phase,__ctx.R.pick,__ctx.R.warn-__ctx.R.t]')
    assert result[:2]==['warn',cards[2]] and 0<result[2]<.001,result
    b.evaluate('__step(1,.001)')
    assert b.evaluate('[__ctx.R.phase,__ctx.R.pick]')==['escape',cards[2]]

def run(br,url):
    errors=[]
    pages=[br.new_page(viewport={'width':w,'height':h},has_touch=True)
           for w,h in [(390,844),(768,1024)]]
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000)
        p.wait_for_function('window.__boot&&window.__link',timeout=90000)
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    room(*pages)
    failed=[]
    for case in [chest,down_reward,closing_reward,together,both_fall,host_first,guest_first,
                 host_lost,guest_lost,no_reply,late_vote,gauge,last_millisecond]:
        if sys.argv[1:] and case.__name__ not in sys.argv[1:]:continue
        start(pages)
        for p in pages:p.evaluate(INIT)
        try:
            case(*pages)
            print('OK',case.__name__,flush=True)
        except AssertionError:
            traceback.print_exc()
            print('FAIL',case.__name__,[p.evaluate('[__ctx.kills,probe.stars(),__ctx.R.phase,probe.world.worldStat()]')
                                        for p in pages],flush=True)
            failed.append(case.__name__)
        next_run(pages)
    assert not errors,errors
    assert not failed,failed

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            run(br,f'http://127.0.0.1:{srv.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        srv.shutdown()
