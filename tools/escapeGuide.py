"""python3 tools/escapeGuide.py [--webkit] [--shots] [--pair]  危険な床・方向・安全到達を実画面で検査。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve, OUT

PROBE = """async()=>{
  const {F,splitX,initField,sideOf,updField,restoreSide}=await import('/game/field.js');
  const {openWarn,startEscape}=await import('/game/roll.js');
  const {updHud}=await import('/game/hud.js');
  const {motionLevel}=await import('/game/uiMotion.js');
  const {ESCAPE}=await import('/game/data/tune.js');
  const c=__ctx, R=c.R, P=c.P, tm=document.querySelector('#signs .tm');
  c.paused=true; P.hp=P.max*.7; R.roll=100;
  const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+[innerWidth,innerHeight,R.phase,R.side])};
  const rect=el=>el.getBoundingClientRect();
  const timer=()=>{
    const t=rect(tm);
    check(rect(rollN).right<t.left&&t.right<rect(pauseBtn).left&&t.bottom<=rect(gauge.querySelector('.bar')).top,
      '時間の重なり '+[rect(rollN).right,t.left,t.right,rect(pauseBtn).left]);
    check(sgSide.textContent.startsWith(R.side?'右':'左')&&!/[◀▶]/.test(tm.textContent),'崩れる側');
    check(sgVote.hidden===(R.phase==='escape'),'時計の種類');
  };
  const place=(on,z=5.5)=>{
    const x=splitX(z)+((R.side===0)===on?-1:1)*.55;
    P.pos.set(x,0,z);
    c.cam.follow(P.pos.clone().setZ(z-__tune.camLead),1);updHud(.04);
    check((sideOf(x,z)===R.side)===on,'境界の左右');
  };
  const tag=()=>{
    const r=rect(flee), hp=rect(hpb);
    check(!flee.hidden&&flee.textContent===(R.side?'左へ退避':'右へ退避'),'退避先');
    check(r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,'画面外');
    check(hp.bottom<r.top||r.bottom<hp.top,'HPと重なる');
    const arrows=flee.querySelectorAll('i');
    check((rect(arrows[0]).x>rect(arrows[2]).x)===!!R.side,'金の矢印の向き');
    check(portalArrow.hidden&&guide.hidden&&!danger.hidden&&safeGlow.hidden,'別方向の案内');
  };
  const field=(id,side,lite=false)=>{
    R.phase='hunt';updHud(0);P.down=false;c.lite=lite;motionLevel(lite);
    initField(id,id,1);
    openWarn(side,7,['grass','forest','desert'],{},1);
    place(true);
    const floor=F.sides[side],safe=F.sides[1-side];
    const colors=floor.im.instanceColor;
    check(!danger.hidden&&flee.hidden&&safeGlow.hidden,'選択中の案内');
    check(floor.state==='ok'&&floor.im.visible&&!floor.st.visible&&safe.st.visible,'床の状態');
    check(safe.im.instanceColor.array.every((v,i)=>v===safe.col[i]),'安全な床の色');
    let first=0,last=0,tiles=0;
    for(let j=0;j<floor.n;j++){
      if(floor.a[j*10+7]!==1)continue;
      const x=floor.a[j*10],z=floor.a[j*10+2];
      check(sideOf(x,z)===side&&colors.array[3*j]!==floor.col[3*j],'危険な地表の箱');
      if(floor.cracks[j]){last++;if(floor.cracks[j]<=255*ESCAPE.initial)first++}
      tiles++;
    }
    check(first>0&&last>first&&tiles>last,'亀裂の進み');
    const v=colors.version;
    __step(8);
    check(colors.version===v&&floor.t===0,'停止中に塗り直し');
    timer();
  };
  const release=()=>{
    startEscape('grass');updField(.04);updHud(.04);timer();tag();
    const s=F.sides[R.side],v=s.im.instanceColor.version;
    s.t=R.t=3;updField(.04);updHud(.04);
    check(s.im.instanceColor.version>v&&sgSec.textContent==='2秒','退避中の更新');
  };
  window.testEscape={field,place,tag,release,timer,
    checkSides(){
      for(const id of Object.keys(__dims)) for(const side of [0,1]){
        field(id,side,side===1);release();
        place(false);
        check(flee.hidden&&safeGlow.hidden===c.lite,'到達時の光と軽減設定');
        place(true);tag();place(false);
        check(safeGlow.hidden&&flee.hidden,'境目の往復で再点灯');
      }
      return Object.keys(__dims).length;
    },
    cross(){
      field('forest',1);release();
      place(false);check(!safeGlow.hidden&&flee.hidden,'右から左の到達');
      for(let n=0;n<20;n++)updHud(.05);
      check(safeGlow.hidden,'光が消えない');
      place(true);tag();
      P.down=true;updHud(0);
      check(safeGlow.hidden&&flee.hidden&&danger.hidden,'ダウン時');
      field('snow',0);
      // 投票を見逃した側が退避中に復帰し、すでに安全な場合
      const s=F.sides[0];restoreSide(0,s.dim,s.seed);
      startEscape('grass');R.t=s.t=4.96;updField(.01);place(false);
      check(flee.hidden&&safeGlow.hidden&&s.im.visible,'復帰直後の誤点灯');
      place(true);tag();R.t=R.warn;updHud(0);timer();
      check(sgSec.textContent==='同期中','終了待ち');
      R.phase='fall';updHud(0);
      check(safeGlow.hidden&&flee.hidden&&danger.hidden,'崩壊後');
    },
    layout(){
      field('snow',1);R.t=R.warn;updHud(.01);timer();
      release();place(true,-21.5);tag();
      // 復帰直後にキャラだけ先に動いた場合も、視点が追いつくまで札を画面に残す。
      P.pos.set(splitX(5.5)+.55,0,5.5);updHud(.04);tag();
      motionLevel(true);place(true);
      const a=flee.lastChild.innerHTML;R.t+=.2;updHud(.02);
      check(a===flee.lastChild.innerHTML,'軽減時に矢印が動く');
      motionLevel(false);
    }
  };
}"""


def run(browser, url):
    page = browser.new_page(viewport={'width':390, 'height':844})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(url)
    page.wait_for_function('window.__boot && window.__ctx')
    page.evaluate(PROBE)
    if '--shots' in sys.argv:
        OUT.mkdir(exist_ok=True)
        for name, cmd in [('snow', "field('snow',1)"), ('left', 'release()'), ('safe', 'place(false)'),
                          ('volcano', "field('volcano',0)"), ('right', 'release()')]:
            page.evaluate('testEscape.'+cmd)
            page.evaluate('__step(3,.04)')
            page.wait_for_timeout(200)
            page.screenshot(path=str(OUT/f'escape-{name}.png'))
    page.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    n = page.evaluate('testEscape.checkSides()')
    print(n, '世界×左右、地表の着色・亀裂・退避方向・軽減と往復 OK', flush=True)
    page.evaluate('testEscape.cross()')
    print('安全到達・ダウン・復帰直後・同期中・崩壊後 OK', flush=True)
    for w,h in [(320,568),(360,800),(375,812),(390,844),(430,932),(768,1024),(844,390)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(300)   # 画面の 大きさが 変わった あとの 置き直しを 待つ（速い 機械で、札が 前の 大きさの 位置の ままで 落ちた・12/24 自動の 点検）
        page.evaluate('testEscape.layout()')
    assert not errors, errors
    print('7画面・3桁ロールと時計・HP・矢印の向き OK')
    page.close()


# --pair はローカルの部屋で両者を境界の反対側に配置。退避中にゲストをつなぎ直す。
def pair(browser, url):
    from pairAudit import room
    from pairFour import begin, step, wait, same
    from pairSyncAudit import cut, restore
    pages=[browser.new_page(viewport={'width':w,'height':h},has_touch=True) for w,h in [(390,844),(320,568)]]
    a,b=pages
    errors=[]
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000)
        p.wait_for_function('window.__boot && window.__link',timeout=90000)
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    room(a,b)
    begin(pages)
    for p in pages:
        p.evaluate("""async()=>{
            const w=await import('/game/net/world.js');
            window.probe={net(n){while(n--)w.tickWorld(.05)}};
            window.world=await import('/game/field.js');
            window.atSide=i=>__ctx.P.pos.set(world.splitX(5.5)+(i?1:-1)*.65,0,5.5);
        }""")
    for i in (0,1):
        a.evaluate('atSide(0)');b.evaluate('atSide(1)')
        a.evaluate('__ctx.R.gauge=1;__step(1)')
        wait(b,'__ctx.R.phase==="warn"')
        step(pages,4,3)
        assert same(pages,"[__ctx.R.side,world.F.sides[__ctx.R.side].preview,sgSide.textContent,flee.hidden,safeGlow.hidden]")==[i,True,('右' if i else '左')+'が崩れる',True,True]
        a.evaluate('q.pick(1)');b.evaluate('q.pick(1)')
        step(pages,4,3)
        for _ in range(48):
            step(pages,4)
            if a.evaluate('__ctx.R.phase==="escape"'):break
        wait(b,'__ctx.R.phase==="escape"')
        step(pages,2,2)
        def check():
            assert same(pages,'[__ctx.R.side,sgSide.textContent]')==[i,('右' if i else '左')+'側崩壊まで']
            assert pages[i].evaluate('!flee.hidden&&safeGlow.hidden&&flee.textContent')==('左へ退避' if i else '右へ退避')
            assert pages[1-i].evaluate('flee.hidden&&safeGlow.hidden')
        check()
        print('2画面・危険側だけに矢印',i,flush=True)
        if i==1:
            cut(b,a);step([a],4,2);restore(b,a);step(pages,2,3);check()
            print('ゲスト再接続後も両者の表示 OK',flush=True)
        pages[i].evaluate(f'atSide({1-i})');step(pages,2)
        assert pages[i].evaluate('flee.hidden&&!safeGlow.hidden')
        assert pages[1-i].evaluate('flee.hidden&&safeGlow.hidden')
        for _ in range(46):
            step(pages,5)
            if a.evaluate('__ctx.R.phase==="hunt"'):break
        step(pages,3,3)
        assert same(pages,'[__ctx.R.roll,__ctx.R.phase, __ctx.P.down, flee.hidden,safeGlow.hidden,danger.hidden]')==[i+1,'hunt',False,True,True,True]
        print('渡った人だけ金色→両者生還、次のロール',i+1,flush=True)
    assert not errors,errors


if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            browser=(pw.webkit.launch() if '--webkit' in sys.argv else
                     pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            url=f'http://127.0.0.1:{srv.server_port}/?dev=1'
            run(browser, url+'&scene=start')
            if '--pair' in sys.argv:
                from pairAudit import API
                pair(browser, url+'&api='+API)
            browser.close()
    finally:
        srv.shutdown()
