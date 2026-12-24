"""初回選択から帰還まで通常の描画ループで測る。待ち時間・敵HP・移動距離は短縮。--final は #159・#160 反映後に実行。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

PROBE="""()=>{
  window.phase='start';window.reads=[];window.frames={};
  for(const [proto,k] of [[HTMLCanvasElement.prototype,'toDataURL'],[CanvasRenderingContext2D.prototype,'getImageData'],
      [WebGL2RenderingContext.prototype,'readPixels']]){
    const orig=proto[k];
    proto[k]=function(...args){
      const t=performance.now(),v=orig.apply(this,args);
      reads.push([phase,k,Math.round((performance.now()-t)*10)/10,this.width||this.canvas.width]);
      return v;
    };
  }
  const raf=requestAnimationFrame;
  window.requestAnimationFrame=f=>raf(t=>{
    const a=performance.now();f(t);
    (frames[phase]??=[]).push(performance.now()-a);
  });
}"""
def run(pg,url):
    final='--final' in sys.argv  # 初回案内・帰還の保存失敗を含む統合版用
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    pg.add_init_script('('+PROBE+')()')
    if '--profile' in sys.argv:
        pg.add_init_script('''(()=>{
          window.slow=[];
          const proto=WebGL2RenderingContext.prototype;
          for(const k of ['getProgramInfoLog','getProgramParameter','getUniformLocation','getActiveUniform',
            'compileShader','linkProgram','texImage2D','texSubImage2D','bufferSubData','drawElements','drawElementsInstanced']){
            const orig=proto[k];
            proto[k]=function(...a){
              const t=performance.now(),v=orig.apply(this,a),ms=performance.now()-t;
              if(ms>25)slow.push([window.phase,k,Math.round(ms)]);
              return v;
            };
          }
        })()''')
    pg.set_default_timeout(90000)
    js=pg.evaluate
    wait=pg.wait_for_function
    def tap(a):
        pg.wait_for_timeout(550)
        pg.locator('[data-a="'+a+'"]').first.tap()
    pg.goto(url,timeout=90000)
    wait('document.querySelector("[data-a=firstGo]")')
    js("""async()=>{
      for(const f of ['state','build','roll','enemies','adventure','difficulty','drops','field']){
        const m=await import('/game/'+f+'.js'); window[f+'Mod']=m;
      }
      window.c=stateMod.ctx;
    }""")
    tap('firstGo')
    js("phase='depart'")
    tap('firstGo')
    wait("c.mode==='battle' && c.t>0")
    if final:
        assert js("!c.pair && !enemiesMod.foes.length && !c.R.gauge && c.R.lesson?.waves.length===2")
        js("c.stage.renderer.setPixelRatio(.45)")
    js("""()=>{
      phase='hunt';c.P.iT=999;
      c.hold.stick.sim(.6,.3);
      window.huntStart=c.t;
    }""")
    wait("c.t>huntStart+1")
    js("""()=>{
      c.hold.stick.sim(null);c.hold.clear();phase='loot';
      const {x,z}=c.P.pos;
      window.before=c.bag.gleaf||0;
      for(let i=0;i<3;i++)dropsMod.spawnDrop(x,z,'grass','rare');
    }""")
    wait("(c.bag.gleaf||0)>=before+3")
    wait("document.querySelector('#note img')?.naturalWidth>0")
    if final:
        assert js('enemiesMod.foes.length>0')
        js("c.P.spT=0")
        wait("c.paused && document.getElementById('firstSpecial')")
        before=js('[c.t,c.R.t,c.P.hp]')
        pg.wait_for_timeout(350)
        assert js('[c.t,c.R.t,c.P.hp]')==before
        pg.locator('#firstSpecial').tap()
        wait("!c.paused && c.REP.fires[c.B.special]===1")
        print('OK 初回・移動・拾得・必殺',flush=True)
    for stage in ['world','boss','home']:
        if stage=='home':
            js("""()=>{phase='victory';const b=adventureMod.bossAlive();
              enemiesMod.hitFoe(b,b.hp+1,0,0,'atk')}""")
        else:
            js("""s=>{phase=s;if(s==='boss')c.R.roll=difficultyMod.interval-1;c.R.gauge=1}""",stage)
        wait("c.R.phase==='warn'")
        wait("""()=>Array.from(document.querySelectorAll('#signs img')).filter(i=>i.naturalWidth>0).length>=3""")
        if final:
            if stage=='world':
                js('()=>{for(let i=0;i<300;i++)rollMod.updRoll(.05)}')
                assert js('c.R.t===0 && !c.R.pick')
                pg.locator('#signs .sign').first.tap()
                wait('c.R.pick && c.R.t>0 && !c.R.lesson')
            else:
                wait('c.R.t>0 && !c.R.pick')
        js("""home=>{
          const r=c.R;if(!r.pick)rollMod.choose(home?r.cands.indexOf('home'):0);
          if(!r.pick)throw Error('no choice');
          r.t=r.warn;
        }""",stage=='home')
        wait("c.R.phase==='escape'")
        js("""()=>{
          const r=c.R;
          for(const x of [-8,8,-12,12])if(fieldMod.sideOf(x,6)!==r.side){c.P.pos.set(x,0,6);break}
          r.t=r.warn;
        }""")
        wait("['boss','hunt'].includes(c.R.phase)")
        print(stage,js('[c.R.roll,c.R.phase,c.t]'),flush=True)
    if final:
        js("""()=>{
          window.put=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){
            if(k.startsWith('world-reroll.')) throw new DOMException('full','QuotaExceededError');
            return put.call(this,k,v);
          };
        }""")
    js("""()=>{phase='portal';const [x,z]=adventureMod.portalAt();c.P.pos.set(x,0,z)}""")
    wait("c.mode==='base' && buildMod.SAVE.last?.ok")
    if final:
        wait("document.getElementById('saveRetry')")
        expected=js("()=>{Storage.prototype.setItem=put;return buildMod.SAVE.mats.gleaf}")
        pg.locator('#saveRetry').tap()
        wait("!document.getElementById('saveRetry')")
    js("phase='reward'")
    tap('reward')
    wait("document.querySelector('.mtiles img')?.naturalWidth>0")
    assert js("buildMod.SAVE.mats.gleaf>=3 && !enemiesMod.foes.length")
    tap('home')
    wait("base.dataset.p==='home'")
    js("phase='base'")
    pg.wait_for_timeout(800)
    print('reads',js('reads'),flush=True)
    print('max JS callback ms',js('Object.fromEntries(Object.entries(frames).map(([k,v])=>[k,Math.round(Math.max(...v))]))'),flush=True)
    if '--profile' in sys.argv: print('slow GL calls',js('slow.sort((a,b)=>b[2]-a[2]).slice(0,12)'))
    assert not errors,errors[:4]
    assert not js('reads.length')
    if final:
        pg.reload()
        wait("window.__boot && document.getElementById('base').dataset.p==='home'")
        assert js('''async n=>{
          const b=await import('/game/build.js'),g=await import('/game/guideRecord.js');
          return b.SAVE.mats.gleaf===n && b.SAVE.last.ok && JSON.parse(localStorage.getItem(g.key)).returns===1;
        }''',expected)
        assert not errors,errors[:4]
        print('OK 再試行・拠点・再読込・帰還1回',flush=True)
    print('OK',flush=True)

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            b=launch(pw,'--web' in sys.argv)
            w,h=(1590,983) if '--wide' in sys.argv else (390,844)
            pg=b.new_page(viewport=dict(width=w,height=h),has_touch=True,is_mobile=True)
            run(pg,f'http://127.0.0.1:{srv.server_port}/index.html')
            b.close()
    finally:
        srv.shutdown()
