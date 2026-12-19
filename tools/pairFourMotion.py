"""敵1体を等速で動かし、送信の間隔と受信側の補間だけを比較。実機の描画性能は含まない。"""
from playwright.sync_api import sync_playwright
from shot import serve
import sys

measure = """async () => {
  const F = await import('/game/net/foes.js');
  const {packFoes,unpackFoes,FLAG} = await import('/game/net/pack.js');
  const {NET} = await import('/game/data/net.js');
  const c=__ctx; c.paused=true;
  __wave(0,8);
  const e=c.foesList.find(v=>v.pk && v.hp>0);
  const result=[];
  for(const fps of [30,60,120]) for(const lat of [[40],[40,80,40,60],[40,40,40,190,40,40,40,40,40,40]]) {
    F.resetFoes(null);
    Object.assign(e,{id:1234,x:0,z:0,kx:0,kz:0,hp:100,max:100,drop:0,snapAt:0,netSpan:0,netTail:0,gap:0,mode:'walk',pk:{aggro:true}});
    const dt=1/fps, speed=3, q=[];
    let timer=0,last=0,n=0,pose=0,stops=0,longest=0,still=0,peak=0,sum=0,count=0,sq=0;
    for(let i=0;i<12*fps;i++){
      const now=i*dt;
      F.tickFoes(dt);
      if((timer-=dt)<=0){
        timer=1/NET.foeHz;
        const arrival=now+lat[n++%lat.length]/1000;
        last=Math.max(arrival,last);
        q.push([last,packFoes({run:1,gen:0,ev:0,ack:0,count:1,gauge:0},
          [{id:e.id,x:now*speed,z:0,ry:0,hp:1,mode:0,k:0,flags:FLAG.aggro}])]);
      }
      while(q.length && q[0][0]<=now+1e-8) F.guestSnap(unpackFoes(q.shift()[1]));
      const x=e.x; F.guestStep(e,dt);
      if(i<2*fps) continue;
      const v=(e.x-x)*fps;
      if(!Number.isFinite(v)||v<-.001) throw Error('非数または逆行');
      if(v>.3 && Math.hypot(e.vx,e.vz)<=.3)pose++;
      // 速度が本来の1割を下回るこまも停止扱いにする。
      if(v<speed*.1){stops++;still++;longest=Math.max(longest,still)} else still=0;
      peak=Math.max(v,peak); sq+=(v-speed)**2; sum+=now-e.x/speed; count++;
    }
    result.push({fps,lat:Math.max(...lat),frames:count,pose,stops,freezeMs:Math.round(longest*1000/fps),
      peak:+peak.toFixed(2),rms:+Math.sqrt(sq/count).toFixed(2),age:Math.round(sum*1000/count)});
  }
  return result;
}"""

if __name__ == '__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            br=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
                pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            p=br.new_page(viewport={'width':390,'height':844})
            p.goto(f'http://127.0.0.1:{server.server_port}/?scene=start&dev=1')
            p.wait_for_function('window.__boot && window.__ctx')
            for row in p.evaluate(measure):
                print(row)
                if row['lat']==40:
                    assert row['stops']==0 and row['rms']<.1, row
                if '--strict' in sys.argv:
                    assert row['pose']==0, row
                    if row['lat']==80:
                        assert row['stops']==0 and row['rms']<.8 and row['age']<=210, row
                    if row['lat']==190:
                        assert row['stops']==0 and row['peak']<5 and row['age']<=240, row
            br.close()
    finally:
        server.shutdown()
