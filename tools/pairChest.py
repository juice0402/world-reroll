"""ローカル2画面で逃走の共有、同時攻撃、子箱と報酬の一意性を点検。"""
from pairRevive import start,step,until,same
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    errors=[]
    a,b,pages,_=start(br,errors)
    for pg in pages:
        pg.evaluate("""()=>{__ctx.fest.dropChest=false;__ctx.fest.nextPower=Infinity;
          window.box=()=>__ctx.foesList.find(e=>e.box&&!e.box.child);
          window.k0=__ctx.kills;__ctx.P.atkT=999}""")
    a.evaluate("""async()=>{
      const {treasurePicker}=await import('/game/outerTreasure.js');
      const p=treasurePicker(__ctx.foesList)('chest',.1);
      const e=__foe('chest',p.dim,p.x,p.z);e.y=e.drop=0;
      e.box.mimic=true;e.box.gifts=['rage','fate'];__step(1)
    }""")
    until(pages,b,'!!box()','出現',n=2)
    print(same(a,b,pages,'box().box','箱'),flush=True)
    b.evaluate("__hit(box(),99999,0,0,'atk')")
    until(pages,b,'!!box().run','逃走',n=2)
    assert a.evaluate('box().run>0&&__ctx.kills===k0')
    step(pages,5,3)
    for pg in pages:
        pg.evaluate("__hit(box(),99999,0,0,'atk')")
    until(pages,b,"__ctx.fest.active.rage>0&&__ctx.foesList.filter(e=>e.box?.child).length===3",'報酬',n=2)
    step(pages,3,2)
    for pg in pages:
        assert pg.evaluate("""__ctx.kills===k0+1 && __ctx.fest.power===3 &&
          __ctx.fest.notices.filter(o=>o.text.includes('運命')).length===1 &&
          __ctx.foesList.filter(e=>e.box?.child).length===3""")
    assert same(a,b,pages,'__ctx.foesList.filter(e=>e.box?.child).map(e=>[e.id,e.box]).sort()','子箱')
    assert not errors,errors
    print('ペア逃走・同時攻撃・報酬・子箱 OK')
    br.close()
