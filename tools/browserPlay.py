"""ブラウザ版。独立した2つの保存先で実ファイルの受け渡し、全画面・下向きのタッチを確認する。"""
import json, sys
from playwright.sync_api import sync_playwright
from shot import serve, OUT

SAVE='world-reroll.save.v1'
GUIDE='world-reroll.guide.v1'
FULL='[data-web=screen]'
BOX='#browserDialog'
def boot(p,url):
    p.goto(url)
    p.wait_for_function('window.__boot')
    p.wait_for_timeout(600)

def inspect_manifest(p):
    result=p.evaluate("""async()=>{
      const a=document.querySelector('link[rel=manifest]').href;
      const m=await (await fetch(a)).json();
      const url=u=>new URL(u,a).href;
      const icons=[...m.icons.map(x=>[url(x.src),parseInt(x.sizes)]),
        [document.querySelector('link[rel=apple-touch-icon]').href,180]];
      for(const [src,n] of icons){
        const img=new Image(); img.src=src;await img.decode();
        if(img.naturalWidth!==n || img.naturalHeight!==n)throw Error(src);
      }
      return m.display==='standalone' && url(m.scope)===url(m.start_url) &&
        url(m.start_url)===new URL('.',location.href).href && m.icons.some(x=>x.purpose==='maskable');
    }""")
    assert result
    print('ホーム起動・アイコン4種 OK',flush=True)

def full(p):
    p.locator('button[data-p=set]').click()
    p.wait_for_timeout(550)
    p.screenshot(path=OUT/'browser-settings.png')
    b=p.locator(FULL)
    b.click()
    p.wait_for_function('!!document.fullscreenElement')
    assert '終了' in b.inner_text()
    p.evaluate('document.exitFullscreen()')
    p.wait_for_function("document.querySelector('[data-web=screen]').textContent.includes('にする')")
    p.evaluate("()=>{document.documentElement.requestFullscreen=()=>Promise.reject(Error('denied'))}")
    b.click()
    p.wait_for_selector('.webTools small:not([hidden])')
    assert b.is_enabled() and not p.evaluate('!!document.fullscreenElement')
    p.evaluate("delete document.documentElement.requestFullscreen")
    # アプリを追加できる場合は明示タップまで待ち、同じイベントを再利用しない。
    p.evaluate("""()=>{
      const e=new Event('beforeinstallprompt',{cancelable:true});
      window.prompts=0;e.prompt=async()=>prompts++;
      if(dispatchEvent(e) || prompts)throw Error('install');
    }""")
    p.locator('[data-web=home]').click()
    p.wait_for_selector('.webActions .gold')
    p.screenshot(path=OUT/'browser-help.png')
    p.get_by_role('button',name='インストール',exact=True).click()
    assert p.evaluate("prompts===1")
    print('全画面開始・外部解除・拒否・追加案内 OK',flush=True)

def export(p):
    p.evaluate("""async()=>{
      const {SAVE:s,save}=await import('./game/build.js');
      const {snapshot}=await import('./game/preset.js');
      const {recordFoe,finishGuideRun,reachRoll,wear,titles}=await import('./game/guideRecord.js');
      const {GUIDE}=await import('./game/data/guide.js');
      s.mats.leaf=123; s.unlock=30; s.exp=555; s.tree.a1=1; s.custom[0]='sharp'; s.opt.oa=.45;
      s.presets=[snapshot(s),snapshot(s),snapshot(s)]; s.presets[2].gear.weapon='amberBlade';
      recordFoe(GUIDE.foes[0].id);finishGuideRun(s.mats,true,8); reachRoll(38);
      wear(titles().find(t=>t.open).id);
      s.last={roll:38,got:123,bag:s.mats,lost:{},ok:true,went:8,pts:1,slots:0,kills:1,
        dmg:[['ironSword',405]],fires:[['shock',3]],barrier:1,capped:0,healed:1,deep:1};
      save();
      sessionStorage.setItem('reroll.pair.key','no-room-data');
    }""")
    with p.expect_download() as dl:
        p.get_by_role('button',name='セーブを書き出す').click()
    data=dl.value.path().read_bytes()
    assert b'no-room-data' not in data
    packet=json.loads(data)
    assert packet['save']==stored(p,SAVE) and packet['guide']==stored(p,GUIDE)
    p.locator('[data-web-close]').click()
    print('記録・図鑑の書き出し OK',flush=True)
    return data

def stored(p,key):
    return p.evaluate('k=>JSON.parse(localStorage.getItem(k))',key)

def combat(p):
    p.evaluate("__newRun(0)")
    p.wait_for_timeout(750)
    assert p.evaluate("""()=>{
      const blocked=(e,n)=>!e.dispatchEvent(new Event(n,{bubbles:true,cancelable:true}));
      return [stage,signs,training,pauseBtn,tgtBtn].every(e=>['touchmove','gesturestart','gesturechange'].every(n=>blocked(e,n))) &&
        !blocked(base,'touchmove') && !blocked(pbox,'touchmove') && getComputedStyle(stage).touchAction==='none';
    }""")
    drag(p)
    p.locator('#pauseBtn').tap()
    p.locator('#pSet').tap()
    p.wait_for_timeout(500)
    assert p.evaluate("stage.dispatchEvent(new Event('touchmove',{cancelable:true}))")
    assert not p.locator('#pbox [data-web=home]').count()
    b=p.locator('#pbox '+FULL)
    b.click()
    p.wait_for_function("document.fullscreenElement && __ctx.paused")
    b.click()
    p.wait_for_function("!document.fullscreenElement && __ctx.paused")
    print('下ドラッグ・指離し・ポーズ中の切替 OK',flush=True)

