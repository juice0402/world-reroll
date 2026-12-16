"""実戦で重なる危険予告とカードを各世界で再現し、UI矩形を検査。画像は tools/out/ のみ。"""
import json, sys
from playwright.sync_api import sync_playwright
from soloField import serve, OUT, launch

SETUP="""async()=>{
  const c=__ctx;
  const {initField,free,sideOf}=await import('./game/field.js');
  const {spawnFoe,clearFoes}=await import('./game/enemies.js');
  const {spawnItem}=await import('./game/drops.js');
  const {warnFx}=await import('./game/fx3d.js');
  const {fillGauge}=await import('./game/roll.js');
  const {budget}=await import('./game/festivalBudget.js');
  const {AIR}=await import('./game/data/tune.js');
  const {airFrame}=await import('./game/atmos.js');
  const {makeRnd}=await import('./engine/core.js');
  const {spawnBoss,checkReso}=await import('./game/adventure.js');
  const {note,updHud}=await import('./game/hud.js');
  window.sceneProbe=({id,mode})=>{
    Math.random=makeRnd(4400);c.rnd=makeRnd(43);
    c.paused=true;
    __newRun(['pick','edge'].includes(mode)?39:30);
    if(!document.getElementById('pause').hidden)throw Error('pause overlay');
    c.lite=mode==='lite';
    clearFoes();initField(id,id,3);
    const p=c.P;
    const point=(ox,oz)=>{
      for(let r=0;r<12;r+=.5)for(let i=0;i<16;i++){
        const x=ox+r*Math.cos(i*Math.PI/8),z=oz+r*Math.sin(i*Math.PI/8);
        if(free(x,z,.3))return [x,z];
      }
      throw Error('field');
    };
    const [x,z]=point(-4,mode==='north'?-17:4);
    p.pos.set(x,0,z);p.hp=p.max*.24;
    if(mode==='edge'){
      let found=false;
      for(let v=-23.5;v<-10&&!found;v++)for(let u=-.5;u>-10;u--){
        if(!free(u,v,.3)||sideOf(u,v)!==0)continue;
        p.pos.set(u,0,v);found=true;break;
      }
      if(!found)throw Error('north edge');
    }
    const dense=['crowd','lite','boss','reso'].includes(mode);
    if(mode==='boss')spawnBoss('bossBoar',1);
    if(mode==='reso')checkReso(1);
    for(let i=0;i<(dense?40:4);i++){
      const a=i*2.4,d=3+i%5*.65;
      const [u,v]=point(x+Math.cos(a)*d,z+Math.sin(a)*d);
      spawnFoe(['boar','bee','shooter'][i%3],id,u,v);
    }
    if(!dense)fillGauge();
    __step(25);
    spawnItem(x+3,z-2,__dims.grass.rare,true);
    warnFx(p.pos.x,p.pos.z,2.4,1.6);
    __step(9);
    note('めずらしい素材を発見');
    const air=airFrame();
    if(!budget.warnings||air>2*AIR.low||(c.lite&&air))throw Error('warning');
    if(!dense&&document.querySelector('#flee').hidden)throw Error('escape');
    if(mode==='boss'||mode==='reso'){
      const bar=document.querySelector('#bossBar'),e=c.bigs[0];
      if(bar.hidden||bar.classList.contains('reso')!==(mode==='reso'))throw Error('boss');
      e.hp=e.max*.4;updHud(0);
      const track=bar.querySelector('i').getBoundingClientRect();
      const fill=bar.querySelector('em').getBoundingClientRect();
      if(track.width<60||fill.height<3||Math.abs(fill.left-track.left)>1||
        Math.abs(fill.width/track.width-.4)>.01)throw Error('boss hp');
    }
    if(mode==='pick'&&!document.querySelector('#signs .boss'))throw Error('boss cards');
    return {air,warning:budget.warnings,busy:budget.busy,enemies:c.foesList.length};
  };
  return Object.keys(__dims);
}"""
READ="""()=>{
  if(!document.getElementById('pause').hidden)throw Error('paused capture');
  const c=__ctx,p=c.P,boxes=[],clashes=[],outside=[];
  const [x,y]=c.cam.project(p.pos.clone().setY(.85));
  const [u,v]=c.cam.project(p.pos.clone().setY(1.5));
  const h=Math.abs(y-v);
  boxes.push(['player',x-h,y-h,x+h,y+h]);
  for(const e of document.querySelectorAll('#hpb,#flee,#note.on,#signs.on .sign,#signs.on .tm,#bossBar,#pauseBtn,#tgtBtn,.rareBanner:not([hidden]),#rollN,#gauge .bar,#tip:not(.off)')){
    const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    if(!r.width||!r.height||s.visibility==='hidden'||Number(s.opacity)<.1)continue;
    const name=e.id||e.classList[0]+(e.dataset.i||'');
    boxes.push([name,r.left,r.top,r.right,r.bottom]);
  }
  for(const [i,[k,l,t,r,b]] of boxes.entries()){
    if(l<-1||t<-1||r>innerWidth+1||b>innerHeight+1)outside.push(k);
    for(const [j,L,T,R,B] of boxes.slice(i+1)){
      const w=Math.min(r,R)-Math.max(l,L),h=Math.min(b,B)-Math.max(t,T);
      if(w>2&&h>2)clashes.push([k,j,Math.round(w),Math.round(h)]);
    }
  }
  const clips=[...document.querySelectorAll('#signs.on .sign:not(.out)')].filter(el=>
    el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1||
    (innerWidth>innerHeight&&el.getBoundingClientRect().bottom-
      el.querySelector('small').getBoundingClientRect().bottom<2)).map(el=>el.innerText);
  return {clashes,outside,boxes,clips};
}"""

