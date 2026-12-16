#!/usr/bin/env python3
"""こぺんの 着せかえを 大きく ならべて 撮る（めりこみ・くずれを 目で 見る）。

使い方:  python3 tools/wearSheet.py [armor|weapon|acc] [--px 300] [--pose idle|atk|run|guard] [--only id,id]
出力:    tools/out/wear_<種類>_<n>.png（1枚に 12こ・1こに 前ななめと 後ろななめ）
"""
import sys, base64
from shot import serve, ROOT
from playwright.sync_api import sync_playwright

JS = r"""async([kind,px,pose,from,n,only])=>{
 const {buildPenguin,dress}=await import('/game/penguin.js');
 const {posePenguin}=await import('/game/poses.js');
 const {GEAR}=await import('/game/data/gear.js');
 const {nameOf}=await import('/game/data/words.js');
 const {T}=await import('/engine/core.js');
 const all=Object.keys(GEAR).filter(id=>(GEAR[id].slot||GEAR[id].kind||'')===kind||(kind==='weapon'&&GEAR[id].slot==='weapon'));
 const ids=only?(from?[]:only.replace("@","").split(",")):all.slice(from,from+n); if(!ids.length)return {total:all.length,url:null,keys:Object.keys(GEAR[Object.keys(GEAR)[0]])};
 const cv=document.createElement('canvas');cv.width=px*2;cv.height=px;
 const r=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});r.setClearColor(0x7fa8d8,1);r.setScissorTest(true);
 const sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0x8899aa,1.5));const dl=new T.DirectionalLight(0xffffff,1.7);dl.position.set(3,6,4);sc.add(dl);
 const cam=new T.PerspectiveCamera(28,1,.1,50);
 const cols=4,rows=Math.ceil(ids.length/cols),sheet=document.createElement('canvas');sheet.width=cols*px*2;sheet.height=rows*(px+22);
 const g=sheet.getContext('2d');g.fillStyle='#223';g.fillRect(0,0,sheet.width,sheet.height);g.font='bold 15px sans-serif';
 ids.forEach((id,i)=>{
  const pg=buildPenguin(false);const gear={weapon:'ironSword',armor:'cloth',acc:[]};if(kind==='weapon')gear.weapon=id;else if(kind==='armor')gear.armor=id;else gear.acc=[id];
  dress(pg,gear);
  const s=pose==='guard'?{t:.3,dt:.016,guard:1}:pose==='atk'?{t:.3,dt:.016,sw:.55,side:0}:pose==='run'?{t:.4,dt:.016,mv:1,spd:1.3}:{t:.2,dt:.016};
  for(let k=0;k<90;k++){if(pose!=='atk')s.t+=.016;posePenguin(pg,s)}
  sc.add(pg.g);
  (only&&only.includes("@")?[[.9,0],[-1.5,1]]:[[-.6,0],[2.5,1]]).forEach(([ry,j])=>{pg.g.rotation.y=ry;cam.position.set(0,1.55,4.6);cam.lookAt(0,.62,0);r.setViewport(j*px,0,px,px);r.setScissor(j*px,0,px,px);r.render(sc,cam)});
  sc.remove(pg.g);
  const x=(i%cols)*px*2,y=(i/cols|0)*(px+22);g.drawImage(cv,x,y);g.fillStyle='#fff';g.fillText(nameOf(id)+' '+id,x+6,y+px+16);
 });
 return {total:all.length,url:sheet.toDataURL('image/png')};
}"""


def main():
    a = sys.argv[1:]; kind = next((x for x in a if not x.startswith('--') and not x.isdigit() and x not in ('idle', 'atk', 'run', 'guard')), 'armor')
    px = int(a[a.index('--px') + 1]) if '--px' in a else 300
    pose = a[a.index('--pose') + 1] if '--pose' in a else 'idle'
    only = a[a.index('--only') + 1] if '--only' in a else ''
    srv = serve(); port = srv.server_address[1]; out = ROOT / 'tools' / 'out'; out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{port}/index.html?scene=home'); pg.wait_for_timeout(1500)
        i = 0
        while True:
            r = pg.evaluate(JS, [kind, px, pose, i * 12, 12, only])
            if not r['url']:
                if i == 0: print('品が ない', r)
                break
            f = out / f'wear_{kind}_{pose}_{i}.png'; f.write_bytes(base64.b64decode(r['url'].split(',')[1])); print(f, r['total']); i += 1
        b.close()
    srv.shutdown(); print(errs or 'エラーなし')


if __name__ == '__main__':
    main()
