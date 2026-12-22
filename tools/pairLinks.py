"""ローカル2画面で、同じペア連携が両席で距離・ダウンに追従するか確認。"""
from pairRevive import start,put,until,down,sync_playwright
from soloField import launch
import sys

fire="""async (rescue)=>{
  const {calc}=await import('/game/build.js');
  const {initProc,updProc,emit}=await import('/game/proc.js');
  const s=structuredClone(__SAVE);
  s.gear.acc=[rescue?'heartLocket':'killClock',null];
  s.custom=[rescue?'vital':'focus'];
  s.special=rescue?'aurora':'starBless';
  __ctx.B=calc(s); __ctx.B.S.atk=0;
  initProc(); updProc(.01);
  emit('ultimate',{origin:'sp'},1);
  return __ctx.REP.fires[rescue?'link_lifeline':'link_twilight']||0;
}"""
with sync_playwright() as pw:
    br=launch(pw,'--webkit' in sys.argv)
    errors=[]
    a,b,pages,_=start(br,errors)
    for x,far in [(8,True),(-3,False)]:
        put(a,-4,6);put(b,x,6)
        for p in pages:
            until(pages,p,"()=>{const m=__ctx.formationMate();return m&&!m.down&&Math.abs(m.pos.x-__ctx.P.pos.x)"+('>7' if far else '<2')+"}",'距離')
            assert p.evaluate(fire,False)==int(far)
            assert not p.evaluate(fire,True)
    down(b)
    until(pages,a,'()=>__ctx.formationMate()?.down','救援')
    assert a.evaluate(fire,True)==1
    assert not b.evaluate(fire,True)
    assert not errors,errors
    br.close()
    print('ペア連携 両席・距離・ダウン OK')