def main(web,shots):
    srv=serve()
    OUT.mkdir(exist_ok=True)
    prefix='solo-view-'+('wk' if web else 'cr')
    if '--wide' in sys.argv:
        prefix+='-wide'
    try:
        with sync_playwright() as pw, (OUT/(prefix+'.jsonl')).open('w') as f:
            br=launch(pw,web)
            pg=br.new_page(viewport=dict(width=568,height=320),is_mobile=True,has_touch=True)
            errors=[]
            pg.on('pageerror',lambda e:errors.append(str(e)))
            pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1',timeout=120000)
            pg.wait_for_function('window.__boot && window.__ctx',timeout=120000)
            pg.add_style_tag(content='#tuneBtn,#devInfo{display:none!important}')
            ids=pg.evaluate(SETUP)
            issues=[]
            for w,h in [(568,320),(844,390),(320,568),(430,932),(768,1024),(390,844)]:
                if '--wide' in sys.argv and w<h:
                    continue
                pg.set_viewport_size(dict(width=w,height=h))
                pg.wait_for_timeout(300)
                cases=[(d,m) for d in ids for m in ('danger','crowd')] if w==390 else []
                cases=[('volcano','edge'),('volcano','north'),('snow','lite'),('grass','boss'),('grass','reso'),('gold','danger'),('forest','pick')]+cases
                for d,m in cases:
                    cfg=dict(id=d,mode=m,width=w,height=h)
                    state=pg.evaluate('a=>sceneProbe(a)',cfg)
                    pg.wait_for_timeout(420)
                    name=f'{prefix}-{w}-{d}-{m}'
                    if shots and (m in ('north','boss','pick','edge') or (w==390 and d in ('grass','snow','volcano','gold','garden'))):
                        pg.screenshot(path=str(OUT/(name+'.png')),timeout=120000)
                    result=pg.evaluate(READ)
                    print(json.dumps(dict(**cfg,**state,**result)),file=f,flush=True)
                    print(name,state['warning'],result['clashes'],result['outside'],flush=True)
                    if result['outside'] or result['clashes'] or result['clips']:
                        issues.append((name,result['outside'],result['clashes'],result['clips']))
                    assert not errors,errors[:3]
            pg.evaluate('''()=>{
              sceneProbe({id:'grass',mode:'boss'});__goBase('home');
              if(document.querySelector('#bossBar').getClientRects().length)throw Error('boss leak');
            }''')
            assert not errors,errors[:3]
            br.close()
            assert not issues,issues
    finally:
        srv.shutdown()

if __name__=='__main__':
    main('--web' in sys.argv,'--shots' in sys.argv)
