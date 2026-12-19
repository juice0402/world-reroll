"""両端で撃破が確定する時刻と、長時間の定期送信を測る。ローカルの部屋のみ。"""
import sys
from statistics import median
from playwright.sync_api import sync_playwright
from pairAudit import API
from pairConverge import start, tick
from pairHit import init
from shot import serve

# 通信だけを実時間で進める。受信遅延は方向ごとに順序を保つ。
WIRE = """()=>{
  const c=__ctx, p=probe, link=__link, kill=c.onKill;
  p.sent={}; p.confirmed={}; p.delay=[0]; p.duplicate=[];
  c.onKill=(e,...a)=>{
    if (p.confirmed[e.id]) p.duplicate.push(e.id);
    p.confirmed[e.id]=Date.now();
    kill(e,...a);
  };
  p.peak=p.late=0;
  const queue=[];
  function deliver(){
    while(queue.length && queue[0].at<=performance.now()){
      const job=queue.shift();
      p.late=Math.max(p.late,performance.now()-job.at);
      job.apply();
    }
    if(queue.length) setTimeout(deliver,Math.ceil(queue[0].at-performance.now()));
  }
  let index=0;
  for(const name of ['onBin','onWorld']){
    const receive=link[name];
    link[name]=m=>{
      const d=p.delay[index++%p.delay.length];
      if (!d && !queue.length) return receive(m);
      queue.push({at:performance.now()+d,apply:()=>receive(m)});
      if (queue.length===1) deliver();
    };
  }
  p.run=(fps)=>{
    let prev=performance.now();
    p.timer=setInterval(()=>{
      const now=performance.now();
      p.peak=Math.max(p.peak,now-prev);
      p.world.tickWorld(Math.min(.05,(now-prev)/1000));
      prev=now;
    },1000/fps);
  };
  p.fire=ids=>{
    ids.forEach((id,i)=>setTimeout(()=>{
      p.sent[id]=Date.now();
      p.kill(id);
    },i*109));
  };
}"""


def latency(pages):
    a,b=pages
    a.evaluate('for(let i=0;i<8;i++)__wave(i%2,14)')
    tick(a,b,rounds=6)
    assert a.evaluate('probe.state()')==b.evaluate('probe.state()')
    ids=a.evaluate('probe.live().filter(e=>!e.d.loot).map(e=>e.id)')
    assert len(ids)>=96
    for p,fps in zip(pages,(30,60)):
        p.evaluate(WIRE)
        p.evaluate('fps=>probe.run(fps)',fps)
    baseline=b.evaluate('probe.world.worldStat()')
    for k,delay in enumerate(([0],[20,35,80,45,25,120],[150])):
        group=ids[32*k:32*(k+1)]
        for p in pages:
            p.evaluate('d=>{probe.peak=probe.late=0;probe.delay=d}',delay)
        for j,p in enumerate(pages):
            p.evaluate('ids=>probe.fire(ids)',group[j::2])
        try:
            for p in pages:
                p.wait_for_function('ids=>ids.every(id=>!!probe.confirmed[id])',arg=group,timeout=7000)
        except Exception:
            for p in pages:
                print(p.evaluate('ids=>[probe.world.worldStat(),__link.s.on,ids.filter(id=>!probe.confirmed[id]).map(id=>[id,probe.sent[id],probe.target(id)?.hp])]',group))
            raise
        rows=[p.evaluate('[probe.sent,probe.confirmed,probe.duplicate,probe.world.worldStat()]') for p in pages]
        assert not any(r[2] for r in rows),rows
        assert rows[1][3]==baseline,rows[1][3]
        assert a.evaluate('probe.state()')==b.evaluate('probe.state()')
        for src,dst in [(0,1),(1,0),(1,1)]:
            times=sorted(rows[dst][1][str(i)]-rows[src][0][str(i)] for i in group[src::2])
            print('片道',delay,'攻撃→確定',src,dst,'中央値/最大 ms',median(times),max(times),flush=True)
        peaks=[p.evaluate('[Math.round(probe.peak),Math.round(probe.late)]') for p in pages]
        print('累計',len(rows[0][1]),rows[1][3],'最大の更新間隔/受信待ち超過 ms',peaks,flush=True)
    for p in pages:
        p.evaluate('clearInterval(probe.timer)')
    assert [p.evaluate('Object.keys(probe.confirmed).length') for p in pages]==[96,96]


