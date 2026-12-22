"""3択の錠・入力・音・静止時の描画回数。python3 tools/rollLock.py [--webkit]"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve


PROBE = """async()=>{
  const {audio}=await import('/game/sound.js');
  const {openWarn}=await import('/game/roll.js');
  const {SEAL}=await import('/game/data/tune.js');
  const {motionLevel}=await import('/game/uiMotion.js');
  const c=__ctx;
  c.paused=true;c.stage.renderer.setPixelRatio(.4);
  const clear=CanvasRenderingContext2D.prototype.clearRect;
  const log=window.log={draws:0,sounds:[]};
  CanvasRenderingContext2D.prototype.clearRect=function(...args){
    if (this.canvas===rollSeal) log.draws++;
    return clear.apply(this,args);
  };
  audio.tone=k=>{if(k.startsWith('seal-')&&k.endsWith('0'))log.sounds.push(k.slice(5,-1))};
  window.testLock={
    begin(kind='normal'){
      __newRun(); c.paused=true; c.P.hp=c.P.max=9999;
      log.sounds=[];log.draws=0;
      if(kind==='late')openWarn(0,7,['grass','desert','snow'],{},5);
      else {
        c.R.gauge=1;
        if(kind==='boss')c.R.roll=9;
        if(kind==='post')c.R.post=true;
      }
      __step(1,1/60);
    },
    quiet:motionLevel,
    check(){
      const s=rollSeal, style=getComputedStyle(s);
      const cards=[...document.querySelectorAll('.sign')];
      if(s.hidden||style.pointerEvents!=='none'||!app.classList.contains('sealed'))return false;
      if(+style.getPropertyValue('--dim')!==SEAL.dim)return false;
      if(s.width*s.height>(app.classList.contains('uiQuiet')?SEAL.litePixels:SEAL.pixels)*1.01)return false;
      if(s.clientWidth!==c.stageEl.clientWidth||s.clientHeight!==c.stageEl.clientHeight)return false;
      if(!s.getContext('2d').getImageData(s.width/2,s.height*(s.clientWidth>s.clientHeight ? .78 : .755),1,1).data[3])return false;
      return cards.every(el=>{
        const r=el.getBoundingClientRect();
        return !el.disabled&&r.top>=40&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.sign')===el;
      });
    },
    finish(){c.R.t=c.R.warn;__step(1,1/60)}
  };
}"""


def run(b,url):
    errors=[]
    p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('console',lambda msg:errors.append(msg.text) if 'roll seal' in msg.text else None)
    p.goto(url,timeout=90000)
    p.wait_for_function("window.__boot && window.__ctx",timeout=90000)
    p.evaluate(PROBE)
    p.evaluate("testLock.begin();__step(20)")
    assert p.evaluate('testLock.check()')
    assert p.evaluate('log.sounds')==['draw','ratchet','shut']
    count=p.evaluate('log.draws')
    p.locator('.sign').nth(1).tap()
    p.evaluate('__step(20)')
    assert p.evaluate('__ctx.R.pick===__ctx.R.cands[1] && __ctx.R.phase==="warn"')
    assert p.evaluate('log.draws')==count
    p.evaluate('__step(24)')
    assert p.evaluate('log.draws')>count
    print('施錠・タップ・静止中の描画停止と金の反射 OK')
    for w,h in [(844,390),(320,568),(768,1024),(390,844)]:
        p.set_viewport_size({'width':w,'height':h})
        p.evaluate('__step(1)')
        assert p.evaluate('testLock.check()'),(w,h)
    p.evaluate('testLock.finish()')
    assert p.evaluate("""__ctx.R.phase==='escape'&&!rollSeal.hidden&&!app.classList.contains('sealed')&&
      getComputedStyle(stick).visibility!=='hidden'&&!document.querySelector('.sign:enabled')""")
    p.evaluate('__step(10)')
    assert p.evaluate('rollSeal.hidden && rollSeal.width===1 && rollSeal.height===1')
    assert p.evaluate('log.sounds')==['draw','ratchet','shut','open']
    print('4画面サイズ・解錠と同時に操作再開・画像解放 OK')
    p.evaluate("testLock.begin('late')")
    assert p.evaluate('testLock.check() && !log.sounds.length && sgSec.textContent==="2秒"')
    p.evaluate("__goBase('home')")
    assert p.evaluate('rollSeal.hidden && rollSeal.width===1 && !signs.classList.contains("on")')
    for kind in ['boss','post']:
        if kind=='boss':
            p.evaluate('testLock.quiet(true)')
        else:
            p.evaluate('testLock.quiet(false)')
            p.emulate_media(reduced_motion='reduce')
            p.wait_for_function('app.classList.contains("uiQuiet")')
        p.evaluate("kind=>testLock.begin(kind)",kind)
        assert p.evaluate('testLock.check()')
        assert p.evaluate("!!document.querySelector('.sign."+('boss' if kind=='boss' else 'home')+"')")
        p.evaluate("__step(95);testLock.finish()")
        assert p.evaluate('rollSeal.hidden && log.draws===1')
        assert p.evaluate('log.sounds')==['shut','open']
    print('途中復帰・拠点・軽減設定・動きを減らす設定・界主と帰還の札 OK')
    assert not errors,errors
    # iOS などで大きいキャンバスを確保できなかった場合。選択・退避を妨げず次回復旧。
    p.evaluate("""()=>{
      const g=rollSeal.getContext('2d');
      g.setTransform=()=>{throw Error('test canvas failure')};
      testLock.begin();delete g.setTransform;__step(3);
    }""")
    assert len(errors)==1 and 'test canvas failure' in errors.pop(),errors
    assert p.evaluate("!rollSeal.hidden && +rollSeal.style.getPropertyValue('--dim')>0")
    p.locator('.sign').nth(2).tap()
    p.evaluate('testLock.finish()')
    assert p.evaluate("rollSeal.hidden && __ctx.R.phase==='escape' && __ctx.R.pick===__ctx.R.cands[2]")
    p.evaluate("testLock.begin()")
    assert p.evaluate("testLock.check()") and not errors,errors
    print('描画失敗時の投票・退避と次回復旧 OK')
    p.close()


if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            b=(pw.chromium.launch() if '--webkit' in sys.argv else
               pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            run(b,f'http://127.0.0.1:{srv.server_port}/?dev=1&scene=start')
            b.close()
    finally:
        srv.shutdown()
