"""店や装備を初めて開いた時、静止画を同期変換せず、同じ絵を再利用できるか確認。"""
from iconFlow import PROBE
from playwright.sync_api import sync_playwright
from shot import serve, OUT
from soloField import launch

def test(b,scene):
    p=b.new_page(viewport={'width':390,'height':844})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script('('+PROBE+')()')
    p.goto(f'http://127.0.0.1:{srv.server_port}/?scene={scene}&dev=1')
    p.wait_for_function('window.__boot')
    if scene == "res":
        p.locator("[data-a=reward]").click()
    ready="""()=>!document.querySelector('img[data-still]')&&
      [...document.querySelectorAll('#base img.ic')].every(i=>i.naturalWidth)"""
    p.wait_for_function(ready)
    data=p.evaluate("""async()=>{
      const nodes=()=>[...document.querySelectorAll('#base img.ic')].map(i=>i.src);
      const first=nodes();
      const {render}=await import('/game/base.js');
      render();render();
      return [first.length,first.filter(s=>s.startsWith('blob:')).length,JSON.stringify(first)===JSON.stringify(nodes()),reads];
    }""")
    print(scene,data,flush=True)
    assert data[0] and data[2] and not data[3] and not errors,errors
    p.wait_for_function(ready)
    p.screenshot(path=str(OUT/f'icons-{scene}.png'))
    p.close()

if __name__=='__main__':
    srv=serve()
    OUT.mkdir(exist_ok=True)
    try:
        with sync_playwright() as pw:
            b=launch(pw,False)
            for scene in ['smith','tree','scholar','jeweler','master','res']:
                test(b,scene)
            b.close()
    finally:
        srv.shutdown()
