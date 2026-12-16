"""図鑑の全模型、称号装着、戦闘記録、保存、見本の分離を確認。"""
from shot import serve
from playwright.sync_api import sync_playwright

CHECK = """async () => {
 const {GUIDE}=await import('/game/data/guide.js');
 const {thumbnail,inspect,stopArt,updateArt}=await import('/game/guideArt.js');
 const {equipped}=await import('/game/guideRecord.js');
 const $=s=>document.querySelector(s);
 const check=(v,m)=>{if(!v)throw Error(m);};
 const cv=document.createElement('canvas');
 const clipped=[];
 for(const row of [...GUIDE.foes,...GUIDE.mats]){
   inspect(row,cv,false);
   for(const dt of [0,1.43,2.86]){
     updateArt(dt);
     const a=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
     let n=0,edge=0;
     for(let i=3;i<a.length;i+=4) if(a[i]>64){
       const j=i>>2, x=j%cv.width, y=Math.floor(j/cv.width); n++;
       if(!x || !y || x===cv.width-1 || y===cv.height-1) edge++;
     }
     check(n>50,row.name+' 空');
     if(edge>0)clipped.push([row.name,edge]);
   }
   stopArt(); thumbnail(row);
 }
 console.log('端に接する模型',JSON.stringify(clipped));
 check(!clipped.length,'見切れ '+JSON.stringify(clipped));
 $('.gdTabs [data-tab=titles]').click();
 $('.gdList [data-index="1"]').click();
 check($('[data-wear]').disabled,'未達成の称号');
 $('.gdList [data-index="0"]').click();
 $('[data-wear]').click();
 check(equipped()==='rookie','装着');
 $('[data-close]').click();
}"""

def run(page, url):
    page.goto(url+'?dev=1')
    page.wait_for_function('window.__boot')
    page.evaluate("document.querySelector('#openGuide').click()")
    page.evaluate(CHECK)
    page.wait_for_selector('#homeTitle:not([hidden])')
    page.evaluate("""async()=>{
      const {spawnFoe,hitFoe}=await import('/game/enemies.js');
      __newRun(); __step(1);
      if(document.getElementById('battleTitle').textContent!=='旅のはじまり') throw Error('頭上');
      const p=__ctx.P.pos;
      hitFoe(spawnFoe('bossBoar','grass',p.x,p.z-2),1e6,0,0,'atk');
      __ctx.bag.starShard=1; __goBase('res');
      document.querySelector('[data-prizes]').click();
      document.querySelector('.gdList [data-index="7"]').click();
      document.querySelector('[data-wear]').click();
    }""")
    page.reload()
    page.wait_for_function('window.__boot')
    assert page.locator('#homeTitle').text_content()=='猪突猛進'
    stored=page.evaluate("localStorage.getItem('world-reroll.guide.v1')")
    page.goto(url+'?scene=home')
    page.wait_for_function('window.__boot')
    assert page.locator('#homeTitle').is_hidden()
    assert stored==page.evaluate("localStorage.getItem('world-reroll.guide.v1')")

if __name__ == '__main__':
    s=serve()
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            p=b.new_page(viewport={'width':390,'height':844})
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('console',lambda m:print(m.text) if m.type=='log' else None)
            run(p,f'http://127.0.0.1:{s.server_port}/index.html')
            assert not errors,errors
            print('OK 全模型・称号・戦闘・再読込・見本分離')
            b.close()
    finally:
        s.shutdown()
