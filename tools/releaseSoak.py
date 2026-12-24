"""隔離したブラウザで日付変更、割り込み、回転、帰還保存を点検。--web はWebKit。
--interrupt は保存失敗のまま閉じ、再読込時の記録差を検出。通常の再試行は #159 反映後。
--quota はChromiumで一時的に保存先を埋める。公開サーバーには接続しない。"""
import argparse
import datetime
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

def two_fingers(p):
    points=p.evaluate("""()=>{
      __step(90);
      window.votes=[];
      const orig=c.onPick;
      c.onPick=id=>{votes.push(id);orig?.(id)};
      return [...document.querySelectorAll('#signs .sign:enabled')].slice(0,2).map((el,id)=>{
        const r=el.getBoundingClientRect();
        return {id,x:r.x+r.width/2,y:r.y+r.height/2};
      });
    }""")
    session=p.context.new_cdp_session(p)
    try:
        for t,contacts in [('touchStart',points[:1]),('touchStart',points),('touchEnd',[])]:
            session.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':contacts})
        assert p.evaluate('votes.length===1 && votes[0]===c.R.cands[0]'),p.evaluate('votes')
        p.locator('#signs .sign:enabled').nth(1).tap(force=True)
        p.wait_for_function('votes.length===2 && c.R.pick===c.R.cands[1]',timeout=5000)
        print('OK 2本指で先の札に1票・次のタップで変更',flush=True)
    finally:
        session.detach()

