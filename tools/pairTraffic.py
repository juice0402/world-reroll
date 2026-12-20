"""ローカルの2画面で戦闘を進め、ゲームの送信要求と実際のWebSocket通数・到着を比べる。"""
from playwright.sync_api import sync_playwright
from shot import serve
from pairAudit import room, API
from pairFour import begin, enemies

# p14の1件ずつ送る場合の本文も同時に積算。制御通信とpingは両方から除外。
INSTALL = """async()=>{
 const c=__ctx, l=__link, {worldStat}=await import('/game/net/world.js');
 const enc=new TextEncoder(), size=o=>typeof o==='string'?enc.encode(o).length:o.byteLength;
 const p=window.meter={n:0,b:0,out:0,bytes:0,packets:0,received:0,
   peak:0, combined:0, step:0, position:null, start:worldStat(),worldStat};
 for(const [k,t] of [['world','w'],['pos','p'],['bin',null]]){
   const fn=l[k];
   l[k]=o=>{p.n++;p.b+=size(t?JSON.stringify({t,...o}):o);if(k!=='pos')p.out++;fn(o)};
 }
 for(const k of ['onBin','onWorld','onPos']){
   const fn=l[k];
   l[k]=o=>{if(k==='onPos')p.position=[o.x,o.z,o.m||0];else p.received++;fn(o)};
 }
 const game=o=>typeof o!=='string'||o.startsWith('{"t":"p",')||o.startsWith('{"t":"w",');
 const send=WebSocket.prototype.send;
 WebSocket.prototype.send=function(o){
   if(game(o)){
     p.packets++;p.bytes+=size(o);p.peak=Math.max(p.peak,size(o));
     if(typeof o!=='string'&&new Uint8Array(o)[0]===4)p.combined++;
   }
   return send.call(this,o)
 };
 p.report=()=>[p.n,p.packets,p.b,p.bytes,p.combined,p.peak,p.out,p.received,p.position,p.start,p.worldStat()];
 p.begin=()=>{
   // 位置と動作は実際のプレイヤー更新を通す。方向転換・停止と攻撃を両端で繰り返す。
   c.hold.vec=()=>{
     const k=Math.floor(p.step/60)%4;
     const x=k===0?1:k===1?-1:0;
     return {x,y:0,i:0,a:0,m:!!x};
   };
   c.P.iT=100;
   const tick=()=>{
     if(p.step===420){p.done=true;return}
     if(p.step===60 || p.step===300){
       const target=q.alive().find(e=>!e.d.loot&&e.drop<=0&&e.hp>e.max*.5);
       if(target)q.hit(target.id,true);
     }
     __step(1,1/60);
     p.step++;
     setTimeout(tick,1000/60);
   };
   tick();
 };
}"""

def run(br,url):
    pages=[br.new_page(viewport={'width':390,'height':844},has_touch=True) for _ in range(2)]
    errors=[]
    for p in pages:
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000)
        p.wait_for_function('window.__boot&&window.__link',timeout=90000)
        p.evaluate('__ctx.stage.renderer.setPixelRatio(.35)')
    room(*pages)
    begin(pages)
    pages[0].wait_for_timeout(250)
    for p in pages:
        p.evaluate(INSTALL)
    for p in pages:
        p.evaluate('meter.begin()')
    for p in pages:
        p.wait_for_function('meter.done',timeout=45000)
    pages[0].wait_for_timeout(400)
    reads=[p.evaluate('meter.report()') for p in pages]
    print('要求数/送信数/要求B/送信B/同梱/最大/送受信件数(位置除外)/最終位置/同期',reads,flush=True)
    for i,r in enumerate(reads):
        assert r[5]<=12000 and r[9]==r[10],r
        assert r[6]==reads[1-i][7],reads
        assert r[8] and not r[8][2],r
        expected=pages[1-i].evaluate('[__ctx.P.pos.x,__ctx.P.pos.z]')
        assert all(abs(x-y)<=.0051 for x,y in zip(r[8],expected))
    assert sum(r[4] for r in reads)>0
    assert sum(r[1] for r in reads)<sum(r[0] for r in reads)
    assert sum(r[3] for r in reads)<sum(r[2] for r in reads)
    assert not errors,errors
    enemies(pages)

if __name__=='__main__':
    srv=serve()
    try:
        with sync_playwright() as pw:
            br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            run(br,f'http://127.0.0.1:{srv.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        srv.shutdown()
