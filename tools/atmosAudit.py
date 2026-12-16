"""表情の切替と、各画面の横並びの文字位置を検査する。"""
from shot import serve
from playwright.sync_api import sync_playwright

FACE = """async()=>{
 const {buildPenguin,dress}=await import('/game/penguin.js');
 const {posePenguin}=await import('/game/poses.js');
 const {PENGUIN:P,ARMOR_LOOK}=await import('/game/data/models.js');
 const {T}=await import('/engine/core.js');
 const pg=buildPenguin(false),v=P.v,expected=P.eye.c.length*P.eye.r.length*2;
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const cells=g=>g.children.filter(m=>m.scale.x===v && m.scale.y===v && m.scale.z===v);
 const ref=cells(pg.eyes.open).map(m=>m.position);
 for(const [name,g] of Object.entries(pg.eyes).filter(([n])=>n!=='beak')){   // beak は くちばしの 部品（目では ない）
   const boxes=cells(g);
   check(boxes.length===expected,name+' 目の箱数');
   boxes.forEach((m,i)=>{
     check(m.position.equals(ref[i]),name+' 目の位置');
     check((m.material.color.r<.1)===(name==='open'),name+' 側面の色');
   });
 }
 const M=new T.Matrix4(),pos=new T.Vector3();
 for(const armor of Object.keys(ARMOR_LOOK)){
   dress(pg,{...__SAVE.gear,armor});
   const im=pg.skin.children.find(m=>m.isInstancedMesh);
   for(let i=0;i<im.count;i++){
     im.getMatrixAt(i,M);pos.setFromMatrixPosition(M);
     check(!ref.some(p=>p.distanceToSquared(pos)<1e-10),armor+' 目の重複');
   }
 }
 const sample=s=>{
   posePenguin(pg,{t:.55,...s});
   const visible=Object.keys(pg.eyes).filter(k=>k!=='beak' && pg.eyes[k].visible);
   check(visible.length===1,'表情の重複');return visible[0];
 };
 for(const [s,k] of [[{},'open'],[{pose:'cheer'},'shut'],[{hurt:1},'squint'],[{down:1},'shut'],
   [{pose:'getup',k:.6},'blink'],[{pose:'getup',k:1},'open']])check(sample(s)===k,JSON.stringify(s));
 for(const pose of ['','sit','cheer']){
   const states=new Set();
   for(let i=0;i<260;i++)states.add(sample({pose,t:i*.05,dt:.05,hold:!pose}));
   check(states.has('open') && states.has(pose==='cheer'?'shut':'blink'),'表情 '+pose);
 }
 return [expected,Object.keys(ARMOR_LOOK).length];
}"""

