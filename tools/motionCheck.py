"""スティックを動かし続ける。実時間の速度とは別に、60Hz入力で描画を飛ばすこまを数える。"""
import sys
from playwright.sync_api import sync_playwright
from soloField import launch
from shot import serve

PROBE = """async () => {
  const {impact}=await import('./game/impact.js');
  const {stageEl,stage,P,hold}=__ctx, el=document.getElementById('stick');
  const box=el.getBoundingClientRect();
  let reads=0, now=1000, draws=[];
  for(const node of [stageEl,el]){
    const get=node.getBoundingClientRect.bind(node);
    node.getBoundingClientRect=()=>{reads++;return get()};
  }
  const send=(type,x,y)=>stageEl.dispatchEvent(new PointerEvent(type,{
    pointerId:3,clientX:box.left+box.width*x,clientY:box.top+box.height*y
  }));
  // 実際の描画は perf.py・walkCheck.py で検査。この試験は描画の呼び出し間隔を調べる。
  stage.renderer.render=()=>draws.push(now);
  const step=()=>window.nextFrame(now+=1000/60);
  step();step();
  function sample(moving){
    if(moving)send('pointerdown',.9,.5);
    const start=P.pos.clone();
    reads=0;draws=[];
    for(let i=0;i<66;i++){
      if(moving)send('pointermove',.9,.5+.04*Math.sin(i));
      if(i===12)impact({x:P.pos.x,y:0,z:P.pos.z,d:{}},{accent:true},false,false);
      step();
    }
    const gaps=draws.slice(1).map((t,i)=>t-draws[i]);
    const data={reads,draws:draws.length,maxGap:Math.round(Math.max(...gaps)),distance:P.pos.distanceTo(start)};
    if(moving){
      send('pointermove',.1,.5);
      if(hold.vec().x>=0)throw Error('turn');
      send('pointercancel',0,0);
      if(hold.vec().m)throw Error('cancel');
    }
    return data;
  }
  const idle=sample(false),walk=sample(true);
  const meter=[...document.body.children].find(x=>x.textContent.startsWith('移動')&&x.textContent.includes('p95'));
  const text=meter?.textContent;
  document.getElementById('pauseBtn').click();
  step();
  return {idle,walk,text,hidden:meter?.hidden};
}"""

def main():
    server=serve()
    try:
        with sync_playwright() as p:
            b=launch(p,'--web' in sys.argv)
            page=b.new_page(viewport=dict(width=768,height=1024),device_scale_factor=2,has_touch=True)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.add_init_script("""{
              const raf=requestAnimationFrame;
              window.requestAnimationFrame=f=>f.name==='frame' ? (window.nextFrame=f,1) : raf(f);
            }""")
            page.goto(f'http://127.0.0.1:{server.server_port}/index.html?scene=probe&dev=1&perf=1',timeout=90000)
            page.wait_for_function('window.__boot && window.nextFrame!==undefined',timeout=90000)
            result=page.evaluate(PROBE)
            print(result,flush=True)
            assert not errors,errors
            assert result['walk']['distance']>4 and result['walk']['maxGap']<=17
            assert result['idle']['maxGap']>17 and result['walk']['reads']==0
            assert result['hidden'] and '60fps' in result['text']
            b.close()
    finally:
        server.shutdown()

if __name__=='__main__':
    main()
