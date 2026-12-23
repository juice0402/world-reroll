"""実際の戦闘時計で24種と固定ラッシュ、回収、解除を検証。"""
from shot import serve
from playwright.sync_api import sync_playwright

def setup(page,port):
    page.goto(f'http://127.0.0.1:{port}/index.html?scene=start&dev=1')
    page.wait_for_function('window.__boot && window.__ctx')
    page.evaluate("""async()=>{
      const c=window.__ctx;c.paused=true;
      window.test={c,...await import('/game/festival.js'),...await import('/game/data/festival.js'),
        ...await import('/game/enemies.js'),...await import('/game/drops.js'),...await import('/game/player.js')};
      document.querySelectorAll('#tuneBtn,#devInfo').forEach(el=>el.style.display='none');
    }""")

def check(pg):
    print(pg.evaluate("""()=>{
      const {c,EVENTS,clearFestival,beginEvent,clearFoes,clearDrops,hitFoe,foes,festivalKill,hurt}=test;
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const reset=()=>{clearFestival();clearFoes();clearDrops();c.P.hp=c.P.max;c.P.iT=100;
        Object.assign(c.R,{roll:2,gauge:0,t:0,phase:'hunt'});__step(1)};
      reset();__step(86);
      check(c.fest.active.rush && foes.some(e=>e.festival==='rush'),'roll 2');
      __step(147);
      const s=c.fest,mag=s.ground.find(o=>o.id==='magnet');
      check(mag&&s.wave===4,'magnet');
      const e=foes.find(o=>o.hp>0&&!o.fall);
      e.x=mag.x+4;e.z=mag.z;
      hitFoe(e,e.hp,0,0,'test');
      c.P.pos.x=mag.x;c.P.pos.z=mag.z;
      __step(6);check(s.notice==='大磁石','pickup');
      __step(16);check(s.saved>0,'gauge');
      console.log('rush ok');
      for(const id of Object.keys(EVENTS)) {
        reset();const f=c.fest;beginEvent(f,[id]);
        test.spawnFoe('slime','grass',c.P.pos.x-2,c.P.pos.z);
        __step(26);
        check(f.active[id] && Number.isFinite(c.P.hp+c.R.gauge+c.P.atkT),id);
        if(id==='phoenix'){c.P.iT=0;hurt(999999);check(!c.P.down&&!f.active.phoenix,'phoenix')}
        if(id==='giant')check(c.P.g.scale.x>1,id);
        if(id==='vault'||id==='rainbow'){
          const box=foes.find(e=>e.d.loot&&e.hp>0);
          check(box,id);hitFoe(box,box.hp,0,0,'test');if(box.run){__step(13);hitFoe(box,box.hp,0,0,'test')}
          check(f.ground.some(o=>o.id==='core'),'core');
        }
        if(id==='kings')check(foes.some(e=>e.prize),'king');
        if(id==='blessing')check(Object.keys(f.active).length===4,id);
      }
      reset();beginEvent(c.fest,['fever','pull']);
      for(let i=0;i<220;i++)festivalKill({x:2,z:1,d:{}});
      check(c.fest.ground.length<=160,'limit');
      c.R.phase='warn';c.R.cands=['grass','snow','desert'];__step(1);
      check(!c.fest&&c.P.g.scale.x===1&&document.querySelector('.festival').hidden,'clear');
      return '固定ラッシュ・磁石・ゲージ・全24種・上限・解除 OK';
    }"""),flush=True)

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page(viewport={'width':390,'height':844})
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        setup(pg,srv.server_port)
        check(pg)
        assert not errors,errors
        b.close()
    srv.shutdown()
