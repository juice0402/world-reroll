"""固定した地面の点が、歩行中に画面と影の画素の間でどれだけずれるか。"""
from playwright.sync_api import sync_playwright
from soloField import launch
from shot import serve
import sys

PROBE = """async () => {
  const {drawOrb}=await import('./game/orb.js');
  __newRun(0);
  const {stage,hold,P,stageEl}=__ctx, {sun,renderer,cam}=stage;
  const stick=document.getElementById('stick'), box=stick.getBoundingClientRect();
  const pointer=type=>stageEl.dispatchEvent(new PointerEvent(type,{
    pointerId:5,clientX:box.left+box.width*.78,clientY:box.top+box.height*.20
  }));
  const pos=P.pos.clone(), point=pos.clone(), shadow=sun.shadow;
  const xy=()=>{
    sun.updateMatrixWorld();sun.target.updateMatrixWorld();shadow.updateMatrices(sun);
    point.copy(pos).applyMatrix4(shadow.matrix);
    const sx=point.x*shadow.mapSize.x, sy=point.y*shadow.mapSize.y;
    point.copy(pos).project(cam);
    return [sx,sy,point.x*renderer.domElement.width/2,point.y*renderer.domElement.height/2];
  };
  const delta=n=>Math.abs(n-Math.round(n));
  function run(){
    __step(1,1/60);
    const first=xy(), max=[0,0,0,0];
    for(let n=0;n<60;n++){
      __step(1,1/60);
      xy().forEach((v,i)=>max[i]=Math.max(max[i],delta(v-first[i])));
    }
    return max.map(v=>+v.toFixed(6));
  }
  const idle=run();
  pointer('pointerdown');
  if(!hold.stick.down())throw Error('stick');
  const moving=run();
  // 60fpsで等速になった後、所々で1こま落ちてもカメラとキャラの距離は変わらない。
  const lag=()=>P.pos.x-__ctx.cam.cx, normal=lag();
  let jitter=0;
  for(const dt of [1/30,1/60,1/60,1/30]){
    __step(1,dt);
    jitter=Math.max(jitter,Math.abs(lag()-normal)*__ctx.cam.s*renderer.getPixelRatio());
  }
  // 同じ入力の間はガラスだけ30回。向きの変更と解放は即時。
  const g=stick.querySelector('.orb').getContext('2d'), clear=g.clearRect;
  let paints=0;
  g.clearRect=function(...args){paints++;clear.apply(this,args)};
  const draw=()=>drawOrb(1/60,hold.stick.state(),70);
  draw();paints=0;
  for(let i=0;i<60;i++)draw();
  if(paints!==30)throw Error('orb '+paints);
  pointer('pointercancel');
  draw();
  if(paints!==31)throw Error('release');
  g.clearRect=clear;
  if(hold.vec().m)throw Error('cancel');
  const travel=P.pos.distanceTo(pos);
  renderer.setPixelRatio(1.3);
  hold.stick.sim(-.68,.73);
  const reduced=run();
  hold.stick.sim(null);
  return {idle,moving,reduced,travel,size:shadow.mapSize.x,jitter};
}"""

# --pixels は静止地形だけを9こま描く。カメラの移動を取り除いて最初の絵と比較。
# ソフト描画・GPUによって誤差が変わるため、差の値は記録のみ。
PIXELS = """async ()=>{
  const {F}=await import('./game/field.js');
  const {stage,P,hold}=__ctx, {cam,renderer:r,scene}=stage;
  __newRun(0);
  const only=new Set([stage.sun,stage.sun.target,stage.hemi,...F.sides.map(s=>s.st)]);
  hold.stick.sim(.62,-.84);
  const gl=r.getContext(), W=gl.drawingBufferWidth, H=gl.drawingBufferHeight;
  const pos=P.pos.clone(), point=pos.clone(), w=480,h=350;
  const x=Math.floor((W-w)/2), y=Math.floor((H-h)/2);
  const shown=scene.children.filter(o=>o.visible);
  let base,first,delta=0,over=0,count=0,range=0;
  for(let i=0;i<9;i++){
    __step(1,1/60);
    for(const o of scene.children)o.visible=only.has(o);
    r.render(scene,cam);
    point.copy(pos).project(cam);
    const loc=[point.x*W/2,point.y*H/2];
    if(!first)first=loc;
    const dx=Math.round(loc[0]-first[0]),dy=Math.round(loc[1]-first[1]);
    const a=new Uint8Array(w*h*4);
    gl.readPixels(x+dx,y+dy,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
    if(!base){
      base=a;
      for(let j=4;j<a.length;j+=4)range+=Math.abs(a[j]-a[j-4]);
      continue;
    }
    for(let j=0;j<a.length;j+=4){
      let e=0;
      for(let c=0;c<3;c++)e+=Math.abs(base[j+c]-a[j+c]);
      delta+=e/3;
      if(e>30)over++;
      count++;
    }
  }
  for(const o of shown)o.visible=true;
  hold.stick.sim(null);
  if(!range||gl.getError()!==gl.NO_ERROR)throw Error('ground sample');
  return {W,H,mean:delta/count,over10Percent:100*over/count,count};
}"""

def main():
    server=serve()
    try:
        with sync_playwright() as pw:
            browser=launch(pw,'--web' in sys.argv)
            for w,h in [(768,1024),(390,844),(1024,768)]:
                page=browser.new_page(viewport=dict(width=w,height=h),device_scale_factor=2)
                errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(f'http://127.0.0.1:{server.server_port}/index.html?scene=probe&dev=1')
                page.wait_for_function('window.__ctx',timeout=90000)
                if '--pixels' in sys.argv and w==768:
                    print('地面の画素比較',page.evaluate(PIXELS),flush=True)
                result=page.evaluate(PROBE)
                print(w,h,result,flush=True)
                assert not errors,errors
                assert result['travel']>5 and result['jitter']<0.1,result
                for test in ('idle','moving','reduced'):
                    assert max(result[test])<0.001,result
                page.close()
            browser.close()
    finally:
        server.shutdown()

if __name__=='__main__':
    main()
