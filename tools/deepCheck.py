"""同じページで出撃→戦闘→帰還を反復。--web は WebKit、--wide は 1590x983 @2。
描画の間に戦闘時計を進める。実機のfps・発熱は測れない。"""
import argparse
import json
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

PROBE = """(()=>{
  const raf=requestAnimationFrame;
  let s;
  window.beginSample=()=>{s={frames:0,maxMs:0,links:0,glMs:0,slowest:'',parts:{}}};
  beginSample();
  window.sample=()=>({...s,...c.stage.renderer.info.memory,programs:c.stage.renderer.info.programs.length,
      nodes:document.getElementsByTagName('*').length,foes:c.foesList.length});
  window.requestAnimationFrame=fn=>raf(t=>{
    const start=performance.now();fn(t);s.frames++;
    const ms=Math.round(performance.now()-start);
    if(ms>s.maxMs){s.maxMs=ms;s.callback=fn.name||'anonymous'}
  });
  window.traceParts=()=>{
    for(const [obj,keys] of [[__base3d,['bg','view','upd']],[c.stage.renderer,['render','compile','setPixelRatio']]]){
      for(const key of keys){
        const f=obj[key];
        obj[key]=function(...args){
          const t=performance.now(),v=f.apply(this,args),ms=Math.round(performance.now()-t);
          if(ms>0)s.parts[key]=Math.max(ms,s.parts[key]||0);
          return v;
        }
      }
    }
  };
  const proto=WebGL2RenderingContext.prototype;
  for(const k of ['clear','flush','bufferData','texSubImage2D','getShaderParameter','linkProgram','getProgramParameter','getUniformLocation','bufferSubData','texImage2D','drawElements','drawElementsInstanced']){
    const orig=proto[k];
    proto[k]=function(...args){
      const t=performance.now(),v=orig.apply(this,args),dt=performance.now()-t;
      if(k==='linkProgram')s.links++;
      if(dt>s.glMs){s.glMs=Math.round(dt);s.slowest=k}
      return v;
    };
  }
  const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage;
  ctx.drawImage=function(...args){
    const t=performance.now(),v=draw.apply(this,args),dt=performance.now()-t;
    if(dt>s.glMs){s.glMs=Math.round(dt);s.slowest='drawImage'}
    return v;
  };
  window.lost=0;document.addEventListener('webglcontextlost',()=>lost++,true);
})()"""

def effect_count(session):
    # Chromium固有の内部記録。実行中のアニメーション数やGPUメモリではない。
    chunks=[]
    def collect(event):
        chunks.append(event['chunk'])
    session.on('HeapProfiler.addHeapSnapshotChunk',collect)
    try:
        session.send('HeapProfiler.takeHeapSnapshot',{'reportProgress':False})
    finally:
        session.remove_listener('HeapProfiler.addHeapSnapshotChunk',collect)
    data=json.loads(''.join(chunks))
    fields=data['snapshot']['meta']['node_fields']
    names=data['nodes'][fields.index('name')::len(fields)]
    return sum(data['strings'][idx]=='blink::SampledEffect' for idx in names)

