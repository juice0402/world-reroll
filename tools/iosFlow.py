"""独立したブラウザ領域で通常起動。タッチ・連打・割り込み・復帰・保存を検査。"""
from playwright.sync_api import sync_playwright
from shot import serve, OUT
import sys

def test(pg,url):
    js=pg.evaluate
    def load():
        pg.goto(url,timeout=90000)
        pg.wait_for_function('window.__ctx && window.__boot',timeout=90000)
        pg.add_style_tag(content='#tuneBtn,#devInfo{display:none!important}')
        pg.wait_for_timeout(800)
    def tap(css):
        pg.locator(css).first.tap(timeout=60000)
    def photo(name):
        if '--shots' in sys.argv:
            pg.wait_for_timeout(1100)
            pg.screenshot(path=str(OUT/('ios-'+name+'.png')),timeout=90000)
    load()
    print('起動',js('[innerWidth,innerHeight]'),flush=True)
    photo('home')
    assert js('''()=>{
      const hit=b=>b.dispatchEvent(new MouseEvent('click',{detail:1,clientX:130,clientY:592,bubbles:true,cancelable:true}));
      hit(document.querySelector('.hb[data-p=gear]'));
      for(let i=0;i<30;i++)hit(document.querySelector('.back'));
      if(base.dataset.p!=='gear')throw Error('通過 '+base.dataset.p);
      document.querySelector('.back').click();return base.dataset.p==='home';
    }''')
    pg.wait_for_timeout(600)
    tap('.go')
    pg.wait_for_timeout(500)
    tap('[data-p=diff].mode')
    pg.wait_for_timeout(500)
    tap('[data-a=solo]')
    assert js('__ctx.mode==="battle"')
    assert js("""()=>{
      const c=__ctx,s=c.R;
      for(let i=0;i<40;i++)document.querySelector('[data-a=solo]').click();
      return s===c.R && c.mode==='battle';
    }""")
    print('出撃 OK',flush=True)
    assert js("""()=>{
      const c=__ctx,stage=document.getElementById('stage'),r=stick.getBoundingClientRect();
      const point=t=>stage.dispatchEvent(new PointerEvent(t,{pointerId:17,clientX:r.right-4,clientY:r.top+r.height/2,bubbles:true}));
      point('pointerdown');if(!c.hold.vec().m)return false;
      point('lostpointercapture');if(c.hold.vec().m)return false;
      point('pointerdown');window.dispatchEvent(new Event('pagehide'));
      // 裏に回る直前のタップが遅れて届いても復帰前に解除しない。
      if(!c.paused || c.hold.vec().m)return false;
      pGo.click();
      return c.paused;
    }""")
    t=js('__ctx.t')
    js("window.dispatchEvent(new Event('pageshow'))")
    pg.wait_for_timeout(240)
    assert js('__ctx.t')==t and js('__ctx.paused')
    js("""()=>{
      pSet.click();
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
    }""")
    assert js("!!document.querySelector('[data-a=pback]')")
    pg.set_viewport_size({'width':844,'height':390})
    pg.wait_for_timeout(500)
    assert js("__ctx.paused && !!document.querySelector('[data-a=pback]')")
    js("document.querySelector('[data-a=pback]').click()")
    photo('pause')
    js("pGo.click()")
    assert js("!__ctx.paused")
    pg.set_viewport_size({'width':390,'height':844})
    pg.wait_for_function("__ctx.paused",timeout=30000)
    pg.wait_for_function("innerHeight>innerWidth && stick.offsetWidth===176")
    pg.wait_for_timeout(600)
    assert js("""()=>{
      pGo.click();window.dispatchEvent(new Event('blur'));
      return __ctx.paused;
    }""")
    print('復帰・回転・入力解除 OK',flush=True)
    assert js("""()=>{
      __ctx.R.roll=4;__ctx.bag={leaf:6,prism:2};
      for(let i=0;i<50;i++)pQuit.click();
      return __ctx.mode==='battle'&&__ctx.paused&&pQuit.classList.contains('arm');
    }""")
    pg.wait_for_timeout(670)
    js('pQuit.click()')
    assert js('__ctx.mode==="base" && __SAVE.pend.bag.leaf===6')
    load()
    assert js('base.dataset.p==="res" && __SAVE.pend.bag.prism===2')
    assert js("""()=>{
      for(let i=0;i<50;i++) document.querySelector('[data-a=rkeep]')?.click();
      return !!__SAVE.pend;
    }""")
    js("window.dispatchEvent(new Event('blur'))")
    pg.wait_for_timeout(550)
    assert js("""()=>{
      document.querySelector('[data-a=rkeep]').click();
      if(!__SAVE.pend)return false;
      const n=__SAVE.mats.leaf||0;
      document.querySelector('[data-a=rpick][data-k=leaf]').click();
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw Error('保存不可')};
      try {document.querySelector('[data-a=rkeep]').click()} finally {Storage.prototype.setItem=write}
      if(!__SAVE.pend || (__SAVE.mats.leaf||0)!==n)return false;
      for(let i=0;i<50;i++)document.querySelector('[data-a=rkeep]')?.click();
      return !__SAVE.pend && __SAVE.mats.leaf===n+6 && __SAVE.last.got===6;
    }""")
    assert js("""()=>{
      __newRun();const c=__ctx,n=__SAVE.mats.leaf;
      c.bag={leaf:7};c.kills=c.REP.kills=3;
      for(let i=0;i<10;i++)c.onReturn();
      return __SAVE.mats.leaf===n+7 && __SAVE.last.ok;
    }""")
    n=js('__SAVE.mats.leaf')
    # WebKit は遷移開始から pagehide までに新しい取得を拒むことがある。
    # 帰還直後にアプリを離れてから再起動し、保存とホーム曲の両方を確認する。
    if '--chrome' not in sys.argv:
        js("window.dispatchEvent(new Event('pagehide'))")
    load()
    assert js('__SAVE.mats.leaf')==n and js('!__SAVE.pend')
    if '--chrome' not in sys.argv:
        pg.wait_for_function("__bgm().want==='home-asa' && __bgm().held.includes('home-asa')", timeout=30000)
    print('終了連打・救済再読込・帰還報酬 OK',flush=True)
    assert js("""async()=>{
      const {fillGauge,choose,updRoll}=await import('./game/roll.js');
      const {setDown}=await import('./game/player.js');
      __newRun();const c=__ctx;
      fillGauge();updRoll(.05);
      if(c.R.phase!=='warn')return false;
      for(let i=0;i<90;i++)choose(i%3);
      if(c.R.pick!==c.R.cands[2])return false;
      setDown('hp');__step(38);
      return c.mode==='base' && !__SAVE.last.ok;
    }""")
    print('カード90連打・ダウン OK',flush=True)

if __name__=='__main__':
    srv=serve()
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        web='--chrome' not in sys.argv
        b=p.webkit.launch(executable_path=p.webkit.executable_path) if web else p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        try:
            test(pg,f'http://127.0.0.1:{srv.server_port}/index.html?dev=1')
        finally:
            print('エラー',errors[:4],flush=True)
            b.close()
            srv.shutdown()
        assert not errors,errors