def drag(p):
    t=p.context.new_cdp_session(p)
    r=p.locator('#stick').bounding_box()
    x,y=r['x']+r['width']/2,r['y']+r['height']/2
    def touch(event,dy=0):
        t.send('Input.dispatchTouchEvent',{'type':'touch'+event,
               'touchPoints':[] if event=='End' else [{'id':1,'x':x,'y':y+dy}]})
    for _ in range(3):
        touch('Start')
        touch('Move',24)
        touch('Move',62)
        assert p.evaluate('__ctx.hold.vec().y>.9 && !__ctx.paused && !scrollY && !visualViewport.offsetTop')
        touch('End')
        assert p.evaluate('!__ctx.hold.vec().m && pause.hidden')
    t.detach()

def pair(page,url):
    from pairAudit import room, API
    a,b=page(390,844),page(768,1024)
    for p in [a,b]:
        boot(p,url+'?dev=1&api='+API)
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    room(a,b)
    a.locator('[data-a=pairGo]:not(.off)').tap()
    for p in [a,b]:
        p.wait_for_function('!!__ctx.pair && __ctx.mode==="battle"')
    b.wait_for_timeout(650)
    for p in [b,a]:
        drag(p)
        assert p.evaluate('!__ctx.paused && pause.hidden && __link.s.on && __link.mate()?.on')
    print('ゲスト・ホストで下ドラッグ、接続とプレイ継続 OK',flush=True)
    a.close()
    b.close()

def transfer(p,url,data):
    p.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})")
    boot(p,url)
    p.wait_for_selector('[data-web=import]')
    old=stored(p,GUIDE)
    def open_panel():
        p.locator('[data-web=import]').click()
        p.wait_for_selector('.webActions button')
    def load(raw,good=True):
        with p.expect_file_chooser() as picker:
            p.get_by_role('button',name='ファイルを選ぶ').click()
        picker.value.set_files({'name':'save.json','mimeType':'application/json','buffer':raw})
        p.wait_for_function("t=>document.querySelector('#browserDialog section').textContent.includes(t)",arg='最高到達' if good else '読み込めません')
        assert bool(p.get_by_text('この記録で始める').count())==good
    def confirm():
        p.wait_for_timeout(460)  # ファイルの選び直しは画面遷移直後の連打防止時間をあける
        p.get_by_role('button',name='この記録で始める').click()
    open_panel()
    for bad in [b'{}',b'oops',b'['*530000,data.replace(b'"version":1',b'"version":2'),
                data.replace(b'"unlock":30',b'"unlock":9007199254740991'),
                data.replace(b'"sharp"',b'"__proto__"'),data.replace(b'"leaf"',b'"<button>"')]:
        load(bad,False)
    load(data)
    p.screenshot(path=OUT/'browser-import.png')
    p.keyboard.press('Escape')
    p.wait_for_selector(BOX,state='detached')
    assert stored(p,SAVE) is None and stored(p,GUIDE)==old
    open_panel()
    load(data)
    p.evaluate("k=>localStorage.setItem(k,'{}')",SAVE)
    confirm()
    assert '上書き' in p.locator(BOX+' section').text_content() and stored(p,SAVE)=={}
    p.evaluate('k=>localStorage.removeItem(k)',SAVE)
    p.evaluate("k=>localStorage.setItem(k,JSON.stringify({roll:42}))",GUIDE)
    load(data)
    confirm()
    assert '上書き' in p.locator(BOX+' section').text_content() and stored(p,GUIDE)=={'roll':42}
    p.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[GUIDE,old])
    p.evaluate("""k=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,v){
        if(key===k){Storage.prototype.setItem=set;throw Error('quota')}
        return set.call(this,key,v);
      }
    }""",SAVE)
    load(data)
    confirm()
    assert '保存できません' in p.locator(BOX+' section').text_content()
    assert stored(p,GUIDE)==old and stored(p,SAVE) is None
    load(data)
    confirm()
    p.wait_for_selector('#base[data-p=home]')
    assert stored(p,SAVE)==json.loads(data)['save'] and stored(p,GUIDE)==json.loads(data)['guide']
    p.evaluate("()=>{for(const k of ['fullscreenEnabled','webkitFullscreenEnabled'])Object.defineProperty(document,k,{value:false})}")
    p.wait_for_timeout(550)
    p.locator('button[data-p=set]').click()
    assert not p.locator(FULL).count() and 'セーブの保存' in p.locator('[data-web=home]').inner_text()
    assert p.evaluate("base.scrollHeight>base.clientHeight && (base.scrollTop=150) && base.scrollTop>0")
    print('不正ファイル7種・取消・既存記録保護・保存失敗・再起動・非対応・小画面スクロール OK',flush=True)

if __name__=='__main__':
    s=serve()
    OUT.mkdir(exist_ok=True)
    url=f'http://127.0.0.1:{s.server_port}/'
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            errors=[]
            def page(w,h):
                p=b.new_page(viewport=dict(width=w,height=h),has_touch=True,is_mobile=True)
                p.on('pageerror',lambda e:errors.append(str(e)))
                p.set_default_timeout(35000)
                return p
            try:
                if '--pair' in sys.argv:
                    pair(page,url)
                a=page(390,844)
                boot(a,url+'?dev=1')
                inspect_manifest(a)
                full(a)
                data=export(a)
                combat(a)
                a.close()
                transfer(page(320,568),url,data)
            finally:
                print('エラー',errors,flush=True)
                b.close()
            assert not errors
    finally:
        s.shutdown()
