"""購入→即装備、空き枠、満枠、連携の差分、お気に入りのローカル回帰。"""
from playwright.sync_api import sync_playwright
from shot import serve,OUT
from soloField import launch
import sys

def check(p):
    js=p.evaluate
    def boot():
        p.wait_for_function('window.__boot',timeout=90000)
        p.wait_for_timeout(700)
        js("""async()=>{
          window.B=await import('./game/base.js');window.A=await import('./game/atelier.js');
          window.G=await import('./game/guideRecord.js');window.S=__SAVE;
          __ctx.stage.renderer.setPixelRatio(.8);
          window.tap=(a,id)=>{const e=document.querySelector('#base [data-a="'+a+'"]'+(id?'[data-id="'+id+'"]':''));
            if(!e||e.disabled)throw Error(a+' '+id);e.click()};
        }""")
        p.add_style_tag(content='#devInfo,#tuneBtn{display:none!important}')
    def snap(name):
        p.wait_for_timeout(700)
        js("""async()=>{await Promise.allSettled(base.getAnimations({subtree:true})
          .filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished))}""")
        if '--shot' in sys.argv:p.screenshot(path=str(OUT/('kit-'+name+'.png')),animations='disabled')
        w,h,d=js("[base.scrollWidth,document.querySelector('.bh').scrollWidth,innerWidth]")
        assert w<=d+1 and h<=d,(name,w,h,d)
        if name.startswith("master"):
            assert js("document.querySelector('.abtn').getBoundingClientRect().bottom<=innerHeight+1"),name
    boot()
    js("B.nav('shop',{shop:'scholar',spick:'mend'});tap('star');tap('filter')")
    assert p.locator('.kitEmpty').count()
    p.reload()
    boot()
    js("__newRun();__ctx.bag={leaf:15};__ctx.R.roll=30;__ctx.onReturn()")
    p.wait_for_timeout(700)
    assert '★' in p.inner_text('.rsNews')
    js("tap('news')")
    assert p.locator('.rsGood').first.get_attribute('data-id')=='mend'
    js("tap('toshop','mend')")
    snap('shop')
    assert p.locator('.kitStar').get_attribute('aria-pressed')=='true'
    js("tap('filter')")
    assert js("Array.from(document.querySelectorAll('.acell')).every(e=>B.canBuy(e.dataset.id))")
    js("tap('spick','mend');tap('unlock');A.updAtelier(2.5)")
    assert js("S.own.mend && !B.UI.buyOnly && S.mats.leaf===0")
    snap('wear')
    js("""()=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw Error('保存不可')};
      try{tap('wear')}finally{Storage.prototype.setItem=set}
    }""")
    assert js("S.skills[0]==='shock'&&!S.skills[1]")
    js("tap('wear')")
    assert js("B.UI.page==='shop' && S.skills.join()==='shock,mend,'")
    js("S.skills[2]='shell';S.own.shell=S.own.trail=1;S.custom[0]='sharp';tap('spick','trail');tap('wear')")
    assert js("tap('swap');S.skills.join()==='shock,mend,shell'")
    assert p.locator('.kitSlot').count()==3
    assert '雷の切っ先' in p.inner_text('.kitSlot:first-child')
    snap('slots')
    js("()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,350)))")
    js("tap('swap')")
    assert js("S.skills.join()==='trail,mend,shell'")
    js("B.nav('chg',{slot:'skill0',pick:'shock',wk:'all'})")
    assert '成立' in p.inner_text('.kitCompare')
    snap('compare')
    js("tap('filter')")
    assert not p.locator('.cell.lock').count()
    js("tap('equip');B.nav('gear');tap('stats');tap('links')")
    assert not p.locator('.syCard[open]').count()
    snap('links')
    js("document.querySelector('.syCard summary').click()")
    snap('link')
    js("tap('close');B.nav('shop',{shop:'jeweler',tab:0,spick:'featherPin'});S.own.featherPin=1;B.render();tap('wear')")
    assert js("S.gear.acc.join()==='luckyCharm,featherPin'")
    js("tap('shelf')")
    assert '癒やしの光' in p.inner_text('#sList')
    js("tap('close')")
    for w,h in [(320,568),(390,844),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        js("B.nav('shop',{shop:'master',tab:0,spick:null})")
        snap('master'+str(w))
        js("B.nav('chg',{slot:'acc0',pick:'featherPin'})")
        snap('acc'+str(w))
    print('OK 空き・満枠・保存失敗・連携差分・絞り込み・お気に入り・帰還通知・画面幅')

if __name__=='__main__':
    server=serve()
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        b=launch(pw,'--web' in sys.argv)
        page=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/?dev=1')
        check(page)
        assert not errors,errors
        b.close()
    server.shutdown()
