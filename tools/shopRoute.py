"""装備→各店→保存失敗→買い直し→装着→戻る→再起動。通常セーブを隔離したブラウザで確認。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

CHECK = """async()=>{
  const B=await import('./game/base.js'), {UI:u}=B, A=await import('./game/atelier.js');
  const {SAVE:s,save}=await import('./game/build.js'), key='world-reroll.save.v1';
  const click=(a,i)=>{
    const e=document.querySelector('#base [data-a='+a+']'+(i==null?'':'[data-i="'+i+'"]'));
    if(!e || e.disabled) throw Error(a+' '+u.page);
    e.click();
  };
  const {snapshot}=await import('./game/preset.js');
  const saved=[];
  function register(i){
    B.nav('gear'); click('presets'); click('psave',i); click('close');
    saved.push(JSON.stringify(snapshot(s)));
  }
  register(0);
  for(const [page,slot,hole,id] of [
    ['chg','skill2',0,'mend'],['det','acc1',0,'featherPin'],['cus','armor',1,'keen'],
    ['chg','special',0,'heal'],['chg','weapon',0,'ironSpear']
  ]){
    const check=(ok,step)=>{if(!ok)throw Error([id,step,u.page,u.slot,u.hole].join(' '))};
    B.nav(page,{slot,hole,pick:id,cpick:id,wk:'all'});
    click('toshop');
    check(u.page==='shop' && u.spick===id,'入店');
    const cost=B.dataOf(id).cost;
    Object.assign(s.mats,cost); save(); B.render();
    const prev=Storage.prototype.setItem, before=localStorage.getItem(key);
    Storage.prototype.setItem=function(k,v){
      if(k===key)throw Error('書き込み不可');
      return prev.call(this,k,v);
    };
    try {click('unlock'); A.updAtelier(2.3)} finally {Storage.prototype.setItem=prev}
    check(!s.own[id] && JSON.stringify(s)===before && localStorage.getItem(key)===before,'保存失敗');
    check(document.querySelector('#btoast').textContent.includes('保存できません'),'通知');
    click('unlock'); A.updAtelier(2.3);
    check(s.own[id] && Object.keys(cost).every(k=>s.mats[k]===0),'素材');
    click('wear');
    check((page==='cus'?s.custom[B.holesOf(slot)[hole]]:B.cur(slot))!==id,'解放の連打で装備しない');
    await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,350)));
    click('wear');
    const worn=page==='cus'?s.custom[B.holesOf(slot)[hole]]:B.cur(slot);
    check(u.page==='shop' && worn===id && u.spick===id,'店で装着');
    click('back'); check(u.page===page && u.slot===slot && u.hole===hole,'装備に戻る');
    if(id==='featherPin')register(1);
  }
  register(2);
  const stock=JSON.stringify([s.own,s.mats]);
  for (const i of [0,2,1,0,1,2]){
    click('presets'); click('pload',i);
    if(JSON.stringify(snapshot(s))!==saved[i] || JSON.stringify([s.own,s.mats])!==stock)
      throw Error('プリセット切替 '+i);
  }
}"""

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as pw:
        for web in ([False] if "--chromium" in sys.argv else [True,False]):
            b=launch(pw,web)
            p=b.new_page(viewport=dict(width=390,height=844))
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1')
            p.wait_for_function('window.__boot',timeout=90000)
            p.wait_for_timeout(800)
            p.evaluate(CHECK)
            p.reload()
            p.wait_for_function('window.__boot',timeout=90000)
            s=p.evaluate('window.__SAVE')
            assert s['gear']['weapon']=='ironSpear' and s['special']=='heal'
            assert s['skills']==['shock',None,'mend'] and s['gear']['acc']==['luckyCharm','featherPin']
            assert s['custom']==[None]*3+['keen']+[None]*4
            assert not errors,errors
            print(b.browser_type.name,'4店舗・5経路・プリセット3枠 OK',flush=True)
            b.close()
    srv.shutdown()
