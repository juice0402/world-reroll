"""一打よりも早く別の店に入った場合と連打時の所持数・素材残高。"""
from playwright.sync_api import sync_playwright
from shot import serve

SHOP="""async()=>{
 const B=await import('./game/base.js'), A=await import('./game/atelier.js');
 const {SHOP_LOOK}=await import('./game/data/shops.js'),s=__SAVE;
 const names=Object.keys(SHOP_LOOK),issues=[],records=[];
 (await import('./game/guideRecord.js')).reachRoll(99);   // 品ぞろえを ぜんぶ 入荷させる（はじめは 買える 武器が ない）
 const select=shop=>B.nav('shop',{shop,tab:0,spick:null});
 for(const [j,shop] of names.entries()){
   for(const leave of [true,false]){
     const label=shop+(leave?' cancel':' buy');
     select(shop);
     const btn=()=>document.querySelector('[data-a=unlock]');
     if(!btn())throw Error(label);
     const id=btn().dataset.id,cost=B.dataOf(id).cost;
     for(const k in cost)s.mats[k]=cost[k]+8;
     B.render();
     for(let i=0;i<40;i++)btn()?.click();
     if(!A.forging()) throw Error(label+' 開始できない');
     if(leave){document.querySelector('#base .back').click();select(names[(j+1)%names.length])}
     A.updAtelier(2.2);
     if(!!s.own[id]===leave || Object.keys(cost).some(k=>s.mats[k]!==8+(leave?cost[k]:0)))issues.push(label);
     delete s.own[id];records.push(label);
   }
 }
 return [records,issues];
}"""
if __name__=='__main__':
    srv=serve()
    with sync_playwright() as p:
        b=p.webkit.launch(executable_path=p.webkit.executable_path)
        pg=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1')
        pg.wait_for_function('window.__ctx && window.__boot',timeout=90000)
        pg.wait_for_timeout(800)
        tested,issues=pg.evaluate(SHOP)
        print(tested,issues,errors,flush=True)
        assert len(tested)==8 and not issues and not errors
        b.close()
    srv.shutdown()