def burst(a,b):
    # 1回の攻撃便で複数の撃破通知（40件ごと）を発生させる。
    for p in (a,b):
        p.evaluate('probe.delay=[0]')
    a.wait_for_timeout(350)
    a.evaluate('for(let i=0;i<6;i++)__wave(i%2,14)')
    tick(a,b,rounds=5)
    ids=b.evaluate('probe.live().filter(e=>!e.d.loot).slice(0,82).map(e=>e.id)')
    assert len(ids)==82
    before=b.evaluate('probe.world.worldStat()')
    b.evaluate("""ids=>{
      const send=__link.bin;probe.batches=[];
      __link.bin=m=>{probe.batches.push(m.byteLength);send(m)};
      ids.forEach(id=>probe.kill(id));
      probe.frame(60);
    }""",ids)
    tick(b,a,rounds=5)
    assert b.evaluate('probe.batches')==[7+8*len(ids)]
    for p in (a,b):
        assert p.evaluate('ids=>ids.every(id=>probe.confirmed[id])&&!probe.duplicate.length',ids)
    assert a.evaluate('probe.state()')==b.evaluate('probe.state()')
    assert b.evaluate('probe.world.worldStat()')==before
    print('OK 同時撃破82体、攻撃1通、両端で重複・取りこぼしなし')


def cadence(a):
    # 実際の送信口を計測器に差し替える。この検査の便は部屋へ送らない。
    rows=a.evaluate("""()=>{
      const p=probe, link=__link, bin=link.bin, world=link.world, out=[];
      try{
        for (const fps of [30,60,90,120,0]) {
          const duration=fps?60:1200, irregular=[.012,.021,.015,.019,.02,.013,.047,.009,.017];
          let pos=0,ev=0,t=0,gap=0,last=0,i=0;
          link.bin=()=>{pos++;gap=Math.max(gap,t-last);last=t};
          link.world=()=>ev++;
          p.frame(10);
          pos=ev=gap=last=0;
          while(t<duration-1e-8){
            const dt=Math.min(duration-t,fps?1/fps:irregular[i++%irregular.length]);
            t+=dt;
            __ctx.harm(0,'','');
            p.world.tickWorld(dt);
          }
          out.push([fps||'可変',duration,pos,ev,Math.round(gap*1000)]);
        }
        return out;
      } finally { link.bin=bin;link.world=world; }
    }""")
    print('fps/秒/位置/通知/最長の位置間隔(ms)',rows,flush=True)
    return rows


def run(br,url):
    pages=[br.new_page(viewport={'width':390,'height':844},has_touch=True) for _ in range(2)]
    errors=[]
    try:
        for p in pages:
            p.on('pageerror',lambda e: (errors.append(str(e)),print(e)))
            p.goto(url)
            p.wait_for_function('window.__boot && window.__link')
            p.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
        start(*pages)
        for p in pages:
            init(p)
        latency(pages)
        burst(*pages)
        rows=cadence(pages[0])
        assert not errors,errors
        assert all(abs(pos-10*t)<=1 and abs(ev-15*t)<=1 and gap<=(100 if fps!='可変' else 150) for fps,t,pos,ev,gap in rows),rows
    finally:
        for p in pages:
            p.evaluate('window.__link?.leave()')


if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            br=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
                pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
            run(br,f'http://127.0.0.1:{server.server_port}/?dev=1&api={API}')
            br.close()
    finally:
        server.shutdown()
