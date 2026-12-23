"""星図のタップ、枝の保持、リセット、永続化と画面端。"""
from shot import serve, OUT
from soloField import launch
from playwright.sync_api import sync_playwright

def check(p, url):
    js=p.evaluate
    p.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
    def boot():
        p.goto(url,timeout=90000)
        p.wait_for_function('window.__boot',timeout=60000)
        p.add_style_tag(content='#devInfo,#tuneBtn{display:none!important}')
        js("""async()=>{
          window.B=await import('./game/base.js'); window.G=await import('./game/build.js');
          window.T=await import('./game/data/tree.js'); __ctx.stage.renderer.setPixelRatio(.35);
          window.S=__SAVE;window.show=id=>{B.UI.node=id;B.render()};
          window.route=(path,lane)=>{const a=T.TREE.find(p=>p.id===path).nodes;
            return [...a.slice(0,4),...[0,1,3,4,5,7].map(i=>a[4+lane*8+i])].map(n=>n.id)};
          B.nav('tree')
        }""")
        p.wait_for_timeout(750)
    boot()
    js("""()=>{S.exp=G.expFor(33)+78;
        S.tree=Object.fromEntries([...route('atk',0),...route('heal',0).slice(0,-1),'tree_healL2','tree_healL6'].map(id=>[id,1]));
        show('tree_healL7')}""")
    def shot(name):
        p.wait_for_timeout(420)
        p.screenshot(path=OUT/('tree-'+name+'.png'))
    shot('before')
    p.tap('[data-a="star-take"]')
    assert js('T.crowns(S.tree).length')==2
    shot('after')
    boot()
    assert js('T.crowns(S.tree).length')==2
    p.tap('.stTabs [data-id=atk]')
    assert js("B.UI.node==='tree_atkL7'")
    shot('atk')
    p.tap('.stTabs [data-id=heal]')
    p.tap('[data-id=tree_healL1].stNode')
    p.tap('[data-a=star-take]')
    assert js('!!S.tree.tree_healL7 && !S.tree.tree_healL1')
    p.tap('[data-id=tree_healL2].stNode')
    p.tap('[data-a=star-take]')
    assert js('!!B.UI.treeArm')
    p.tap('[data-a=star-reset]')
    assert js('!!S.tree.tree_healL7 && !B.UI.treeArm')
    p.tap('[data-a=star-zoom]')
    assert js("document.querySelector('.stView').scrollLeft>=0 && !!document.querySelector('.stMap.zoom')")
    p.tap('[data-a=star-zoom]')
    for w,h in [(320,568),(390,844),(768,1024),(1180,820),(844,390)]:
        p.set_viewport_size(dict(width=w,height=h))
        for q in ['atk','def','heal','odd','spd','seek']:
            p.tap('.stTabs [data-id='+q+']')
            assert js("""()=>{const v=document.querySelector('.stView');
            return v.clientHeight>70&&v.scrollWidth<=v.clientWidth+1&&
              document.querySelectorAll('.stNode').length===20&&
              document.querySelector('.stActions').getBoundingClientRect().bottom<=innerHeight+1}"""),(w,h,q)
    p.tap('[data-a=star-reset]')
    p.tap('[data-a=star-take]')
    assert js('!Object.keys(S.tree).length')
    print('星図タップと保存 OK')

if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    srv=serve()
    with sync_playwright() as pw:
        b=launch(pw,False)
        p=b.new_context(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,reduced_motion='reduce').new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        check(p,f'http://127.0.0.1:{srv.server_port}/?dev=1')
        assert not errors,errors
        b.close()
    srv.shutdown()
