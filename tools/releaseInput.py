"""押してから離す間の通信と複数指、停止した画面の設定を通常の画面で検査。"""
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

def check(br,url):
    page=br.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(90000)
    page.goto(url)
    page.wait_for_function('window.__boot', timeout=90000)
    js=page.evaluate
    js("""async()=>{
      window.baseUI=await import('./game/base.js')
      window.c=__ctx
      c.stage.renderer.setPixelRatio(.35)
      baseUI.showBase('home')
    }""")
    checks={}
    for w,h in [(390,844),(320,568),(844,390),(820,1180)]:
        page.set_viewport_size(dict(width=w,height=h))
        checks[f'guide-{w}']=js("""()=>['openGuide','tuneBtn'].every(id=>{
          const b=document.getElementById(id), r=b.getBoundingClientRect()
          return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })""")
    page.set_viewport_size(dict(width=390,height=844))
    other=br.new_page(viewport={'width':390,'height':844},has_touch=True)
    other.on('pageerror',lambda e:errors.append(str(e)))
    other.goto(url)
    other.wait_for_function('window.__boot',timeout=90000)
    js("baseUI.showBase('pair')")
    page.wait_for_timeout(600)
    page.eval_on_selector('[data-a=pairMake]','e=>e.click()')
    page.wait_for_selector('.pbig')
    other.evaluate("""async code=>{
      (await import('./game/base.js')).showBase('pair')
      __link.join(code)
    }""",page.inner_text('.pbig'))
    page.wait_for_selector('[data-a=pairGo]:not(.off)')
    js('window.sent=0;__link.go=()=>sent++')  # 通信の直前で出撃回数を数える
    button=page.locator('[data-a=pairGo]')
    button.wait_for()
    page.wait_for_timeout(550)
    for ready in [True,False]:
        button.click(trial=True)
        r=button.bounding_box()
        page.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2)
        page.mouse.down()
        js("""ready=>{
          sent=0
          __link.mate().ready=ready
          for(let i=0;i<5;i++) __link.onChange(__link.s)
        }""",ready)
        page.mouse.up()
        if ready:
            checks['shine']=button.locator('.sweep').count()<=1
        checks[f'go-{ready}']=js('sent')==int(ready)
    print('room',checks,flush=True)
    other.evaluate('__link.leave()')
    other.close()
    js('__link.leave()')
    page.reload()
    page.wait_for_function('window.__boot',timeout=90000)
    js("""async()=>{
      window.c=__ctx
      c.stage.renderer.setPixelRatio(.35)
      __newRun()
      c.paused=true
      c.R.gauge=1
      __step(90)
      window.votes=[]
      c.onPick=id=>votes.push(id)
    }""")
    page.wait_for_timeout(400)
    pts=js("""()=>[...document.querySelectorAll('#signs .sign:enabled')].map((e,id)=>{
      const r=e.getBoundingClientRect()
      return {id,x:r.x+r.width/2,y:r.y+r.height/2}
    })""")
    assert len(pts)==3,pts
    ground={'id':4,'x':180,'y':650}
    session=page.context.new_cdp_session(page)
    def event(t,points):
        session.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':points})
    for i,(first,other) in enumerate([(pts[0],ground),(pts[1],pts[2]),(ground,pts[2])]):
        js('votes.length=0')
        event('Start',[first])
        event('Start',[first,other])
        event('End',[])
        checks[f'vote-{i}']=js('i=>votes.length===1 && votes[0]===c.R.cands[i]',i)
    js('votes.length=0')
    event('Start',pts[:1])
    event('Cancel',[])
    event('Start',[ground])
    event('Start',[ground,dict(ground,id=5,x=230)])
    event('End',[])
    checks['cancel']=js('votes.length===0')
    session.detach()
    print('vote',checks,flush=True)
    js("""async()=>{
      window.nums=await import('./game/dmgNum.js')
      nums.addNum({x:0,y:1,z:0,d:{}},88,true,true)
      c.paused=false
      document.getElementById('pauseBtn').click()
      document.getElementById('pSet').click()
    }""")
    assert js("nums.numCount()>0 && c.R.phase==='warn'")
    page.wait_for_timeout(550)
    page.locator('#pause [data-k=num][data-v="0"]').click()
    checks['numbers']=js('nums.numCount()===0 && __SAVE.opt.num===0')
    print(checks,errors,flush=True)
    assert all(checks.values()) and not errors,(checks,errors)
    page.close()

if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            br=launch(pw,False)
            check(br,f'http://127.0.0.1:{server.server_port}/index.html?dev=1&api=http://127.0.0.1:8799')
            br.close()
    finally:
        server.shutdown()
