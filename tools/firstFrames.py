"""初回の画面移動・分割中の割り込みを検査。--web で WebKit、--wide で横持ち。"""
import argparse
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

COMPARE = """async () => {
  const ref=await import('/game/backdrop.js?reference');
  const live=await import('/game/backdrop.js');
  const next=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(true)));
  const steps=[];
  for(let i=0;i<=6;i++){
    const w=390+i*2,h=844;
    const want=ref.backdrop(w,h,'soft').image.toDataURL();
    for(let n=0;n<i;n++){
      const t=performance.now();live.prepareBackdrop(w,h,'soft');steps.push(Math.round(performance.now()-t));
      await next();
    }
    const got=live.backdrop(w,h,'soft');
    if(got.image.toDataURL()!==want||got!==live.backdrop(w,h,'soft'))throw Error('layer '+i);
  }
  live.prepareBackdrop(390,844,'soft');
  live.prepareBackdrop(844,390,'morning');
  live.stopBackdrop();
  for(const level of ['morning','soft','deep','dusk']){
    if(level==='morning') {
      live.prepareBackdrop(844,390,level);
      await next();
    }
    const fresh=ref.backdrop(844,390,level), got=live.backdrop(844,390,level);
    if(got.image.toDataURL()!==fresh.image.toDataURL())throw Error(level);
  }
  return steps;
}"""

def check(b,url,wide):
    w,h=(1590,983) if wide else (390,844)
    p=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=2 if wide else 1)
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url+'?dev=1')
    p.wait_for_function('window.__boot')
    p.evaluate("""()=>{
      window.titles=[];window.bgTimes=[];
      const title=document.getElementById('bTitle'),animate=title.animate;
      title.animate=function(...a){titles.push(base.dataset.p);return animate.apply(this,a)};
      const bg=__base3d.bg;
      __base3d.bg=function(...a){
        const t=performance.now();bg.apply(this,a);
        bgTimes.push([base.dataset.p,Math.round(performance.now()-t)])
      };
    }""")
    p.wait_for_function("bgTimes.length>=12")
    p.evaluate("__goBase('go')")
    p.wait_for_function("bgTimes.some(x=>x[0]==='go')")
    print('go',p.evaluate("bgTimes.find(x=>x[0]==='go')"),flush=True)
    p.evaluate("__newRun(0);__ctx.P.iT=999")
    p.wait_for_function("__ctx.mode==='battle' && __ctx.t>0")
    p.evaluate("__ctx.bag.gleaf=3;__ctx.onReturn()")
    p.wait_for_function("base.dataset.p==='res'")
    # 素材に切り替えた直後の連打は無視され、保護時間後のタップでは戻れる。
    delay=p.evaluate("Math.ceil(1000*Math.max(__tune.calmSec,__tune.mashGap))")
    p.wait_for_timeout(delay)
    assert p.evaluate("""()=>{
      document.querySelector('[data-a=reward]').click();
      const home=document.querySelector('.loot [data-a=home]');
      if(!home)return false;
      home.click();
      return base.dataset.p==='res';
    }""")
    p.wait_for_timeout(delay)
    p.locator('.loot [data-a=home]').click()
    p.wait_for_function("base.dataset.p==='home'")
    p.evaluate("__goBase('starter');__goBase('gear')")
    assert p.evaluate("titles.includes('gear')&&!titles.includes('res')&&!titles.includes('starter')"),p.evaluate("titles")
    p.set_viewport_size(dict(width=h,height=w))
    p.evaluate("__goBase('home')")
    p.wait_for_function("bgTimes.at(-1)[0]==='home'")
    p.set_viewport_size(dict(width=w,height=h))
    p.evaluate("__goBase('go')")
    p.wait_for_function("bgTimes.at(-1)[0]==='go'")
    assert not errors,errors
    p.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--web',action='store_true')
    ap.add_argument('--wide',action='store_true')
    a=ap.parse_args()
    srv=serve()
    try:
        with sync_playwright() as pw:
            b=launch(pw,a.web)
            try:
                url=f'http://127.0.0.1:{srv.server_port}/'
                check(b,url,a.wide)
                p=b.new_page()
                p.goto(url+'game/state.js')
                print('layers',p.evaluate(COMPARE),flush=True)
                print('OK')
            finally: b.close()
    finally: srv.shutdown()
