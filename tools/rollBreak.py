"""3択の戦闘停止・退避とゲストの入力割り込み。ローカルの部屋を起動してから実行。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from pairAudit import API, room
from pairFour import begin, step, same, wait
from pairResume import hide, show
from pairSyncAudit import cut, restore


# pairFour と同じく通常の描画を止め、通知と入力は実際のイベント処理を通す。
INPUT = """()=>{
 const c=__ctx, stage=document.querySelector('#stage');
 const r=stick.getBoundingClientRect();
 window.press=(type='pointerdown')=>stage.dispatchEvent(new PointerEvent(type,{
   pointerId:17,pointerType:'touch',clientX:r.right-3,clientY:r.top+r.height/2,bubbles:true
 }));
 c.paused=false;
 for(const type of ['blur','orientationchange']){
   press();if(!c.hold.vec().m)throw Error('移動できない');
   __step(1);dispatchEvent(new Event(type));
   if(c.paused||!pause.hidden||c.hold.vec().m)throw Error(type);
   press('pointerup');
 }
 pauseBtn.click();if(pause.hidden||!c.paused)throw Error('手動ポーズ');
 pGo.click();if(!pause.hidden||c.paused)throw Error('手動復帰');
 c.paused=true;
}"""

FROZEN = """()=>{
 const c=__ctx,p=c.P;
 return [c.t,p.pos.x,p.pos.z,p.hp,p.atkT,p.spT,p.iT,p.walkT,p.spW,
   c.foesList.filter(e=>e.hp>0).map(e=>[e.id,e.x,e.z,e.hp,e.mt,e.frz,e.psn]),
   __drops.map(d=>[d.id,d.x,d.z,d.t]), c.kills,c.bag]
}"""


def frozen(pages):
    for p in pages:
        # 3桁のロール名と左右・残秒、ポーズを同時に出しても重ならない。
        assert p.evaluate("""()=>{
          const old=rollN.textContent;rollN.textContent='ROLL 100';
          const t=document.querySelector('#signs .tm').getBoundingClientRect();
          const ok=rollN.getBoundingClientRect().right<t.left&&t.right<pauseBtn.getBoundingClientRect().left;
          rollN.textContent=old;return ok&&!rollSeal.hidden&&document.querySelector('#signs .tm')
            .getAttribute('aria-label').includes('戦闘停止')&&!sgSec.textContent.includes('停止');
        }""")
        p.evaluate("""()=>{
          const c=__ctx;c.paused=false;c.P.spT=0;c.P.hp=1;c.P.iT=0;
          press();dispatchEvent(new KeyboardEvent('keydown',{key:' '}));
          if(c.hold.vec().m||__special()||c.P.spW||c.P.spT)throw Error('入力漏れ');
          c.P.spT=3;c.paused=true;
        }""")
    before=[p.evaluate(FROZEN) for p in pages]
    step(pages,6,6)
    for p,old in zip(pages,before):
        assert p.evaluate(FROZEN)==old
        assert p.evaluate("""__ctx.R.phase==='warn'&&__ctx.R.t>1&&flee.hidden&&
          getComputedStyle(stick).visibility==='hidden'&&pause.hidden""")
        p.evaluate('__ctx.P.hp=__ctx.P.max')
    print('選択中は移動・敵・被弾・回復・自動攻撃・必殺・素材・戦闘時計が停止',flush=True)


def run(br,url):
    errors=[]
    pages=[br.new_page(viewport={'width':w,'height':h},has_touch=True)
           for w,h in [(390,844),(320,568)]]
    a,b=pages
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000)
        p.wait_for_function('window.__boot && window.__link',timeout=90000)
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    room(a,b)
    begin(pages)
    for p in pages:
        p.evaluate("async()=>{const w=await import('/game/net/world.js');window.probe={net(n){while(n--)w.tickWorld(.05)}}}")
    for p in pages:
        p.evaluate(INPUT)
    hide(b);show(b)
    step(pages,3,5)
    print('両役の操作直後のblur・向き変更、手動ポーズ、画面退避と復帰 OK',flush=True)
    # 両者とも崩れる側。移動中に3択へ入り、指をまだ離していない状態。
    for p in pages:
        p.evaluate("""async()=>{
          const {splitX}=await import('/game/field.js');
          const c=__ctx;c.P.pos.set(splitX(6.5)-.7,0,6.5);c.paused=false;press();c.paused=true;
          if(!c.hold.vec().m)throw Error('先行入力なし');
        }""")
    a.evaluate('__ctx.R.gauge=1;__step(1)')
    wait(b,'__ctx.R.phase==="warn"')
    assert same(pages,'!__ctx.hold.vec().m')
    step(pages,4,4)
    frozen(pages)
    b.evaluate('q.pick(1)')
    step(pages,3,3)
    assert a.evaluate('q.marks()')==[1]
    cut(b,a)
    b.evaluate('q.pick(2)')
    restore(b,a)
    step(pages,2,4)
    assert a.evaluate('q.marks()')==[2]
    clocks=[p.evaluate('__ctx.t') for p in pages]
    for _ in range(30):
        step(pages,4)
        if a.evaluate('__ctx.R.phase==="escape"'):
            break
    wait(b,'__ctx.R.phase==="escape"')
    step(pages,2,2)
    assert same(pages,'__ctx.R.pick===__ctx.R.cands[2] && !flee.hidden && !__ctx.hold.vec().m')
    assert same(pages,"document.querySelector('#signs .tm').getAttribute('aria-label').includes('退避') && !document.querySelector('.sign:enabled')")
    for p,t in zip(pages,clocks):
        assert 0 < p.evaluate('__ctx.t')-t < 1
        p.evaluate("""()=>{
          const c=__ctx;c.paused=false;press('pointerup');press();q.pick(0);c.paused=true;
          if(!c.hold.vec().m)throw Error('退避できない');
        }""")
    step(pages,4,4)
    for p in pages:
        p.evaluate("press('pointerup')")
    step(pages,4)
    assert same(pages,'__ctx.R.pick===__ctx.R.cands[2] && flee.hidden && __ctx.P.walkT>0')
    cut(b,a);step([a],4,2);restore(b,a);step(pages,2,3)
    assert same(pages,'__ctx.R.phase==="escape" && __ctx.R.pick===__ctx.R.cands[2]')
    left=[p.evaluate('__ctx.R.warn-__ctx.R.t') for p in pages]
    assert 0<left[0]<4 and abs(left[0]-left[1])<.3,left
    print('3択と退避の途中で再接続、確定後の変更を拒否、退避残り秒',left,flush=True)
    step(pages,5,32)
    assert same(pages,'[__ctx.R.roll,__ctx.R.phase,__ctx.P.down]')==[1,'hunt',False]
    same(pages,'[__sides(0),__sides(1)]')
    for p in pages:
        p.evaluate('__ctx.onReturn()')
    # ソロも同じ時計。逃げなかった場合は従来通り落下。
    a.evaluate("""()=>{
      __newRun();const c=__ctx;c.paused=true;c.P.hp=c.P.max=99999;
      c.P.pos.set(-8,0,5);c.R.gauge=1;__step(1);
    }""")
    frozen([a])
    a.evaluate("""()=>{
      const c=__ctx;c.R.t=c.R.warn;__step(1);
      if(c.R.phase!=='escape'||c.P.down||flee.hidden)throw Error('退避なし');
      c.R.t=c.R.warn;__step(1);
      if(c.R.phase!=='fall'||!c.P.down||c.P.why!=='fall')throw Error('落下なし');
    }""")
    assert not errors,errors
    print('同じ世界で生還・ソロでの未退避落下 OK')


if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            b=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
               pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            run(b,f'http://127.0.0.1:{srv.server_port}/?dev=1&api={API}')
            b.close()
    finally:
        srv.shutdown()
