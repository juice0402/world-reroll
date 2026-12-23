"""初回選択から帰還まで通常の描画ループで測る。待ち時間・敵HP・移動距離は短縮。"""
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
    js("""()=>{
      phase='hunt';c.P.iT=999;
      c.hold.stick.sim(.6,.3);
      window.huntStart=c.t;
    }""")
    wait("c.t>huntStart+1")
    js("""()=>{
      c.hold.clear();phase='loot';
      const {x,z}=c.P.pos;
      window.before=c.bag.gleaf||0;
      for(let i=0;i<3;i++)dropsMod.spawnDrop(x,z,'grass','rare');
    }""")
    wait("(c.bag.gleaf||0)>=before+3")
    wait("document.querySelector('#note img')?.naturalWidth>0")
    for stage in ['world','boss','home']:
        if stage=='home':
            js("""()=>{phase='victory';const b=adventureMod.bossAlive();
              enemiesMod.hitFoe(b,b.hp+1,0,0,'atk')}""")
        else:
            js("""s=>{phase=s;if(s==='boss')c.R.roll=difficultyMod.interval-1;c.R.gauge=1}""",stage)
        wait("c.R.phase==='warn'")
        wait("""()=>Array.from(document.querySelectorAll('#signs img')).filter(i=>i.naturalWidth>0).length>=3""")
        js("""home=>{
          const r=c.R;rollMod.choose(home?r.cands.indexOf('home'):0);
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
    js("""()=>{phase='portal';const [x,z]=adventureMod.portalAt();c.P.pos.set(x,0,z)}""")
    wait("c.mode==='base' && buildMod.SAVE.last?.ok")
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
