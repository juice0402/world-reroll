"""実タップ・画面幅・連打・端末内のお気に入りを一時ブラウザで検査。"""
from shot import serve
from soloField import launch
from playwright.sync_api import sync_playwright
import sys

def check(p,url):
    p.set_default_timeout(45000)
    js=p.evaluate
    def boot():
        p.wait_for_function('window.__boot',timeout=90000)
        js("""async()=>{
          window.B=await import('./game/base.js');window.A=await import('./game/atelier.js');
          window.S=__SAVE;__ctx.stage.renderer.setPixelRatio(.3);
          window.tap=a=>document.querySelector('#base [data-a="'+a+'"]').click();
          window.key='world-reroll.favorites.v1'
        }""")
        p.wait_for_timeout(650)
    p.goto(url,timeout=90000)
    boot()
    p.tap('[data-p=gear]')
    p.tap('.kp[data-id=scholar]')
    p.tap('.acell[data-id=mend]')
    p.tap('.kitStar')
    assert js("JSON.parse(localStorage.getItem(key)).join()==='mend'")
    p.reload()
    boot()
    p.tap('[data-p=gear]')
    p.tap('.kp[data-id=scholar]')
    p.tap('.kitShelf')
    p.tap('.kitLine[data-id=mend]')
    assert js("document.querySelector('.kitStar').getAttribute('aria-pressed')==='true'")
    p.tap('.kitShelf')
    p.tap('.kitLine[data-id=mend]')
    p.tap('.bh .back')
    assert js("B.UI.page==='gear'")
    p.tap('.kp[data-id=smith]')
    p.tap('.kitShelf')
    peer=p.context.new_page()
    peer.goto(url.split('?')[0]+'game/base.css')
    peer.evaluate("localStorage.setItem('world-reroll.favorites.v1',JSON.stringify(['mend','trail','missing','mend']))")
    p.wait_for_function("document.querySelectorAll('.kitLine').length===2")
    peer.close()
    p.tap('.kitLine[data-id=trail]')
    p.tap('.kitStar')
    assert js("JSON.parse(localStorage.getItem(key)).join()==='mend'")
    p.tap('.bh .back')
    assert js("B.UI.page==='gear'")
    print('星の登録・再起動・別タブ更新・解除・同店と他店の戻り OK',flush=True)
    assert js("""()=>{
      B.nav('shop',{shop:'scholar',spick:'mend',tab:0});
      const get=Storage.prototype.getItem;
      Storage.prototype.getItem=()=>{throw Error('読込不可')};
      try{tap('star')}finally{Storage.prototype.getItem=get}
      return JSON.parse(localStorage.getItem(key)).join()==='mend'
    }""")
    actual=js("""()=>{
      S.mats.leaf=15;B.render();tap('unlock');A.updAtelier(2.4);
      for(let i=0;i<10;i++)tap('wear');
      return [S.own.mend,S.skills,S.mats.leaf,B.UI.page]
    }""")
    assert actual[:3]==[1,["shock",None,None],0],actual
    js("()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,450)))")
    p.tap('.awear')
    assert js("S.skills.join()==='shock,mend,'")
    assert js("""()=>{
      S.own.trail=1;B.nav('chg',{slot:'skill0',pick:'trail'});
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw Error('保存不可')};
      try{tap('equip')}finally{Storage.prototype.setItem=set}
      if(S.skills[0]!=='shock')return false;
      tap('equip');tap('off');return S.skills[0]==='trail'
    }""")
    js("()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,400)))")
    p.tap('[data-a=off]')
    assert js("S.skills[0]===null")
    print('保存不可・連打・意図した装備解除 OK',flush=True)
    for w,h in [(320,568),(360,640),(375,667),(390,844),(844,390),(1024,768),(1590,983)]:
        p.set_viewport_size(dict(width=w,height=h))
        for shop in ['master','smith','jeweler','scholar']:
            js("""shop=>{B.nav('shop',{shop,tab:0,spick:null});base.getAnimations({subtree:true})
                .filter(a=>a.effect.getTiming().iterations!==Infinity).forEach(a=>a.finish())}""",shop)
            bad=js("""()=>[...document.querySelectorAll('.bh button,.abtn button,.atabs button')].filter(e=>{
              e.scrollIntoView({block:'nearest',behavior:'instant'});
              const r=e.getBoundingClientRect(),node=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
              return r.width<39 || r.left<0 || r.right>innerWidth+1 || !e.contains(node)
            }).map(e=>[e.className,e.innerText])""")
            assert not bad,(w,shop,bad)
        print(w,h,'4店 タップ位置 OK',flush=True)
    p.tap('.kitShelf')
    p.tap('.kitLine[data-id=mend]')
    assert js("B.UI.spick==='mend'")
    p.tap('.kitStar')
    p.tap('.kitShelf')
    assert p.locator('.kitNoStar').count()==1

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as pw:
        b=launch(pw,'--web' in sys.argv)
        p=b.new_context(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,reduced_motion='reduce').new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        check(p,f'http://127.0.0.1:{srv.server_port}/?dev=1')
        assert not errors,errors
        b.close()
    srv.shutdown()
