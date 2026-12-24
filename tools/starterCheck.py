"""初回選択から出撃・再起動・旧セーブの引継ぎ。通常URLで確認する。"""
from playwright.sync_api import sync_playwright
from shot import serve, OUT

WEAPONS = ['ironSword','amberBlade','shortBow','twinBlades','oakStaff','ironHammer']
KEY = 'world-reroll.save.v1'
SKILLS = ['shock','trail','mend','shell']

def check(br,name,url):
    errors=[]
    def new_player():
        # 武器ごとに保存領域を分ける。本体だけの削除は初期化ではなく復旧の対象。
        page=br.new_page(viewport={'width':390,'height':844},has_touch=True)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(90000)
        page.goto(url)
        page.wait_for_function('window.__boot')
        page.wait_for_selector('#base[data-p=starter]')
        return page
    page=new_player()
    page.wait_for_timeout(800)
    assert page.locator('[data-a=tryWeapon]').count()==6
    for i,(w,h) in enumerate([(390,844),(320,568),(768,1024),(844,390)]):
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(400)
        page.evaluate("""portrait=>{
          const b=document.querySelector('#base');
          if(b.scrollWidth>b.clientWidth+1 || (portrait&&b.scrollHeight>b.clientHeight+1))throw Error('overflow '+b.scrollHeight+'/'+b.clientHeight);
          for(const e of b.querySelectorAll('.firstGrid button,.firstGrid small,.firstPanel h1,.firstPanel p,.firstPanel .gold'))
            if(e.scrollWidth>e.clientWidth+1)throw Error(e.textContent);
        }""",h>w)
        if i<2: page.screenshot(path=str(OUT/f'starter-{name}-{w}.png'))
    page.set_viewport_size(dict(width=390,height=844))
    assert page.locator('[data-a=trySkill]').count()==4 and not page.locator('[data-a=trySkill]').first.is_visible()
    for wid in WEAPONS:
        page.locator(f'[data-id="{wid}"][data-a=tryWeapon]').tap()
        assert page.locator('[data-a=tryWeapon][aria-pressed=true]').get_attribute('data-id')==wid
        assert page.evaluate("""async id=>{
          const {stageInfo}=await import('./game/base.js');
          const {SAVE,unlock}=await import('./game/build.js');
          return stageInfo().gear.weapon===id && SAVE.gear.weapon==='ironSword' && SAVE.own[id] && !unlock(id)
        }""",wid)
    assert not page.evaluate("key=>localStorage.getItem(key)",KEY)
    page.reload()
    page.wait_for_selector('#base[data-p=starter]')
    for i,wid in enumerate(WEAPONS):
        if i:
            page.close()
            page=new_player()
        page.wait_for_timeout(600)
        page.locator(f'[data-a=tryWeapon][data-id="{wid}"]').tap()
        sk=SKILLS[i%4]
        page.evaluate("""()=>{const b=document.querySelector('[data-a=firstGo]');b.click();b.click()}""")   # 2度押しでは 出撃しない
        assert page.locator('#base[data-p=starter] [data-a=trySkill]').first.is_visible() and not page.evaluate("key=>localStorage.getItem(key)",KEY)
        if i==0:
            for (w,h) in [(390,844),(320,568),(768,1024),(844,390)]:
                page.set_viewport_size(dict(width=w,height=h)); page.wait_for_timeout(400)
                page.evaluate("""portrait=>{
                  const b=document.querySelector('#base');
                  if(b.scrollWidth>b.clientWidth+1 || (portrait&&b.scrollHeight>b.clientHeight+1))throw Error('overflow '+b.scrollHeight+'/'+b.clientHeight);
                  for(const e of b.querySelectorAll('.firstGrid.two button,.firstGrid.two small,[data-s=skill] h1,[data-s=skill] p,.firstBtns button'))
                    if(e.scrollWidth>e.clientWidth+1)throw Error(e.textContent);
                }""",h>w)
                if w<400: page.screenshot(path=str(OUT/f'starter-skill-{name}-{w}.png'))
            page.set_viewport_size(dict(width=390,height=844))
            page.locator('[data-a=firstBack]').tap(); assert page.locator('[data-a=tryWeapon]').first.is_visible()
            page.wait_for_timeout(500); page.locator('[data-a=firstGo]').tap()
        page.wait_for_timeout(500)
        page.locator(f'[data-a=trySkill][data-id="{sk}"]').tap()
        page.evaluate("""()=>{document.querySelector('[data-a=firstGo]').click();document.querySelector('#pauseBtn').click()}""")
        assert page.evaluate("""async ([sk,all])=>{
          const {SAVE:s}=await import('./game/build.js');
          return s.skills[0]===sk&&!s.skills[1]&&all.every(x=>!!s.own[x]===(x===sk))
        }""",[sk,SKILLS]),sk
        assert page.evaluate("""async id=>{
          const {ctx:c}=await import('./game/state.js');
          const {SAVE:s}=await import('./game/build.js');
          return c.mode==='battle'&&c.R.start===0&&c.B.weapon===id&&s.gear.weapon===id&&!Object.keys(s.mats).length&&c.P.look.startsWith(id+',')
        }""",wid),wid
        print(name,wid,'OK',flush=True)
    page.reload()
    page.wait_for_selector('#base[data-p=home]')
    data=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',KEY)
    assert data['gear']['weapon']==WEAPONS[-1] and all(data['own'][x] for x in WEAPONS)
    assert data['skills'][0]==SKILLS[1] and [x for x in SKILLS if data['own'].get(x)]==[SKILLS[1]],data['own']   # 読み直しても えらんだ 1つだけ
    assert all(data['own'].get(x) for x in ['sharp','quick','wall','swift'])
    page.wait_for_timeout(600)
    page.locator('.hb[data-p=gear]').tap()
    page.locator('[data-a=sel][data-k=weapon]').tap()
    for wid in WEAPONS:
        assert page.locator(f'[data-a=pick][data-id="{wid}"]:not(.lock)').count()==1
    page.locator('[data-a=pick][data-id=shortBow]').tap()
    page.locator('[data-a=equip][data-id=shortBow]').tap()
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k)).gear.weapon',KEY)=='shortBow'
    # 本体だけを失った場合は装備を含めて自動復旧し、初回選択に戻らない。
    equipped=page.evaluate('k=>JSON.parse(localStorage.getItem(k))',KEY)
    page.evaluate('k=>localStorage.removeItem(k)',KEY)
    page.reload()
    page.wait_for_selector('#base[data-p=home]')
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k))',KEY)==equipped
    print(name,'recovery OK',flush=True)
    data['gear']['weapon']='roundShield'
    data['own']['roundShield']=1
    data['mats']={'leaf':56}
    data['exp']=1037
    for wid in WEAPONS[1:]: del data['own'][wid]
    page.evaluate('([k,v])=>localStorage.setItem(k,JSON.stringify(v))',[KEY,data])
    page.reload()
    page.wait_for_selector('#base[data-p=home]')
    data['own'].update(dict.fromkeys(WEAPONS,1))
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k))',KEY)==data
    assert not errors,errors
    print(name,'migration OK',flush=True)
    br.close()

if __name__=='__main__':
    server=serve()
    OUT.mkdir(exist_ok=True)
    try:
        url=f'http://127.0.0.1:{server.server_port}/index.html'
        with sync_playwright() as pw:
            check(pw.webkit.launch(executable_path=pw.webkit.executable_path),'webkit',url)
            check(pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),'chromium',url)
    finally:
        server.shutdown()
