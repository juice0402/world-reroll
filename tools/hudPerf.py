"""同じ120更新でHUDの属性変更と強制レイアウトを比較。実機fpsとは別。"""
from playwright.sync_api import sync_playwright
from shot import serve
import sys

PROBE="""async () => {
  const {updHud}=await import('/game/hud.js');
  const c=__ctx, r=c.R;
  c.paused=true;
  const bar=document.querySelector('#gauge .bar'), dot=document.querySelector('#gDot');
  const tick=i=>{r.gauge=i/120;updHud(1/60)};
  tick(0);
  const box=bar.getBoundingClientRect();
  const obs=new MutationObserver(()=>{});
  for(const id of ['gauge','gDot','gFill','bossBar','guide','hpb','battleTitle','portalArrow','partner','charged']){
    const el=document.getElementById(id);
    obs.observe(el,{attributes:true});
  }
  function measure(moving){
    for(let i=1;i<=120;i++){
      tick(moving?i:120);
      // 同じ描画境界で毎回位置を検査。移動中と満タン静止中を分離する。
      const d=dot.getBoundingClientRect(), anchor=d.width>20?d.left:d.left+d.width/2;
      if(Math.abs(anchor-box.left-box.width*r.gauge)>1) throw Error('gauge '+i);
    }
    return obs.takeRecords().length;
  }
  const moving=measure(true), idle=measure(false);
  obs.disconnect();
  return {moving,idle};
}"""
def check(br,webkit):
    p=br.new_page(viewport={'width':1590,'height':983},device_scale_factor=2)
    p.goto(f'http://127.0.0.1:{server.server_address[1]}/?dev=1&scene=start')
    p.wait_for_function('window.__boot')
    p.evaluate('window.requestAnimationFrame=()=>0')
    if not webkit:
        cd=p.context.new_cdp_session(p)
        cd.send('Performance.enable')
        def layouts():
            return next(x['value'] for x in cd.send('Performance.getMetrics')['metrics'] if x['name']=='LayoutCount')
    for w,h in [(1590,983),(390,844)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(200)
        p.evaluate(PROBE)
        before=0 if webkit else layouts()
        counts=p.evaluate(PROBE)
        if not webkit: counts['layouts']=layouts()-before
        print(w,counts,flush=True)
    br.close()
if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            wk='--webkit' in sys.argv
            check(pw.webkit.launch(executable_path=pw.webkit.executable_path) if wk else
                  pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),wk)
    finally:
        server.shutdown()
