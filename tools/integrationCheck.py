"""使い捨てのローカル環境で、蘇生札の更新回数と壊れた楽曲の復旧を検査。"""
import sys
from shot import serve
from soloField import launch
from playwright.sync_api import sync_playwright

def check(br,url):
    page=br.new_page(viewport={'width':390,'height':844})
    errors=[]; requests=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: requests.append(r.url) if r.url.endswith('/pair.mp3') else None)
    page.goto(url+'?scene=start&dev=1')
    page.wait_for_function('window.__boot && window.__ctx',timeout=90000)
    result=page.evaluate("""async()=>{
      const c=__ctx; c.paused=true;
      const {updRevive,clearRevive}=await import('/game/revive.js'),{M}=await import('/game/mate.js');
      const stage=c.stageEl; let reads=0;
      for(const k of ['clientWidth','clientHeight']){
        const n=stage[k]; Object.defineProperty(stage,k,{configurable:true,get(){reads++;return n}});
      }
      c.pair=true; M.on=M.down=true; Object.assign(M.pos,{x:c.P.pos.x,z:c.P.pos.z});
      updRevive(.016); reads=0;
      const el=document.getElementById('revive'), obs=new MutationObserver(()=>{});
      obs.observe(el,{attributes:true,subtree:true,childList:true});
      for(let i=0;i<600;i++) updRevive(1/60);
      const edits=obs.takeRecords().length; obs.disconnect();
      if(el.hidden||!el.textContent.includes('3.0')) throw Error(el.textContent);
      M.pos.x+=100; updRevive(.016);
      if(el.querySelector('em').hidden) throw Error('画面外');
      clearRevive(); c.pair=false; M.on=M.down=false;
      delete stage.clientWidth;delete stage.clientHeight;
      return {edits,reads};
    }""")
    print(br.browser_type.name,'静止600こまと方向変更1回',result,flush=True)
    page.evaluate("""async()=>{
      const {BGM,BGM_FILES}=await import('/game/data/bgm.js');
      const c=await caches.open(BGM.store);
      await c.put(BGM_FILES.pair.f,new Response('not audio',{headers:{'Content-Type':'audio/mpeg'}}));
      __goBase('pair');
    }""")
    page.mouse.click(190,250)
    try:
        page.wait_for_function("__bgm().want==='pair'",timeout=17000)
    finally:
        print('再取得',len(requests),page.evaluate('__bgm()'),flush=True)
    assert len(requests)==1 and not errors,(requests,errors)
    # 退避時間が切れたが、進行役から崩壊の通知がまだ届かないこま。
    outcome=page.evaluate("""async()=>{
      const c=__ctx;
      const {updRevive}=await import('/game/revive.js'), {life}=await import('/game/reviveState.js');
      const {M}=await import('/game/mate.js');
      __newRun(0); c.paused=true;
      Object.assign(c,{pair:true,puppet:true,canWait:()=>true});
      Object.assign(__link.s,{you:0,on:true,seats:[{}, {on:true}]});
      life.peer={session:__link.session,state:0};
      M.on=true; M.down=false; Object.assign(M.pos,{x:c.P.pos.x,z:c.P.pos.z});
      Object.assign(c.P,{down:true,why:'hp',reviveT:2.99,wait:true,helpDir:1});
      Object.assign(c.R,{phase:'escape',t:4,warn:4});
      updRevive(.05);
      const before=[c.P.down,life.n,c.P.reviveT];
      c.R.phase='fall'; updRevive(.05);
      const t=c.P.reviveT;
      const {F,cellOf,sideOf,free}=await import('/game/field.js');
      Object.assign(M.pos,{x:8,z:6});
      const [x,z]=cellOf(8,6);
      F.sides[1].blocked[z*F.W+x]=1;
      Object.assign(c.P,{down:true,wait:true,why:'fall',fell:0});
      c.P.pos.set(-8,-10,6); updRevive(.05);
      const {pos,air}=c.P;
      return [...before,t,air>0 && sideOf(pos.x,pos.z)===1 && free(pos.x,pos.z,.4)];
    }""")
    print('崩壊の通知待ちと受信後',outcome)
    assert outcome==[True,0,2.99,0,True],outcome
    assert result['reads']==0 and result['edits']==0,result

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            b=launch(pw,'--webkit' in sys.argv)
            try: check(b,f'http://127.0.0.1:{srv.server_port}/')
            finally: b.close()
    finally: srv.shutdown()
