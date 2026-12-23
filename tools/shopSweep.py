"""全店を同じセーブで巡る長めの試験。WebKit、または --chrome。素材と入荷条件は試験用に用意する。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

SETUP="""async()=>{
  const B=await import('./game/base.js'), A=await import('./game/atelier.js'), s=__SAVE;
  const G=await import('./game/guideRecord.js'), {KING}=await import('./game/data/legend.js');
  const {BOSS_IDS}=await import('./game/data/bosses.js'), {STOCK}=await import('./game/data/catalog.js');
  G.reachRoll(Math.max(...STOCK.values())); G.beginGuideRun();
  for(const id of [...BOSS_IDS,KING]) G.recordFoe(id);
  G.finishGuideRun({},true,0);
  const $=q=>document.querySelector('#base '+q), seen=new Set();
  // 購入で並びが変わるので、訪問対象だけは開始時点で固定。
  const catalog=Object.fromEntries(Object.keys(B.SHOP_TABS).map(shop=>[shop,B.shopStock(shop)]));
  window.testTab=([shop,tab,from])=>{
    const ids=catalog[shop][tab][1];
    B.nav('shop',{shop,tab,spick:null});
    for(const id of ids.slice(from,from+10)){
      if(seen.has(id))throw Error('重複 '+id);
      seen.add(id);
      const cost=B.dataOf(id).cost||{};
      Object.assign(s.mats,cost);
      $('.acell[data-id="'+id+'"]').click();
      if($('#aShow').dataset.id!==id)throw Error('展示 '+id);
      for(const el of document.querySelectorAll('.ainfo h3,.amat small,.amat strong,.abtn button')){
        if(el.clientWidth && el.scrollWidth>el.clientWidth+2)throw Error('横幅 '+id+' '+el.textContent);
      }
      if(!s.own[id]){
        const b=$('[data-a=unlock]');
        if(!b || b.dataset.id!==id || b.classList.contains('off'))throw Error('解放ボタン '+id);
        b.click(); A.updAtelier(2.4);
        if(!s.own[id] || Object.keys(cost).some(k=>s.mats[k]!==0))throw Error('素材 '+id);
      }else A.updAtelier(.04);
      if($('[data-a=wear]')?.dataset.id!==id)throw Error('装備ボタン '+id);
    }
    $('.back').click();
    return [...seen];
  };
  return Object.keys(B.SHOP_TABS).flatMap(shop=>B.shopStock(shop).map(([,ids],i)=>[shop,i,ids.length]));
}"""

def check(p):
    tabs=p.evaluate(SETUP)
    ids=[]
    for shop,tab,total in tabs:
        for j in range(0,total,10):
            ids=p.evaluate('args=>testTab(args)',[shop,tab,j])
        print(shop,tab,total,flush=True)
    p.reload()
    p.wait_for_function('window.__boot',timeout=90000)
    owned=p.evaluate('Object.keys(__SAVE.own).filter(id=>__SAVE.own[id])')
    assert ids and set(owned)==set(ids),set(owned)^set(ids)
    print('再起動後',len(owned),'品 OK',flush=True)

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            b=launch(pw,'--chrome' not in sys.argv)
            p=b.new_page(viewport=dict(width=320,height=568))
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1',timeout=90000)
            p.wait_for_function('window.__boot',timeout=90000)
            p.wait_for_timeout(850)
            check(p)
            assert not errors,errors
            b.close()
    finally:
        srv.shutdown()
