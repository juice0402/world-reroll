"""開発用の隔離ページ1つで討伐・帰還・鍛造・試し斬りの接続を点検。"""
from playwright.sync_api import sync_playwright
from shot import serve

TEST = """async()=>{
 const c=__ctx, save=__SAVE;
 const {SHOP_TABS,listFor,nav}=await import('./game/base.js');
 const {KING,relics}=await import('./game/data/legend.js');
 const {hitFoe,clearFoes}=await import('./game/enemies.js');
 const {updRoll,fillGauge,choose}=await import('./game/roll.js');
 const {updField,free}=await import('./game/field.js');
 const {drops,updDrops}=await import('./game/drops.js');
 const {recorded}=await import('./game/guideRecord.js');
 const {unlock}=await import('./game/build.js');
 const {updAtelier}=await import('./game/atelier.js');
 const {checkReso}=await import('./game/adventure.js');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const visible=()=>relics.every(id=>SHOP_TABS.smith[0][1].includes(id)&&listFor('weapon').includes(id));
 const click=q=>{const b=document.querySelector(q);check(b,q);b.click()};
 const pause=()=>c.paused=true;
 window.requestAnimationFrame=()=>0;
 const start=n=>{__newRun(n);pause();clearFoes();return c.R};
 check(!visible(),'early');
 save.mats.starHeart=0;
 let r=start(9); fillGauge();updRoll(.05);check(!r.cands.includes(KING),'normal');
 r=start(9);
 const {initField}=await import('./game/field.js');
 initField('grass','grass',11); checkReso(0);
 hitFoe(c.bigs[0],1e9,0,0,'atk');
 fillGauge();updRoll(.05);check(r.cands.includes(KING),'resonance');
 r=start(19);fillGauge();updRoll(.05);
 check(r.cands.length===3&&r.cands.includes(KING),'boss choice');
 c.P.pos.set(r.side===0?5:-5,0,0);choose(r.cands.indexOf(KING));
 for(let j=0;j<450&&r.phase!=='boss';j++){updRoll(.05);updField(.05)}
 const boss=c.bigs.find(x=>x.k===KING);
 check(boss&&!visible(),'spawn');
 __step(15,.05);
 hitFoe(boss,1e9,0,0,'atk');
 check(visible()&&SHOP_TABS.smith[0][1][0]===relics[0]&&r.bossDown&&recorded('foes',KING)===1,'first kill');
 check(!unlock(relics[0]),'no free equipment');
 const hearts=drops.filter(d=>d.it.id==='starHeart');
 check(hearts.length===1&&hearts[0].amount===1,'heart drop');
 for(const d of hearts){d.mag=true;d.x=c.P.pos.x;d.z=c.P.pos.z}
 updDrops(.05);check(c.bag.starHeart>=1,'pickup');
 c.onReturn();check(save.mats.starHeart===c.bag.starHeart&&recorded('foes',KING)===1,'bank');
 nav('shop',{shop:'smith',tab:0,spick:relics[0]});
 await new Promise(r=>setTimeout(r,550));
 const n=save.mats.starHeart;
 click('[data-a=unlock][data-id=orbitBlade]');updAtelier(2.2);
 check(save.own.orbitBlade&&save.mats.starHeart===n-1&&!unlock('orbitBlade'),'forge once');
 for(const w of relics.slice(1)){
   nav('shop',{shop:'smith',tab:0,spick:w});updAtelier(.1);
   save.mats.starHeart=1;check(unlock(w),'forge '+w)
 }
 __goBase('gear');await new Promise(r=>setTimeout(r,550));
 const before=JSON.stringify(save);
 click('[data-a=practice]');
 for(const count of [1,3,1]){
   __step(120);
   check(c.practice.count===count&&c.foesList.length===count&&c.R.roll===0&&c.R.phase==='practice','practice');
   check(c.foesList.every(e=>e.k==='straw'&&free(e.x,e.z,e.d.r)),'targets');
   check(c.practice.elapsed>0&&Object.keys(c.REP.dmg).length,'damage');
   click('[data-test=group]');
 }
 click('[data-test=reset]');check(!c.practice.elapsed&&!Object.keys(c.REP.dmg).length,'reset');
 click('[data-test=exit]');
 check(!c.practice&&c.mode==='base'&&JSON.stringify(save)===before,'no progression');
 check(recorded('foes','straw')===0,'guide');
 const {emit}=await import('./game/proc.js');
 for(const w of relics){
   save.gear.weapon=w; __newRun(0);pause();__step(2);
   check(c.B.weapon===w&&c.P.look.startsWith(w+','),'wear '+w);
   const fx=c.B.hooks.find(h=>h.src===w).fx;
   if(fx.ev==='move') for(let i=0;i<20;i++){c.P.pos.x+=i%2?.6:-.6;__step(1)}
   else if(fx.ev==='tick') __step(Math.ceil(60*fx.every)+4);
   else for(let i=0;i<(fx.every||1);i++)emit(fx.ev,{tags:['direct']});
   check(c.REP.fires[w]>0,'effect '+w);
 }
 return 'OK';
}"""

if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            page=b.new_page(viewport={'width':390,'height':844})
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_port}/index.html?dev=1')
            if errors: raise RuntimeError(errors)
            page.wait_for_function('window.__boot')
            print(page.evaluate(TEST))
            assert not errors, errors
            b.close()
    finally:
        server.shutdown()