def run(br,url,interrupt,quota,split=False):
    cx=br.new_context(viewport={'width':390,'height':844},has_touch=True,timezone_id='Asia/Tokyo')
    errors=[]
    def boot():
        p=cx.new_page()
        p.set_default_timeout(120000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        p.wait_for_function('window.__boot')
        p.evaluate("""async()=>{
          window.game=await import('/game/build.js');
          window.guide=await import('/game/guideRecord.js');
          window.c=__ctx;
          c.stage.renderer.setPixelRatio(.4);
          window.read=()=>[game.KEY,guide.key].map(k=>JSON.parse(localStorage.getItem(k)));
        }""")
        return p
    p=boot()
    p.clock.set_fixed_time(datetime.datetime.fromisoformat('2026-12-31T23:59:59+09:00'))
    js=p.evaluate
    js("""()=>{
      game.SAVE.mats.leaf=50000;game.save();__newRun();c.P.iT=999;
    }""")
    p.wait_for_function("c.mode==='battle'&&c.t>0")
    if split:
        # 本体を書いた瞬間の保存領域だけを別のブラウザ環境に渡す。
        # 元の画面の後続の書き込み・終了処理は復元先に伝わらない。
        saved=js("""()=>{
          const set=Storage.prototype.setItem;
          let snapshot=null;
          Storage.prototype.setItem=function(k,v){
            set.call(this,k,v);
            if(this===localStorage && k===game.KEY && !snapshot &&
               localStorage.getItem('world-reroll.return.v1'))
              snapshot=Object.entries(localStorage).map(([name,value])=>({name,value}));
          };
          try { c.bag={leaf:7}; c.onReturn(); return snapshot; }
          finally { Storage.prototype.setItem=set; }
        }""")
        assert saved,'本体保存直後の帰還記録がない'
        origin=p.evaluate('location.origin')
        cx.close()
        import json
        raw={v['name']:v['value'] for v in saved}
        tx=json.loads(raw['world-reroll.return.v1'])
        assert raw['world-reroll.save.v1']==tx['main']
        assert raw.get('world-reroll.guide.v1')==tx['before']!=tx['guide']
        cx=br.new_context(storage_state={'cookies':[], 'origins':[{'origin':origin,'localStorage':saved}]})
        for restart in range(2):
            p=boot()
            state=p.evaluate("""()=>{const [s,g]=read();
              return [s.mats.leaf,g.returns,!!s.last?.ok,localStorage.getItem('world-reroll.return.v1')]}""")
            assert state==[50007,1,True,None],(restart,state)
            p.close()
        assert not errors,errors
        cx.close()
        print('OK 本体保存と図鑑保存の間で中断・再起動2回で重複なし')
        return
    if not interrupt:
        js("""()=>{
          for(let i=0;i<20;i++){
            for(const type of ['blur','pagehide','pagehide','pageshow','focus'])dispatchEvent(new Event(type));
          }
        }""")
        before=js('[c.t,c.P.hp,c.R.gauge,c.paused]')
        p.clock.set_fixed_time(datetime.datetime.fromisoformat('2027-01-01T00:00:01+09:00'))
        p.set_viewport_size({'width':844,'height':390})
        p.wait_for_timeout(650)
        assert before[-1] and before==js('[c.t,c.P.hp,c.R.gauge,c.paused]')
        assert js("new Date().getFullYear()===2027")
        p.locator('#pGo').click()
        p.wait_for_function("t=>!c.paused&&c.t>t",arg=before[0])
        js("c.R.gauge=1;__step(1)")
        p.wait_for_function("c.R.phase==='warn'")
        js("dispatchEvent(new Event('orientationchange'))")
        assert js("c.paused")
        p.set_viewport_size({'width':390,'height':844})
        p.locator('#pGo').click()
        p.wait_for_function("!c.paused && document.querySelectorAll('#signs .sign:enabled').length===3")
        if br.browser_type.name=='chromium':two_fingers(p)
        js("""()=>{
          const cards=[...document.querySelectorAll('#signs .sign:enabled')];
          for(let i=0;i<60;i++)cards[i%3].click();
        }""")
        assert js("c.R.cands.includes(c.R.pick)")
        print('OK 年越し・20回の中断・回転・3択60連打',flush=True)
    if quota:
        # 使い捨てのChromium保存領域だけを埋める。少量の更新だけが収まる状態にする。
        print('容量上限付近',js("""()=>{
          const pad='test-padding';
          let lo=0,hi=6*1024*1024;
          while(lo+1<hi){
            const mid=(hi+lo)>>>1;
            try{localStorage.setItem(pad,'x'.repeat(mid));lo=mid}
            catch(e){if(e.name!=='QuotaExceededError')throw e;hi=mid}
          }
          if(hi===6*1024*1024||lo<512)throw Error('capacity outside test range');
          localStorage.setItem(pad,'x'.repeat(lo-128));
          return [lo,localStorage.getItem(game.KEY).length,localStorage.getItem(guide.key).length];
        }"""),flush=True)
    js("""quota=>{
      c.bag={leaf:7};
      window.orig=Storage.prototype.setItem;
      if(!quota)Storage.prototype.setItem=function(k,v){
        if(k===game.KEY)throw new DOMException('full','QuotaExceededError');
        return orig.call(this,k,v);
      };
      c.onReturn();
    }""",quota)
    p.wait_for_function("c.mode==='base' && game.SAVE.last.ok")
    if quota:
        assert js("read()[0].mats.leaf===50007 && read()[1].returns===1")
        assert not p.locator('#saveRetry').count()
    elif not interrupt:assert p.locator('#saveRetry').count()==1,'再試行には #159 が必要'
    if not quota:assert js("read()[0].mats.leaf===50000 && read()[1].returns===0")
    if not interrupt and not quota:
        js("""()=>{
          Storage.prototype.setItem=orig;
          localStorage.removeItem('test-padding');
          for(let i=0;i<20;i++)dispatchEvent(new Event('pagehide'));
          dispatchEvent(new Event('pageshow'));
        }""")
        p.wait_for_function("!document.getElementById('saveRetry')")
    p.close()
    p=boot()
    result=p.evaluate('()=>{const [s,g]=read();return [s.mats.leaf,g.returns,!!s.last?.ok]}')
    print('素材・帰還回数・成功記録',result,flush=True)
    assert not errors,errors
    if interrupt:
        assert result==([50007,1,True] if quota else [50000,0,False]),'未保存のまま閉じたときの記録不一致'
    else:
        assert result==[50007,1,True]
    cx.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--web',action='store_true')
    ap.add_argument('--interrupt',action='store_true')
    ap.add_argument('--quota',action='store_true')
    ap.add_argument('--split',action='store_true',help='本体と図鑑の保存の間で中断')
    args=ap.parse_args()
    if args.split and (args.quota or args.interrupt):ap.error('--split は単独で使用')
    if args.web and args.quota:ap.error('--quota はChromiumのみ')
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=launch(pw,args.web)
            try:run(br,f'http://127.0.0.1:{srv.server_port}/?dev=1',args.interrupt,args.quota,args.split)
            finally:br.close()
    finally:srv.shutdown()