def run(b,url,args):
    w,h=(1590,983) if args.wide else (390,844)
    p=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=2 if args.wide else 1,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
    p.add_init_script(PROBE)
    p.set_default_timeout(120000)
    p.goto(url)
    p.wait_for_function("window.__boot")
    js=p.evaluate
    js("window.c=__ctx;traceParts()")
    session=None if args.web else p.context.new_cdp_session(p)
    def report(label):
        js("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
        row=js("sample()")
        if session and (label=='home' or label.startswith('minute ')):
            session.send('HeapProfiler.collectGarbage')
            if label=='home' and args.effects and i in (1,args.runs):
                row['sampledEffects']=effect_count(session)
            row['domCounters']=session.send('Memory.getDOMCounters')
            row['heapMB']=round(session.send('Runtime.getHeapUsage')['usedSize']/1e6,2)
        print(i,label,row,flush=True)
        assert not errors and not js('lost'),(errors,js('lost'))
    i=0
    report('boot')
    for i in range(1,args.runs+1):
        if args.cycles:
            js("beginSample()")
            js("""n=>{
              for(let k=0;k<n;k++){
                __newRun(0);c.P.iT=9999;__step(5);c.bag.gleaf=3;
                c.onReturn();__goBase('home');
              }
            }""",args.cycles)
            p.wait_for_timeout(1100)
            report('home')
            assert js("__SAVE.mats.gleaf") == 3*i*args.cycles
            continue
        if args.via_go:
            js("beginSample();__goBase('go')")
            report('go')
        ms=js("""()=>{
          beginSample();const t=performance.now();__newRun(0);c.P.iT=9999;
          c.hold.stick.sim(.5,.3);return Math.round(performance.now()-t)
        }""")
        assert js("c.mode==='battle'")
        report('depart '+str(ms)+'ms')
        js("beginSample()")
        if args.soak:
            js("""async()=>{
              const {choose}=await import('/game/roll.js');
              window.minute=j=>{
                for(let k=0;k<1200;k++){
                  if(k%100===0)c.hold.stick.sim(.7*Math.cos(j+k),.7*Math.sin(j+k));
                  if(c.R.phase==='warn'&&!c.R.pick)choose(0);
                  if(c.R.phase==='escape')c.P.pos.set(c.R.side===0?8:-8,0,6);
                  __step(1);
                  if(c.mode!=='battle'||c.P.down)throw Error('battle interrupted '+c.R.phase);
                }
              }
            }""")
        for j in range(args.blocks):
            if args.soak:
                js("minute("+str(j)+")")
                if j%5==4: report('minute '+str(j+1))
                continue
            js("""j=>{
              c.hold.stick.sim(.7*Math.cos(j),.7*Math.sin(j));
              for(let k=0;k<100;k++){
                if(c.R.phase==='warn'&&!c.R.pick)break;
                __step(1);
              }
            }""",j)
            if js("c.R.phase==='warn'&&!c.R.pick"):
                js("async()=>{const m=await import('/game/roll.js');m.choose(0)}")
            js("()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))")
        assert js("c.mode==='battle' && Number.isFinite(c.P.hp+c.P.pos.x+c.P.pos.z)")
        print('roll/time',js('[c.R.roll,c.t]'),flush=True)
        report('battle')
        ms=js("""()=>{beginSample();c.hold.stick.sim(null);c.bag.gleaf=3;
          const t=performance.now();c.onReturn();return Math.round(performance.now()-t)}""")
        p.wait_for_function("c.mode==='base' && __SAVE.last.ok")
        report('result '+str(ms)+'ms')
        if args.reward:
            for action in ('reward','home'):
                js('beginSample()')
                p.locator(f'[data-a="{action}"]').first.click()
                if action=='reward':
                    p.wait_for_function("document.querySelector('.mtiles img')?.naturalWidth>0")
                    report('reward')
                else:
                    p.wait_for_function("document.getElementById('base').dataset.p==='home'")
        else:
            js("beginSample();__goBase('home')")
        p.wait_for_timeout(500)
        report('home')
        assert js("!c.foesList.length && __SAVE.mats.gleaf") == 3*i
    print('OK',args,flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--web',action='store_true')
    ap.add_argument('--reward',action='store_true',help='素材画面を通って拠点へ戻る')
    ap.add_argument('--soak',action='store_true',help='1ブロックを戦闘時計60秒にして崩落時は安全側に退避')
    ap.add_argument('--via-go',action='store_true',help='ホームから出撃選択画面を経由する')
    ap.add_argument('--effects',action='store_true',help='Chromiumの最初と最後の拠点で内部演出記録の総数を比較')
    ap.add_argument('--wide',action='store_true')
    ap.add_argument('--cycles',type=int,default=0,help='描画を挟まず短い出撃・帰還を指定回数ずつ繰り返す')
    ap.add_argument('--runs',type=int,default=6)
    ap.add_argument('--blocks',type=int,default=8)
    args=ap.parse_args()
    srv=serve()
    try:
        with sync_playwright() as pw:
            b=launch(pw,args.web)
            try: run(b,f'http://127.0.0.1:{srv.server_port}/?dev=1',args)
            finally: b.close()
    finally: srv.shutdown()
