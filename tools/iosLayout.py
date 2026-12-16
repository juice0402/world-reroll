"""実際の文字の折返し・ボタンの欠け・端の余白を、複数の画面で記録する。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve, OUT

CHECK="""async()=>{
 const {UI,render}=await import('./game/base.js'),{SHOP_LOOK}=await import('./game/data/shops.js');
 const issues=new Set(), pages=[], $=s=>document.querySelector(s);
 function inspect(name,root){
   pages.push(name);
   for(const a of root.getAnimations({subtree:true}))if(a.effect.getTiming().iterations!==Infinity)a.finish();
   const note=(el,why)=>issues.add([name,el.className||el.id||el.tagName,why,el.textContent.trim().slice(0,18)].join(' '));
   if(name==='home'){
     const a=$('#openGuide').getBoundingClientRect(),b=$('.ico.tr').getBoundingClientRect();
     if(Math.abs(a.top-b.top)>.2||a.right>b.left)issues.add('ホーム左右の高さ');
   }
   for(const el of root.querySelectorAll('button,b,span,small,h1,h2,em,i,#bTitle,.tpath')){
     if(el.matches(".rsPanel .big3 b") && (!el.offsetWidth || !el.offsetHeight || !el.innerText.trim()))note(el,"成績が見えない");
     if(!el.offsetWidth||!el.textContent.trim()) continue;
     const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
     if(el.matches('button') && !el.closest('.wtabs,.arow,.scroll,.gdList,.tierRows') && (r.left<-.5||r.right>innerWidth+.5))note(el,'横');
     if(el.childElementCount)continue;
     const range=document.createRange();range.selectNodeContents(el);
     const rects=range.getClientRects();
     // 長い称号は折り返して全件を見せる。末尾一文字だけの行を検出。
     if(el.closest('[data-prizes]') && rects.length>1){
       if(rects[rects.length-1].width<=parseFloat(cs.fontSize)*1.4)note(el,'称号末尾');
       continue;
     }
     if(el.scrollWidth>el.clientWidth+2 && cs.overflowX!=='auto' && cs.textOverflow!=='ellipsis')note(el,'幅');
     if(rects.length>1 && !el.matches('.st,.say,.desc') &&
        (el.matches('button,b,#bTitle,.tpath') || (el.closest('button') && rects[rects.length-1].width<=parseFloat(cs.fontSize)*1.4)))note(el,'改行');
   }
 }
 const page=(name,patch={})=>{Object.assign(UI,{page:name},patch);render();inspect(name==='shop'?UI.shop:name,$('#base'))};
 for(const name of ['res','go','diff','gear','chg','det','cus','tree','set'])page(name,{slot:'weapon',pick:__SAVE.gear.weapon});
 for(const shop of Object.keys(SHOP_LOOK))page('shop',{shop,spick:null,tab:0});
 page('home');$('#openGuide').click();
 for(const key of ['foes','mats','titles']){
   $('[data-tab='+key+']').click();inspect(key,$('#fieldGuide'));
 }
 $('[data-close]').click();
 return [pages.length,[...issues]];
}"""

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as p:
        web='--chrome' not in sys.argv
        b=p.webkit.launch(executable_path=p.webkit.executable_path) if web else p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page(is_mobile=True,has_touch=True,viewport={'width':390,'height':844})
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1')
        pg.wait_for_function('window.__boot && window.__ctx',timeout=90000)
        pg.add_style_tag(content='*,*:before,*:after{animation:none!important;transition:none!important}#tuneBtn,#devInfo{display:none!important}')
        pg.evaluate("""async()=>{
          __newRun();__ctx.paused=true;__ctx.bag={leaf:12,starShard:4};__ctx.R.roll=11;__ctx.kills=__ctx.REP.kills=326;
          (await import('/game/guideRecord.js')).recordFoe('lantern');__ctx.onReturn();
        }""")
        for w,h in [(320,568),(390,844),(844,390),(568,320),(430,932),(768,1024),(1180,820)]:
            pg.set_viewport_size({'width':w,'height':h})
            n,issues=pg.evaluate(CHECK)
            print(w,n,len(issues),issues,flush=True)
            assert n==17 and not issues,(w,issues)
        assert not errors,errors
        b.close()
    srv.shutdown()
