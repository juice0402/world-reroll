"""固定乱数で戦闘のWebGL転送量・三角数・画像を比較。端末fpsの計測とは別。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve

probe="""async () => {
  const {renderer:r,scene,cam}=__ctx.stage, gl=r.getContext();
  if(innerWidth===1590) r.setPixelRatio(1);
  let bytes=0;
  const sub=gl.bufferSubData;
  gl.bufferSubData=function(target,offset,data,start=0,n=0){
    bytes+=(n||data.length-start)*data.BYTES_PER_ELEMENT;
    return sub.apply(this,arguments);
  };
  function frame(){
    __step(1,1/60); __vox.sync();
    r.shadowMap.needsUpdate=true;
    r.render(scene,cam);
  }
  frame(); frame();
  bytes=0;
  let calls=0,tris=0;
  for(let i=0;i<3;i++){
    frame(); calls+=r.info.render.calls; tris+=r.info.render.triangles;
  }
  const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
  gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  if(!pixels.some(v=>v)) throw Error('empty');
  const hash=await crypto.subtle.digest('SHA-256',pixels);
  return [calls/3,Math.round(tris/3),Math.round(bytes/3),Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join('')];
}"""

if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            br=pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else pw.chromium.launch(
                args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            for w,h in [(1590,983),(390,844)]:
                for scene in [x for x in sys.argv[1:] if x!='--webkit'] or ['start','horde']:
                    p=br.new_page(viewport={'width':w,'height':h},device_scale_factor=2)
                    p.add_init_script('window.requestAnimationFrame=()=>0; let seedTest=1; Math.random=()=>((seedTest=Math.imul(seedTest,1664525)+1013904223>>>0)/4294967296)')
                    p.goto(f'http://127.0.0.1:{server.server_address[1]}/?dev=1&scene={scene}')
                    p.wait_for_function('window.__boot', polling=50)
                    print(w,scene,*p.evaluate(probe),flush=True)
                    p.close()
            br.close()
    finally:
        server.shutdown()
