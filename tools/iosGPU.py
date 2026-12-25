"""横向きの左右余白と描画コンテキストの消失・復旧。"""
from playwright.sync_api import sync_playwright
from shot import serve
srv=serve()
with sync_playwright() as p:
 b=p.webkit.launch(executable_path=p.webkit.executable_path)
 pg=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1')
 pg.wait_for_function('window.__ctx && window.__boot',timeout=90000)
 pg.add_style_tag(content=':root{--inL:59px;--inR:59px;--inB:21px}#devInfo,#tuneBtn{display:none!important}')
 pg.wait_for_timeout(1000)
 # 低速環境でも入場アニメーション中の座標を測らない。
 pg.evaluate("()=>Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished))")
 home=pg.evaluate("""()=>{
 const r=s=>document.querySelector(s).getBoundingClientRect();
 return [r('#openGuide').left,innerWidth-r('.ico.tr').right,r('#openGuide').top-r('.ico.tr').top];
 }""")
 assert home==[67,67,0],home
 pg.evaluate('__newRun()')
 pg.wait_for_timeout(600)
 battle=pg.evaluate("""()=>{
 const r=s=>document.querySelector(s).getBoundingClientRect();
 window.ext=__ctx.stage.renderer.getContext().getExtension('WEBGL_lose_context');
 return [innerWidth-r('#pauseBtn').right,innerWidth-r('#tgtBtn').right,r('#stick').top,!!ext]
 }""")
 assert battle[:2]==[73,73] and battle[2]>195,battle
 if pg.evaluate('!!ext'):
  pg.evaluate("ext.loseContext()")
  pg.wait_for_function('__ctx.paused',timeout=15000)
  # 画面だけ先に復帰。描画が戻るまで再開タップを受け付けない。
  assert pg.evaluate('''()=>{
    window.dispatchEvent(new Event('pagehide'));
    window.dispatchEvent(new Event('pageshow'));
    pGo.click();
    return __ctx.paused;
  }''')
  pg.wait_for_timeout(600)
  pg.evaluate('ext.restoreContext()')
  pg.wait_for_function('!__ctx.stage.renderer.getContext().isContextLost()',timeout=20000)
  assert pg.evaluate('__ctx.paused')
  pg.evaluate('window.oldT=__ctx.t;pGo.click()')
  pg.wait_for_function('__ctx.t>oldT',timeout=30000)
  print('restored',flush=True)
 else:
  print('WEBGL_lose_context 非対応・復旧検査を省略')
 assert not errors,errors
 b.close()
srv.shutdown()
