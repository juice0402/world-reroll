"""帰還時の容量不足と再試行を本物の保存先で検査。python3 tools/saveReturn.py"""
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

def run(pg,url):
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.goto(url,timeout=90000)
    pg.wait_for_function('window.__boot',timeout=90000)
    pg.evaluate("""async()=>{
      const b=await import('/game/build.js');
      b.save();
      __ctx.stage.renderer.setPixelRatio(.35);
      __newRun(); __ctx.bag={leaf:7};
      window.put=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k.startsWith('world-reroll.'))throw new DOMException('full','QuotaExceededError');
        return put.call(this,k,v);
      };
      __ctx.onReturn();
    }""")
    btn=pg.locator('#saveRetry')
    btn.wait_for(timeout=20000)
    read="""()=>['save','guide'].map(k=>JSON.parse(localStorage.getItem('world-reroll.'+k+'.v1')))"""
    before,book=pg.evaluate(read)
    pg.evaluate('Storage.prototype.setItem=window.put;void 0')
    btn.click(timeout=10000)
    btn.wait_for(state='detached')
    pg.reload(timeout=90000)
    pg.wait_for_function('window.__boot',timeout=90000)
    after,updated=pg.evaluate(read)
    assert after['mats']['leaf']==before['mats'].get('leaf',0)+7
    assert updated['returns']==book['returns']+1
    pg.evaluate("""async()=>{
      const b=await import('/game/build.js');
      const put=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw Error('quota')};
      b.SAVE.mats.leaf++;
      b.save();
      Storage.prototype.setItem=put;
      dispatchEvent(new Event('pagehide'));
    }""")
    assert pg.evaluate(read)[0]['mats']['leaf']==after['mats']['leaf']+1
    assert not btn.count()
    pg.evaluate("""localStorage.setItem('world-reroll.save.v1','{"v":2}')""")
    pg.reload(timeout=90000)
    pg.wait_for_function('window.__boot',timeout=90000)
    assert '保存停止' in btn.inner_text()
    assert pg.evaluate("async()=> (await import('/game/build.js')).save()") is False
    assert pg.evaluate(read)[0]=={'v':2}
    assert not errors,errors
    print('OK 帰還時の容量不足→未保存ボタン→再読込後も素材+7・帰還+1、退避時再保存・未知版保護')

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=launch(pw,False)
            run(br.new_page(viewport={'width':320,'height':568}),f'http://127.0.0.1:{srv.server_port}/?dev=1')
            br.close()
    finally:
        srv.shutdown()
