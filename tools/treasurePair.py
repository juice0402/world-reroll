"""ローカルの部屋で離れた2人の宝箱、再接続・開封と報酬を比較。"""
from pairAudit import API,room
from pairFour import step,same,begin
from pairSyncAudit import cut,restore
from shot import serve
from playwright.sync_api import sync_playwright

PREP="""async side=>{
  const {free,sideOf}=await import('/game/field.js');
  const {beginEvent}=await import('/game/festival.js');
  const {tickWorld}=await import('/game/net/world.js');
  const {fillChest}=await import('/game/chest.js');
  const c=__ctx;
  window.probe={net(n){for(let i=0;i<n;i++)tickWorld(.05)}};
  c.B.S.magnet=0;c.P.iT=100;
  for(let z=0;z<12;z++)if(free(side*2,z,.4)){c.P.pos.set(side*2,0,z);break}
  c.fest.ids=[];c.fest.dropChest=false;c.fest.nextPower=Infinity;
  window.boxes=()=>q.alive().filter(e=>e.d.loot)
    .map(e=>[e.id,e.x,e.z,e.festival,e.pal.a,sideOf(e.x,e.z),e.box]).sort((a,b)=>a[0]-b[0]);
  window.festival=()=>{
    beginEvent(c.fest,['rainbow']);
    // 核と星4個を検査するため、逃走・王の宝庫・追加の箱がない抽選に固定。
    if(!c.puppet)for(const e of c.foesList)if(e.d.loot){
      const rolls=[.5,.5,.01,.99];fillChest(e,()=>rolls.shift(),false,true);
    }
  };
  window.cores=()=>c.fest.ground.filter(o=>o.id==='core').map(o=>[o.x,o.z]);
}"""

def run(br,url):
    errors=[]
    pages=[br.new_page(viewport={'width':w,'height':h},has_touch=True)
           for w,h in [(390,844),(768,1024)]]
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000)
        p.wait_for_function('window.__boot&&window.__link',timeout=90000)
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    a,b=pages
    room(a,b)
    begin(pages)
    for p,side in zip(pages,[-1,1]):
        p.evaluate(PREP,side)
    assert a.evaluate('__ctx.P.pos.x')<0<b.evaluate('__ctx.P.pos.x')
    for p in [b,a]:
        p.evaluate('festival()')
    step(pages,4,8)
    rows=same(pages,'boxes()')
    assert len(rows)==5 and all(o[3]=='rainbow' and o[6]['gifts']==['rage','reset'] for o in rows),rows
    print('虹5個の番号・左右・位置・色が一致',flush=True)
    # 倒しきれない一撃。次の位置の便りで引き戻す前にも、宝箱はその床に残る。
    b.evaluate("""id=>{const e=q.alive().find(o=>o.id===id);
        __hit(e,1,4,-6,'atk',{depth:0});__step(1)}""",rows[0][0])
    assert rows==same(pages,'boxes()')
    step(pages,3,3)
    cut(b,a)
    restore(b,a)
    step(pages,3,4)
    assert rows==same(pages,'boxes()')
    for p in [b,a]:
        row=rows.pop()
        p.evaluate('id=>q.hit(id)',row[0])
        step(pages,3,5)
        assert same(pages,'boxes()')==rows
        assert row[1:3] in same(pages,'cores()')
    # 離れた片方だけが核を取る。素材は両方の袋に1回ずつ入る。
    b.evaluate('()=>{const [x,z]=cores()[0];__ctx.P.pos.set(x,0,z)}')
    step(pages,2,6)
    assert same(pages,'__ctx.bag.starShard')==8, [p.evaluate('[__ctx.bag,cores()]') for p in pages]
    cut(b,a)
    restore(b,a)
    step(pages,4,10)
    assert same(pages,'__ctx.bag.starShard')==8, [p.evaluate('[__ctx.bag,cores()]') for p in pages]
    assert same(pages,'boxes()')==rows
    print('ゲスト再接続、双方の開封、次元の核と共有報酬、再接続後の重複なし OK',flush=True)
    # 進行役だけが大磁石を取る。通信相手の画面での自然回収を避ける。
    b.evaluate('__ctx.P.pos.set(0,0,0)')
    a.evaluate('id=>q.hit(id)',rows.pop()[0])
    step(pages,3,4)
    assert same(pages,'__ctx.bag.starShard')==8, [p.evaluate('[__ctx.bag,cores()]') for p in pages]
    a.evaluate("""()=>{const {x,z}=__ctx.P.pos;
        __ctx.fest.ground.push({id:'magnet',x,z,t:1})}""")
    step(pages,2,6)
    assert same(pages,'__ctx.bag.starShard')==12
    print('進行役の大磁石、両方の袋に追加4個 OK',flush=True)
    assert not errors,errors

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            run(br,f'http://127.0.0.1:{srv.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        srv.shutdown()
