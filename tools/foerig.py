"""戦闘の敵リストで大型12体の生成・攻撃・こおり・消去を検証。"""
from playwright.sync_api import sync_playwright
from shot import serve

TEST = """async () => {
  const { RIG, TUNE } = await import('./game/data/tune.js');
  const { clearFoes, spawnFoe, updFoes, hitFoe } = await import('./game/enemies.js');
  const { sideOf, sideDim } = await import('./game/field.js');
  const c=window.__ctx, P=c.P;
  c.paused=true;
  TUNE.spawnPerSec=0;
  clearFoes();
  const base=c.scene.children.length;
  const check=(t,msg)=>{if(!t)throw Error(msg)};
  const result={};
  for (const key in RIG.scale) {
    const x=-3,z=0;
    P.pos.set(x,0,z+1.5);P.iT=999;P.down=false;
    const e=spawnFoe(key,sideDim(sideOf(x,z)),x,z);
    e.drop=e.y=e.cd=0;
    const modes=new Set();
    for(let i=0;i<108;i++) {
      updFoes(1/30); modes.add(e.mode);
      if(i===0){
        check(c.scene.children.length===base+1,key+' create');
        const root=c.scene.children.at(-1);
        const mesh=root.children[0];
        check(mesh.isInstancedMesh && mesh.count>0,key+' mesh');
        check(mesh.instanceMatrix.array.every(Number.isFinite),key+' matrix');
      }
    }
    if(key==='bossBoar')for(const phase of ['wind','dash','rear','sniff'])check(modes.has(phase),phase);
    if(e.d.act==='shoot')check(Number.isFinite(e.shotAt),key+' volley');
    e.frz=1;
    updFoes(.016);
    const mesh=c.scene.children.at(-1).children[0], prev=mesh.instanceMatrix.array.slice();
    updFoes(.016);
    check(prev.every((x,i)=>x===mesh.instanceMatrix.array[i]),key+' freeze');
    hitFoe(e,1e7,0,0,'atk');
    for(let i=0;i<30;i++)updFoes(.04);
    check(c.scene.children.length===base,key+' dispose');
    result[key]=[...modes];
    clearFoes();
  }
  return result;
}"""

if __name__ == '__main__':
    server = serve()
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            page = b.new_page(viewport={'width':390, 'height':844})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_address[1]}/index.html?scene=start&dev=1')
            page.wait_for_function('window.__ctx?.P')
            print(page.evaluate(TEST))
            assert not errors, errors
            b.close()
    finally:
        server.shutdown()
