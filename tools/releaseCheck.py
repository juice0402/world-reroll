"""同じ保存先の2画面、救済の中断、旧戦績からの引き継ぎ。使い捨ての保存先だけで試す。"""
import json
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

def records(page):
    return page.evaluate("""async()=>{
      const {KEY}=await import('./game/build.js'), {key}=await import('./game/guideRecord.js');
      return [KEY,key].map(k=>JSON.parse(localStorage.getItem(k)));
    }""")

def check(browser,url):
    context=browser.new_context(viewport={'width':320,'height':568},has_touch=True)
    errors=[]
    def boot(page=None):
        if page is None:
            page=context.new_page()
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto(url,timeout=90000)
        else:
            page.reload(timeout=90000)
        page.wait_for_function('window.__boot && window.__SAVE',timeout=90000)
        return page

    a=boot()
    a.evaluate("""async()=>{
      const b=await import('./game/build.js');
      b.SAVE.mats.leaf=10; b.SAVE.exp=1234.5;
      b.SAVE.last={roll:2,ok:false,bag:{leaf:10},lost:{},kills:5,
        dmg:[null,['shock',26],{},['broken']],fires:[['shock',3],null]};
      b.save();
    }""")
    boot(a)
    assert a.evaluate("""async()=>{
      const {repHtml}=await import('./game/base.js');
      const report=repHtml(__SAVE.last);
      return report.includes('26') && report.includes('3回') && __SAVE.last.bag.leaf===10;
    }""")
    with a.expect_download() as saved:
        a.evaluate("""async()=>{
          const box=document.createElement('div');
          box.innerHTML='<section></section><div class="webActions"></div>';
          (await import('./game/browserSave.js')).setupTransfer(box,false);
          box.querySelector('button').click();
        }""")
    packet=json.loads(saved.value.path().read_text())
    assert packet['save']['exp']==1234.5 and packet['save']['last']['dmg']==[['shock',26]]
    assert packet['save']['last']['fires']==[['shock',3]]
    b=boot()
    a.evaluate("""async()=>{
      const build=await import('./game/build.js'), guide=await import('./game/guideRecord.js');
      build.SAVE.unlock=10; build.SAVE.mats.leaf=35;
      build.save();guide.reachRoll(11);
    }""")
    b.wait_for_selector('#saveConflict[open]',timeout=90000)
    # 再読込専用のタブでは初タップに伴う曲の取得も止まっている。
    assert b.evaluate("""async()=>{
      const {getBytes}=await import("./game/bgmStore.js");
      try { await getBytes("/assets/bgm/home-yu.mp3"); return false; }
      catch(e) { return e.name==="AbortError"; }
    }""")
    assert not a.locator('#saveConflict').count()
    before=records(a)
    assert before[0]['mats']['leaf']==35 and before[1]['roll']==11
    # 画面を閉じる直前の設定保存や称号変更でも上書きしない。
    assert b.evaluate("""async()=>{
      const build=await import('./game/build.js'), guide=await import('./game/guideRecord.js');
      __SAVE.opt.orb=0; guide.wear('rookie');
      return build.save()===false && guide.notSaved() && document.querySelectorAll('#saveConflict').length===1;
    }""")
    assert records(b)==before
    b.bring_to_front()
    with b.expect_navigation(wait_until="commit",timeout=90000):
        b.locator('#saveConflict button').click(timeout=90000,no_wait_after=True)
    b.wait_for_function('window.__boot && window.__SAVE',timeout=90000)
    assert b.evaluate('__SAVE.unlock===10 && __SAVE.mats.leaf===35 && !document.querySelector("#saveConflict")')
    # 図鑑だけの更新でも、古い側が救済を確定して古い所持品に戻せないこと。
    b.evaluate("""async()=>{
      const g=await import('./game/guideRecord.js');
      g.reachRoll(12);
    }""")
    a.wait_for_selector('#saveConflict[open]',timeout=90000)
    assert a.evaluate("""async()=>{
      __SAVE.pend={bag:{leaf:2},slots:1};
      return !(await import('./game/build.js')).saveRescue(['leaf']) && !!__SAVE.pend;
    }""")
    assert records(b)[0]==before[0] and records(b)[1]['roll']==12
    a.close()

    # 終了直後の再読込、確定失敗からの再試行、二重押し。
    b.evaluate("""()=>{
      __newRun(0); __ctx.R.roll=4; __ctx.bag={leaf:6,prism:2}; __endRun();
    }""")
    boot(b)
    assert b.evaluate("base.dataset.p==='res' && __SAVE.pend.bag.prism===2")
    assert b.evaluate("""async()=>{
      const build=await import('./game/build.js'), write=Storage.prototype.setItem;
      Storage.prototype.setItem=()=>{throw Error('保存不可')};
      try { if(build.saveRescue(['leaf']))return false; }
      finally { Storage.prototype.setItem=write; }
      return __SAVE.mats.leaf===35 && !!__SAVE.pend && build.saveRescue(['leaf']) && !build.saveRescue(['leaf']);
    }""")
    boot(b)
    assert b.evaluate('!__SAVE.pend && __SAVE.mats.leaf===41 && __SAVE.last.lost.prism===2')
    context.close()
    # 新しい保存先で、実際に書き出した小数経験値を通常の初回画面から引き継ぐ。
    dest=browser.new_page(viewport={'width':320,'height':568},has_touch=True)
    dest.on('pageerror',lambda error:errors.append(str(error)))
    dest.goto(url.split('?')[0],timeout=90000)
    dest.locator('[data-web=import]').click()
    picker=dest.locator('#browserDialog input[type=file]')
    for exp in [-0.5,1000000001,1234.5]:
        packet['save']['exp']=exp
        picker.set_input_files({'name':'save.json','mimeType':'application/json','buffer':json.dumps(packet).encode()})
        if exp!=1234.5:
            dest.locator('#browserDialog section').filter(has_text='読み込めません').wait_for()
            assert records(dest)[0] is None
    dest.get_by_role('button',name='この記録で始める').click()
    dest.wait_for_selector('#base[data-p=home]',timeout=90000)
    restored=records(dest)[0]
    assert restored['exp']==1234.5 and restored['last']['dmg']==[['shock',26]]
    dest.close()
    assert not errors,errors
    print(browser.browser_type.name,'旧戦績・書出と引き継ぎ・別画面の上書き防止・再読込・救済 OK')

if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            for web in ([True] if '--web' in sys.argv else [False] if '--chrome' in sys.argv else [True,False]):
                br=launch(pw,web)
                try:
                    check(br,f'http://127.0.0.1:{server.server_port}/?dev=1')
                finally:
                    br.close()
    finally:
        server.shutdown()
