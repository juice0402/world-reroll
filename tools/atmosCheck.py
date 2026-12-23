"""世界と冒険終了後の記録、称号の開示、救済、画面幅を確認。"""
from shot import serve, OUT
from playwright.sync_api import sync_playwright
import sys

def run(pg,port,shots):
    pg.goto(f'http://127.0.0.1:{port}/index.html?scene=start&dev=1')
    pg.wait_for_function('window.__boot && window.__ctx')
    def capture(name):
        if shots:
            pg.wait_for_timeout(1800)
            pg.screenshot(path=str(OUT/(name+'.png')),timeout=150000)
    print(pg.evaluate("""async()=>{
      const c=__ctx;c.paused=true;
      document.querySelectorAll('#tuneBtn,#devInfo').forEach(el=>el.style.display='none');
      const {visit,trophy}=await import('/game/results.js');
      const {recordFoe}=await import('/game/guideRecord.js');
      const {DIMS}=await import('/game/data/dims.js');
      const {WEATHER}=await import('/game/data/atmos.js');
      if(!Object.keys(DIMS).every(id=>WEATHER[id]))throw Error('missing dim');
      const {airFrame}=await import('/game/atmos.js');
      const {F}=await import('/game/field.js');
      const {AIR}=await import('/game/data/tune.js');
      const {budget}=await import('/game/festivalBudget.js');
      const old=F.sides.map(s=>s.dim),lite=c.lite,busy=budget.busy;
      c.lite=false;
      for(const id of Object.keys(DIMS)){
        F.sides.forEach(s=>s.dim=id);
        const n=airFrame();
        if(!n||n>AIR.cap)throw Error('air '+id+' '+n);
      }
      budget.busy=true;
      if(airFrame()>2*AIR.low)throw Error('busy');
      budget.busy=busy;c.lite=true;
      if(airFrame())throw Error('lite');
      c.lite=lite;
      F.sides.forEach((s,i)=>{s.dim=old[i];s.state='warn'});
      if(airFrame())throw Error('warning');
      F.sides.forEach(s=>s.state='ok');airFrame();
      ['snow','forest','garden','crystal','home'].forEach((id,i)=>visit(i+1,id));
      c.bag={leaf:23,prism:2,starShard:3,sand:15};
      c.R.roll=11;c.kills=c.REP.kills=326;
      trophy({big:{boss:1},d:{}});trophy({d:{rareRank:1}});
      recordFoe('lantern');c.onReturn();
      return __SAVE.last;
    }"""),flush=True)
    assert pg.locator('.rsPath>div').count()==5
    assert pg.locator('.rtop.ok').count()==1
    assert '宵の灯守' not in pg.locator('[data-prizes]').inner_text()
    assert '件' in pg.locator('[data-prizes]').inner_text()
    assert pg.evaluate('!__SAVE.last.path && __SAVE.last.got===43')
    for w,h in [(320,568),(1024,768),(390,844)]:
        pg.set_viewport_size({'width':w,'height':h})
        assert pg.evaluate('''()=>{
          const y=tag=>{
            const el=document.querySelector('.rsPrizes '+tag);
            const dot=document.createElement('span');dot.style.display='inline-block';el.prepend(dot);
            const top=dot.getBoundingClientRect().top;dot.remove();return top;
          };
          return Math.abs(y('small')-y('b'))<.1;
        }'''),w
    capture('atmos-win')
    pg.evaluate("document.querySelector('[data-prizes]').click()")
    assert '宵の灯守' in ''.join(pg.locator('.gdRecent').all_inner_texts())
    assert pg.evaluate("""()=>{
      const d=document.querySelector('#fieldGuide');
      const rows=[...d.querySelectorAll('.gdList button')];
      rows.find(b=>b.textContent.includes('そろいの景色')).click();
      return !d.innerText.includes('世界を重ねる者') && d.innerText.includes('左右が同じ') &&
        d.innerText.includes('宵の灯守') && d.querySelector('[data-wear]').disabled;
    }""")
    capture('atmos-clue')
    mats=pg.evaluate("""async()=>{
      document.querySelector('[data-close]').click();__newRun();
      const {MAT_IDS}=await import('/game/base.js');
      __ctx.bag=Object.fromEntries(MAT_IDS.map(k=>[k,2]));
      __ctx.R.roll=4;__goBase('res');return MAT_IDS.length;
    }""")
    pg.wait_for_timeout(650)
    pg.click('[data-a=reward]')
    pg.wait_for_timeout(800)
    assert pg.locator('[data-a=rpick]').count()==mats   # 素材の 数は 表から（素材を 足しても 落ちない）
    capture('atmos-loss')
    for w,h in [(320,568),(1024,768),(390,844)]:
        pg.set_viewport_size({'width':w,'height':h})
        pg.wait_for_timeout(450)
        assert pg.evaluate("""()=>{
          const base=document.querySelector('#base');
          return base.scrollWidth<=innerWidth+1 && document.querySelector('.mtiles').scrollWidth<=innerWidth;
        }"""),(w,h)
    pg.evaluate("""()=>{document.querySelector('[data-a=rpick]').click();document.querySelector('[data-a=rkeep]').click()}""")
    assert pg.evaluate("!__SAVE.pend && __SAVE.last.got===2 && Object.keys(__SAVE.last.bag).length===1")
    print('14世界・リザルト・秘密の称号・救済・画面幅 OK',flush=True)

if __name__=='__main__':
    OUT.mkdir(exist_ok=True);srv=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page(viewport={'width':390,'height':844})
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        run(pg,srv.server_port,'--shots' in sys.argv)
        assert not errors,errors
        b.close()
    srv.shutdown()
