"""ゲームの実モデルでホーム画面用アイコンを作り直す。python3 tools/browserIcon.py"""
from playwright.sync_api import sync_playwright
from shot import ROOT, serve

RENDER = """async()=>{
  const {T, bx}=await import('/engine/core.js');
  const {buildPenguin,dress}=await import('/game/penguin.js');
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(1024,1024);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);
  const pen=buildPenguin(false);
  dress(pen,{armor:'cloth',weapon:'ironSword',acc:[]}); pen.wg.visible=false;
  pen.g.rotation.y=-.29; pen.fl.rotation.z=.68;pen.fr.rotation.z=-.45;
  pen.g.rotation.z=-.08;pen.g.position.x=-.042;scene.add(pen.g);
  scene.add(new T.HemisphereLight(0xfffbf3,0x9190c8,1.9));
  for (const [color,p,x,y,z] of [[0xffeee0,2.1,-4,6,4],[0xffcb68,4,2,3,-3]]) {
    const light=new T.DirectionalLight(color,p);light.position.set(x,y,z);scene.add(light);
  }
  const card=new T.Group(); scene.add(card);
  for (let x=-12;x<=12;x++)for(let y=-12;y<=12;y++){
    const r=Math.hypot(x,y+2),t=(Math.sin(x*20+y*15)+1)*.5;
    const color=new T.Color(0xffdf84).lerp(new T.Color(0xc77122),Math.min(1,r*.084+t*.1));
    bx(card,.078,.078,.12,x*.078,.62+y*.078,-1+t*.04,color.getHex(),null,false);
  }
  for (const [x,y,s] of [[-.44,.92,.052],[.42,1.03,.035],[.465,.74,.018],[-.36,1.06,.016]]) {
    const gem=new T.Group();gem.position.set(x,y,-.1);gem.rotation.set(.22,.35,.785);
    bx(gem,s,s,s,0,0,0,0xfff6cc,null,false);scene.add(gem);
  }
  window.draw=size=>{
    const mask=size==='mask', n=mask?512:size, span=mask?.79:.539;
    camera.zoom=1/span;camera.updateProjectionMatrix(); camera.position.set(0,1.11,5);camera.lookAt(0,.675,0);
    renderer.render(scene,camera);
    const dest=document.createElement('canvas');dest.width=dest.height=n;
    const g=dest.getContext('2d');g.imageSmoothingQuality='high';
    g.drawImage(renderer.domElement,0,0,n,n);
    dest.toBlob(blob=>{const a=document.createElement('a');a.download='reroll-'+size+'.png';a.href=URL.createObjectURL(blob);a.click()});
  };
}"""

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            p=b.new_page()
            p.route('**/icon-test',lambda r:r.fulfill(content_type='text/html',body='<!doctype html><title>icon</title>'))
            p.goto(f'http://127.0.0.1:{srv.server_port}/icon-test')
            p.evaluate(RENDER)
            for n in (180,192,512,'mask'):
                with p.expect_download(timeout=8000) as dl:
                    p.evaluate('n=>draw(n)',n)
                dl.value.save_as(ROOT/'assets'/f'reroll-{n}.png')
            b.close()
    finally:
        srv.shutdown()