UI = """async()=>{
 const {UI,render}=await import('/game/base.js');
 const {SHOP_LOOK}=await import('/game/data/shops.js');
 const out=new Set(),pages=[], $=s=>document.querySelector(s);
 function scan(page,root){
   for(const anim of root.getAnimations({subtree:true}))if(anim.effect.getTiming().iterations!==Infinity)anim.finish();
   if(page==='res'){
     const row=root.querySelector('.rsPrizes');
     const base=tag=>{
       const mark=document.createElement('span');mark.style.display='inline-block';
       row.querySelector(tag).prepend(mark);const y=mark.getBoundingClientRect().top;mark.remove();return y;
     };
     if(Math.abs(base('b')-base('small'))>.1)out.add('称号の高さ');
     for(const child of row.children)if(child.getBoundingClientRect().right>row.getBoundingClientRect().right)out.add('称号の右端');
   }
   pages.push(page);
   if(root.scrollWidth>innerWidth+1)out.add(page+' 画面幅 '+root.scrollWidth);
   for(const el of root.querySelectorAll('*')){
     if(!el.offsetWidth)continue;
     const cs=getComputedStyle(el),id=el.className||el.id||el.tagName;
     if(el.matches('.nd,.hb,.hb span,.tpath,.rsPrizes,.gdList button')){
       const r=el.getBoundingClientRect();
       if(r.left<0||r.right>innerWidth+.1||el.scrollWidth>el.clientWidth+2 && !el.matches('.nd,.rsPrizes'))
         out.add(page+' はみだし '+id+' '+el.textContent.slice(0,12));
     }
     if(el.scrollWidth>el.clientWidth+2 && cs.overflowX==='hidden' && el.childElementCount===0)
       out.add(page+' 切れ候補 '+id+' '+el.textContent.slice(0,14));
     if(!cs.display.includes('flex')||cs.flexDirection!=='row')continue;
     const rows=[];
     for(const icon of el.querySelectorAll(':scope > .gdGem,:scope > [data-close],:scope > svg.gy')){
       if(!icon.getBoundingClientRect().width||cs.alignItems!=='center')continue;
       const mid=e=>{const r=e.getBoundingClientRect();return (r.top+r.bottom)/2};
       if(Math.abs(mid(el)-mid(icon))>1)out.add(page+' アイコン '+id);
     }
     for(const e of el.children){
       if(getComputedStyle(e).fontSize==="0px"||!e.offsetWidth||e.children.length||!e.textContent.trim()||getComputedStyle(e).position==='absolute')continue;
       const range=document.createRange();range.selectNodeContents(e);
       const rects=range.getClientRects();if(rects.length!==1)continue;
       const r=rects[0],y=(r.top+r.bottom)/2;
       for(const [other,h] of rows){
         const dy=Math.abs(h-y);
         if(dy>.45 && dy<6 && cs.alignItems!=='baseline')out.add(page+' '+id+' '+other+' / '+e.textContent.slice(0,10)+' '+dy.toFixed(2));
       }
       rows.push([e.textContent.slice(0,10),y]);
     }
   }
 }
 const page=(name,patch={})=>{Object.assign(UI,{page:name},patch);render();scan(name==='shop'?UI.shop:name,$('#base'))};
 for(const name of ['res','go','diff','gear','chg','det','cus','tree','set'])page(name,{slot:'weapon',pick:__SAVE.gear.weapon});
 for(const shop of Object.keys(SHOP_LOOK))page('shop',{shop,spick:null,tab:0});
 page('home');$('#openGuide').click();
 for(const key of ['foes','mats','titles']){
   $('[data-tab='+key+']').click();scan(key,$('#fieldGuide'));
 }
 $('[data-close]').click();
 return [pages.length,[...out]];
}"""

with sync_playwright() as p:
    srv=serve()
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844})
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?scene=signs&dev=1')
    pg.wait_for_function('window.__boot && window.__ctx')
    pg.add_style_tag(content='*,*:before,*:after{animation:none!important;transition:none!important}')
    sizes=[(320,568),(390,844),(430,932),(1024,768)]
    pg.evaluate('__ctx.paused=true')
    for w,h in sizes:
        pg.set_viewport_size({'width':w,'height':h})
        assert pg.evaluate('''()=>{
          const mid=e=>{
            const range=document.createRange();range.selectNodeContents(e);
            const r=range.getBoundingClientRect();return (r.top+r.bottom)/2;
          };
          const side=document.getElementById('sgSide'),sec=document.getElementById('sgSec');
          const cards=[...document.querySelectorAll('.sign b,.sign small')].filter(e=>e.textContent);   // 字の ある 行だけ（共鳴の 行は ボスの 札だけ）
          return side.textContent && sec.textContent && Math.abs(mid(side)-mid(sec))<.1 &&
            cards.length===6 && cards.every(e=>e.clientWidth && e.scrollWidth<=e.clientWidth);
        }'''),w
    print('リロールの3枚と残り秒数 OK',flush=True)
    print('目と防具',pg.evaluate(FACE),flush=True)
    pg.evaluate("""async()=>{
      __ctx.paused=true;__ctx.bag={leaf:12,starShard:4};__ctx.R.roll=11;__ctx.kills=__ctx.REP.kills=326;
      (await import('/game/guideRecord.js')).recordFoe('lantern');__ctx.onReturn();
    }""")
    for w,h in sizes:
        pg.set_viewport_size({'width':w,'height':h})
        n,issues=pg.evaluate(UI)
        print(w,n,issues,flush=True)
        assert n==17 and not issues,(w,issues)
    assert not errors,errors
    b.close()
    srv.shutdown()
