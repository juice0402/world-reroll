"""拾い物の発光、軽減、消去、描画バッファの再利用を確認。"""
from festivalCheck import serve, sync_playwright, setup

CHECK="""async()=>{
 const {c}=test;
 const {drawModels,hideModels}=await import('/game/festivalModels.js');
 const {budget}=await import('/game/festivalBudget.js');
 const {LOOT_LIGHT:L,FEST}=await import('/game/data/tune.js');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const list=Object.keys(L.color).map((id,i)=>({id,x:i,z:0}));
 for(let i=0;i<4;i++)list.push({rank:i,x:i,z:4});
 const original=JSON.stringify(list);
 const draw=(t,still=false)=>{c.t=t;drawModels(list,still)};
 budget.busy=false;budget.warnings=0;draw(0);
 const count=c.scene.children.length;
 const meshes=c.scene.children.filter(m=>m.isInstancedMesh && m.visible);
 const halo=meshes.find(m=>m.instanceMatrix.count===FEST.orbMax && m.material.transparent && m.count===10);
 const spark=meshes.find(m=>m.instanceMatrix.count===L.sparks && m.material.emissive?.getHex()===0xffda80);
 check(halo && spark,'light');
 const red=()=>halo.instanceColor.array[0];
 const start=red();draw(L.cycle/4);check(red()>start,'pulse');
 draw(0,true);const dim=red();draw(2,true);
 check(dim<start && red()===dim && !spark.visible,'reduced');
 budget.warnings=1;draw(0);check(red()===dim && !spark.visible,'warning');
 budget.warnings=0;budget.busy=true;draw(0);check(red()===dim && !spark.visible,'busy');
 budget.busy=false;
 for(let i=0;i<100;i++)draw(i/20);
 check(c.scene.children.length===count && JSON.stringify(list)===original,'reuse');
 hideModels();check(!spark.visible && !halo.visible,'clear');
 return '光・軽減・予兆・再利用・消去 OK';
}"""
if __name__=='__main__':
    srv=serve()
    with sync_playwright() as p:
        browser=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':390,'height':844})
        setup(page,srv.server_port)
        print(page.evaluate(CHECK),flush=True)
        browser.close()
    srv.shutdown()
