"""起動・背景キャッシュ・繰り返し出撃の検査。python3 tools/quickPlay.py [--web]"""
from playwright.sync_api import sync_playwright
from soloField import launch
from shot import serve
import sys

PROBE = """async () => {
  const {backdrop}=await import('./game/backdrop.js');
  const {F}=await import('./game/field.js');
  const {iconURL}=await import('./game/icons.js');
  const check=(ok,label)=>{if(!ok)throw Error(label)};
  const hash=cv=>{
    const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
    let h=0;
    for(const b of a)h=Math.imul(h^b,16777619);
    return (h>>>0).toString(16);
  };
  const bg={},times={};
  for(const level of ['morning','soft','dusk','deep']){
    const start=performance.now(), t=backdrop(innerWidth,innerHeight,level);
    times[level]=Math.round(performance.now()-start);
    check(t===backdrop(innerWidth,innerHeight,level),'cache '+level);
    bg[level]=hash(t.image);
  }
  const {still}=await import('./game/iconFiles.js');
  const icons=Object.keys(still);
  for(const id of ['ironSword','shortBow','oakStaff','ironHammer','leaf','frost','gleaf','world:home'])check(icons.includes(id),id);
  await Promise.all(icons.map(async id=>{
    const url=iconURL(id), im=new Image();
    check(url.endsWith('/assets/icons/'+still[id])&&url===iconURL(id),'icon '+id);
    im.src=url;await im.decode();
    check(im.naturalWidth===160&&im.naturalHeight===160,id);
  }));
  const iconCount=icons.length;
  const fields=[];
  for(let i=0;i<3;i++){
    const start=performance.now();
    __newRun(0);
    const ms=Math.round(performance.now()-start);
    check(F.sides.every(s=>s.im.visible||s.st?.visible)&&__ctx.mode==='battle','field');
    // 地形のまとめは出撃後にこまをまたいで作る。
    for(let n=0;n<3000&&F.sides.some(s=>!s.st?.visible);n++)__step(1);
    check(F.sides.every(s=>s.st?.visible&&!s.im.visible),'field merged');
    const scratch=F.sides.filter(s=>s.G).length;
    check(!scratch,"ground workspace");
    __step(3);
    __ctx.onReturn();
    const left=F.sides.filter(Boolean).length;
    check(!left&&__ctx.mode==='base'&&__SAVE.last.ok,'return');
    fields.push({ms,scratch,left});
  }
  return {bg,times,iconCount,fields};
}"""

def run():
    server=serve()
    try:
        with sync_playwright() as pw:
            browser=launch(pw,'--web' in sys.argv)
            for query in ['', '?warm=1', '?dev=1', '?scene=pose']:
                page=browser.new_page(viewport=dict(width=390,height=844))
                if not query:
                    # 空き時間がない場合。準備を1回だけ行った直後に出撃。
                    page.add_init_script("window.requestIdleCallback=fn=>window.nextPrep=fn")
                if query=='?warm=1':
                    page.add_init_script("window.requestIdleCallback=undefined")
                errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.on('requestfailed',lambda req:errors.append(req.url))
                page.goto(f'http://127.0.0.1:{server.server_port}/index.html{query}',timeout=90000)
                page.wait_for_function('window.__boot',timeout=90000)
                page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(1))))')
                files=page.evaluate("performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname)")
                print(query or '初回',round(page.evaluate('__boot')),'ms',sum(f.endswith('.js') for f in files),'JS',flush=True)
                if query in ('','?warm=1'):
                    assert not {'/game/gallery.js','/game/scenes.js'}.intersection(files)
                    page.evaluate('''async ()=>{
                      window.c=(await import('./game/state.js')).ctx;
                      if(window.nextPrep)nextPrep();
                    }''')
                    if query:
                        page.wait_for_function('window.c.P')
                    else:
                        assert page.evaluate('!c.P')
                    page.wait_for_timeout(500)
                    page.evaluate("document.querySelector('[data-a=firstGo]').click()")
                    assert page.locator('[data-a=trySkill]').first.is_visible()
                    page.wait_for_timeout(500)
                    assert page.evaluate('''()=>{
                      document.querySelector('[data-a=firstGo]').click();
                      document.getElementById('pauseBtn').click();
                      const count=c.scene.children.length;
                      if(window.nextPrep)nextPrep();
                      return c.mode==='battle' && c.P.hp>0 && c.paused && count===c.scene.children.length;
                    }''')
                if query=='?scene=pose':
                    assert page.evaluate("!document.getElementById('gal').hidden")
                if query=='?dev=1':
                    print(page.evaluate(PROBE),flush=True)
                assert not errors,errors
                page.close()
            browser.close()
    finally:
        server.shutdown()

if __name__=='__main__':
    run()
