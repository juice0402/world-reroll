"""python3 tools/downHud.py（iPad mini相当）。--pair は pairRevive.py と同じローカルサーバーで実行。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve, OUT
from soloField import launch
from rareCheck import names

def pair(b,seat):
    from pairRevive import start, step, put, until, down
    errors=[]
    a,g,pages,_=start(b,errors)
    fallen,other=pages[seat],pages[1-seat]
    put(a,-6,5)
    put(g,6,5)
    step(pages,5,3)
    down(fallen)
    step(pages,5,3)
    assert fallen.evaluate('__ctx.P.wait && __ctx.P.down')
    a.evaluate('()=>{__ctx.R.post=true;__ctx.R.gauge=1;__step(1)}')
    until(pages,g,"__ctx.R.phase==='warn'",'投票',n=2)
    step(pages,26)
    for p in pages:
        assert p.locator('#app.sealed .sign:visible:enabled').count()==3
        assert not p.locator('#giveUp').is_visible()
        assert not p.locator('#revive').is_visible()
    k=fallen.evaluate("__ctx.R.cands.indexOf('home')")
    assert k>=0
    for idx in ([(k+1)%3,k] if seat==0 else [k,(k+1)%3]):
        fallen.locator('.sign').nth(idx).tap(timeout=15000)
        pick=fallen.evaluate('__ctx.R.pick')
        assert pick==fallen.evaluate('__ctx.R.cands')[idx]
        until(pages,other,'id=>__ctx.R.mate===id','投票反映',arg=pick,n=1,tries=25)
        step(pages,1)
        assert other.locator('.sign.mate').nth(0).get_attribute('data-i')==str(idx)
    assert fallen.evaluate('__ctx.P.wait && __ctx.P.down')
    a.evaluate('()=>{__ctx.R.t=__ctx.R.warn;__step(1)}')
    until(pages,g,"__ctx.R.phase==='escape'",'退避',n=2)
    step(pages,2)
    assert all(p.evaluate("id=>__ctx.R.pick===id && !document.querySelector('#app.sealed')",pick) for p in pages)
    # 帰還の門に決まったら、蘇生せず味方の入場を待つ。
    for sel in ['#giveUp','#revive']:
        assert fallen.locator(sel).is_visible()==(pick!='home')
    assert not errors, errors
    print('投票・変更・決定後の表示 OK',seat,flush=True)

def tablet(b):
    s=serve()
    try:
        p=b.new_page(viewport=dict(width=768,height=1024),device_scale_factor=2,has_touch=True,is_mobile=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(f'http://127.0.0.1:{s.server_port}/?scene=start&dev=1')
        p.wait_for_function('window.__boot')
        p.evaluate('__ctx.paused=true;__ctx.stage.renderer.setPixelRatio(.5)')
        for w,h in [(768,1024),(1024,768),(768,930)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.wait_for_function('w=>__ctx.cam.v.w===w',arg=w)
            # 検査用の敵はプレイヤーの2マス奥。横長でも頭が画面内になるよう中央に合わせる。
            p.evaluate("()=>{const c=__ctx,v=c.P.pos.clone();v.z-=2;c.cam.follow(v,1)}")
            names(p)
            p.evaluate("()=>__ctx.cam.follow(__ctx.P.pos,1)")
            print(w,p.evaluate("""async()=>{
              const c=__ctx, {w,h}=c.cam.v;
              const {track}=await import('/game/rareShow.js');
              const {M}=await import('/game/mate.js');
              const {updateMarks}=await import('/game/partyMark.js');
              const {clearFoes,drawFoes}=await import('/game/enemies.js');
              const e=__foe('greatOwl','forest',c.P.pos.x,c.P.pos.z);
              e.drop=e.y=0;e.big={reso:true};
              const project=()=>c.cam.project(c.P.pos.clone().set(e.x,2,e.z))[0];
              const x0=project();e.x++;const slope=project()-x0;
              for(const f of [.5,.13,.87,.04,.96,1.2,.5]){
                e.x+=(w*f-project())/slope;
                drawFoes();track(e);
                const r=e.marker.getBoundingClientRect();
                if(f>1){if(!e.marker.far)throw Error('arrow');continue;}
                const want=Math.min(w-4-r.width/2,Math.max(4+r.width/2,project()));
                if(e.marker.far||Math.abs(r.x+r.width/2-want)>1)throw Error('x '+[f,r.x,r.width,want]);
              }
              e.marker.remove();clearFoes();
              c.pair=M.on=true;M.down=false;M.health=.7;
              const m=document.getElementById('partner');
              for(const x of [-100,w+100]){
                updateMarks(w,h,(u,y)=>y>1?[x,h/2]:[w/2,h/2],false,false);
                if(!m.classList.contains('outside')||!m.querySelector('svg')||m.hidden)throw Error('face');
              }
              return '左右・端・方向 OK';
            }"""),flush=True)
            p.locator('#partner').screenshot(path=str(OUT/f'downHud-{w}.png'))
            p.evaluate('__ctx.pair=false')
        assert not errors,errors
        p.close()
    finally:
        s.shutdown()

if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        b=launch(pw,'--webkit' in sys.argv)
        if '--pair' in sys.argv:
            for seat in [0,1]: pair(b,seat)
        else: tablet(b)
        b.close()
