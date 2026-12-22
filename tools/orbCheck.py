"""水晶の単体比較。60Hzの入力で待機、長押し、向き変更、指を離した後を確認。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

PROBE="""async baseline => {
  const {mountOrb,drawOrb}=await import('./game/orb.js');
  const el=document.querySelector('#stick');
  mountOrb(el);
  const cv=el.querySelector('.orb'),g=cv.getContext('2d');
  const counts={};
  for(const name of ['clearRect','lineTo','createRadialGradient','stroke']){
    const original=g[name];
    g[name]=function(...args){
      counts[name]=(counts[name]||0)+1;
      return original.apply(this,args);
    };
  }
  const idle={on:false,x:0,y:0,k:0}, held={on:true,x:.8,y:-.6,k:1};
  function run(st,n=60,r=72,a=.55){
    for(const k in counts) counts[k]=0;
    for(let i=0;i<n;i++) drawOrb(1/60,st,r,a);
    return {...counts};
  }
  run(idle,120);
  const rest=run(idle), press=run(held,1), moving=run(held);
  const turn=run({...held,x:-.8},1),release=run(idle,1);
  run(idle,120);
  const settled=run(idle), before=cv.width;
  run(idle,1,72,.35);
  if(+cv.style.opacity!==.35 && baseline) run(idle,1,72,.35);
  if(+cv.style.opacity!==.35) throw Error('opacity');
  run(idle,1,50);
  if(cv.width>=before || !g.getImageData(0,0,cv.width,cv.height).data.some(x=>x)) throw Error('resize');
  el.classList.add('on');
  el.style.setProperty('--k','1');
  el.firstElementChild.style.transform='translate(70px,-52px)';
  run(held,60);
  const animations=['::before','::after'].map(p=>getComputedStyle(el.firstElementChild,p).animationName);
  return {rest,press,moving,turn,release,settled,animations};
}"""

if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            browser=launch(pw,'--web' in sys.argv)
            page=browser.new_page(viewport={'width':320,'height':300},device_scale_factor=2)
            page.route('**/probe.html',lambda r:r.fulfill(content_type='text/html',body=
                '<link rel="stylesheet" href="game/style.css"><div id="stick"><i></i></div>'))
            page.goto(f'http://127.0.0.1:{server.server_port}/probe.html')
            result=page.evaluate(PROBE,'--baseline' in sys.argv)
            print(result,flush=True)
            if '--shot' in sys.argv: page.screenshot(path='orb-test.png')
            assert all(result[key]['clearRect']==1 for key in ['press','turn','release'])
            assert result['moving']['clearRect']==30
            if '--baseline' not in sys.argv:
                assert not result['rest']['clearRect'] and not result['settled']['clearRect']
                assert result['moving']['createRadialGradient']==0
                assert result['animations']==['none','none']
            browser.close()
    finally:
        server.shutdown()
