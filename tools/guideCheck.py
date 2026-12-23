"""図鑑の全模型、称号装着、戦闘記録、保存、見本の分離を確認。"""
from shot import serve
from playwright.sync_api import sync_playwright

DISCOVERY = """async phase => {
 const {GUIDE}=await import('/game/data/guide.js');
 const {beginGuideRun,recordFoe,finishGuideRun,recorded}=await import('/game/guideRecord.js');
 const $=s=>document.querySelector(s);
 const check=(v,m)=>{if(!v)throw Error(phase+' '+m);};
 if(phase==='full'){
   beginGuideRun();
   GUIDE.foes.forEach(e=>recordFoe(e.id));
   finishGuideRun(Object.fromEntries(GUIDE.mats.map(e=>[e.id,1])),true,1);
 }
 $('#openGuide').click();
 for(const [tab,rows] of Object.entries(GUIDE)){
   $('.gdTabs [data-tab='+tab+']').click();
   for(const [i,e] of rows.entries()){
     const row=$('.gdList').children[i], label=tab+' '+e.id;
     const found=recorded(tab,e.id)>0, hidden=!found && !!e.mystery;
     if(phase!=='mixed')check(found===(phase==='full'),label+' 記録');
     row.click();
     const detail=$('.gdDetail');
     check($('.gdPlace span').textContent===e.where.join('・'),label+' 場所');
     const source=GUIDE.foes.find(f=>f.id===e.source);
     const how=source && !recorded('foes',source.id) ? source.how : e.how;
     check($('.gdAbout').textContent.includes(how),label+' 条件');
     check(found ? $('.gdDetail p')?.textContent===e.text : !detail.innerHTML.includes(e.text),label+' 説明');
     check(!!row.querySelector('[data-art]')===!hidden && !!$('.gdArt canvas')===!hidden,label+' 模型');
     if(hidden){
       check(row.querySelector('.gdMystery') && $('.gdArt .gdMystery'),label+' ？');
       check(!row.innerHTML.includes(e.name) && !detail.innerHTML.includes(e.name),label+' 伏せ字');
       check(row.textContent.includes(e.where.join('・')) && detail.textContent.includes('未発見'),label+' 手がかり');
     } else check(row.textContent.includes(e.name) && $('.gdAbout h2').textContent===e.name,label+' 名前');
     if(phase==='mixed' && tab==='mats' && e.id==='starShard'){
       check(found && $('.gdAbout').textContent.includes('所持 0'),label+' 持ち帰れなかった素材');
     }
   }
 }
 $('.gdTabs [data-tab=titles]').click();
 if(phase==='empty')check(!$('.gdList').textContent.includes('大角イノシシ'),'称号からの先読み');
 $('.gdTabs [data-tab=foes]').click();
 if(phase==='mixed'){
   check(recorded('foes','bossBoar')===1 && !recorded('foes','bossFennec'),'初討伐と隣の未討伐');
   check(recorded('mats','prism') && !recorded('foes','prism'),'同じIDの素材と敵');
   const list=$('.gdList'), row=list.children[GUIDE.foes.findIndex(e=>e.id==='bossBoar')];
   row.scrollIntoView({block:'end'});
   row.click();
   check(row.getBoundingClientRect().bottom<=list.getBoundingClientRect().bottom+1,'説明で選択行が隠れた');
   row.nextElementSibling.click();
   await new Promise(requestAnimationFrame);
   check(!$('.gdArt canvas') && !row.nextElementSibling.querySelector('canvas'),'切替直後の未発見');
 }
}"""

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

def stable_grid(page):
    for w,h in [(320,568),(390,844),(844,390),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(300)
        count=page.evaluate("""()=>{
          const $=s=>document.querySelector(s), list=$('.gdList'), detail=$('.gdDetail');
          let count=0;
          for(const key of ['foes','mats','titles']){
            $('.gdTabs [data-tab='+key+']').click();
            if($('#fieldGuide').dataset.tab!==key)throw Error(key);
            list.scrollTop=120;
            const rect=el=>{
              const r=el.getBoundingClientRect();
              return [r.x,r.y,r.width,r.height]
            };
            const sizes=()=>JSON.stringify([rect(detail),rect(list),rect(list.firstElementChild),list.scrollTop]);
            const before=sizes();
            for(const b of list.children){
              b.click();
              if(before!==sizes() || detail.scrollLeft || detail.scrollTop ||
                detail.scrollWidth>detail.clientWidth+1 || list.clientHeight<60)
                throw Error(key+' '+b.dataset.index+' '+before+' → '+sizes());
              count++;
            }
          }
          return count
        }""")
        print('一覧固定',w,h,count,flush=True)
    page.set_viewport_size(dict(width=390,height=844))

def run(page, url):
    page.goto(url+'?dev=1')
    page.wait_for_function('window.__boot')
    page.evaluate(DISCOVERY,'empty')
    page.evaluate(CHECK)
    page.wait_for_selector('#homeTitle:not([hidden])')
    page.evaluate("""async()=>{
      const {spawnFoe,hitFoe}=await import('/game/enemies.js');
      __newRun(); __step(1);
      if(!document.getElementById('battleTitle').hidden) throw Error('冒険の 間は 称号を 出さない');
      const p=__ctx.P.pos;
      hitFoe(spawnFoe('bossBoar','grass',p.x,p.z-2),1e6,0,0,'atk');
      __ctx.bag.starShard=1; __ctx.bag.prism=1; __goBase('res');
      document.querySelector('[data-prizes]').click();
      document.querySelector('.gdList [data-index="7"]').click();
      document.querySelector('[data-wear]').click();
    }""")
    page.reload()
    page.wait_for_function('window.__boot')
    assert page.locator('#homeTitle').text_content()=='猪突猛進'
    page.evaluate(DISCOVERY,'mixed')
    stored=page.evaluate("localStorage.getItem('world-reroll.guide.v1')")
    page.goto(url+'?scene=home')
    page.wait_for_function('window.__boot')
    assert page.locator('#homeTitle').is_hidden()
    page.evaluate(DISCOVERY,'full')
    stable_grid(page)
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
            print('OK 未発見・一部発見・全発見・全模型・称号・戦闘・再読込・見本分離')
            b.close()
    finally:
        s.shutdown()
