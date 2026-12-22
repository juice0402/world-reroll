"""ローカルWranglerで2人の合流・称号・出入りを点検。--webkit でWebKit。"""

from playwright.sync_api import sync_playwright
from shot import OUT
import sys

BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:8799')

def open_page(br, errors, tag):
    cx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    page = cx.new_page(); page.set_default_timeout(60000)
    page.on('pageerror', lambda e: errors.append(tag + ': ' + str(e)))
    page.goto(BASE + '/?dev=1&net=1'); page.wait_for_function('window.__boot'); page.wait_for_timeout(600)
    page.click('[data-a=nav][data-p=go]'); page.click('[data-a=nav][data-p=pair]')
    return page

def shot(p,name):
    if '--shot' in sys.argv:
        OUT.mkdir(exist_ok=True,parents=True)
        p.screenshot(path=str(OUT/('island-'+name+'.png')))

def fits(p):
    p.wait_for_timeout(550)
    p.evaluate("""()=>{
      const b=document.querySelector('#base'), r=[...document.querySelectorAll('.pseat')].map(e=>e.getBoundingClientRect());
      if(b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth+1)throw Error('overflow '+innerWidth);
      if(r.some(e=>e.left<0||e.right>innerWidth||e.top<document.querySelector('.bh').getBoundingClientRect().bottom)
        || (r.length===2 && r[0].right>r[1].left)) throw Error('札 '+JSON.stringify(r));
    }""")

def check(br):
    errors=[]
    a,b=[open_page(br,errors,k) for k in 'AB']
    assert a.evaluate("async()=>(await import('/game/guideRecord.js')).wear('rookie')")
    b.evaluate("__SAVE.body='pink'")
    a.click('[data-a=pairMake]'); a.wait_for_selector('.pbig')
    code=a.inner_text('.pbig').strip()
    assert a.locator('.pseat').count()==1
    fits(a);shot(a,'wait')
    b.fill('#pcode',code); b.click('[data-a=pairJoin]')
    a.wait_for_selector('.together')
    a.wait_for_function("()=>{const g=__base3d.scene.getObjectByName('pairVisitor');return g?.visible&&g.position.y>0}")
    shot(a,'hop')
    for p in [a,b]:
        p.wait_for_function("()=>{const g=__base3d.scene.getObjectByName('pairVisitor');return g?.visible&&g.position.y===0&&g.position.x<.7&&document.querySelector('.pseat:nth-child(2)').style.opacity==='1'}")
        assert p.inner_text('.reunion strong')=='旅のはじまり'
        assert p.locator('.pseat.on').count()==2
        assert p.locator('.pqr').count()==0
        fits(p)
    shot(a,'host');shot(b,'guest')
    print('OK 合流と称号')
    assert b.evaluate("async()=>(await import('/game/guideRecord.js')).wear('rookie')")
    a.wait_for_selector('.pseat:nth-child(2) strong')
    for w,h in [(320,568),(375,667),(768,1024)]:
        a.set_viewport_size(dict(width=w,height=h))
        a.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))');fits(a);shot(a,str(w))
    print('OK 称号変更・画面幅')
    b.click('.bh [data-a=back]');a.wait_for_selector('[data-a=pairGo].off')
    assert a.locator('.pseat.on').count()==2
    b.click('[data-a=nav][data-p=pair]');a.wait_for_selector('[data-a=pairGo]:not(.off)')
    b.click('[data-a=pairLeave]');a.wait_for_selector('.pqr')
    a.wait_for_function("!__base3d.scene.getObjectByName('pairVisitor').visible")
    assert a.locator('.pseat').count()==1
    a.set_viewport_size(dict(width=320,height=568));a.wait_for_timeout(500);shot(a,'small');fits(a)
    assert not errors,errors
    print('OK 準備中・退室・QR復帰')

with sync_playwright() as pw:
    br=pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    try: check(br)
    finally: br.close()
