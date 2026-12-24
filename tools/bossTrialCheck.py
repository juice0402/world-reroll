"""大技と選択札の回帰検査。実戦の勝敗集計は bossTrial.py。"""
from playwright.sync_api import sync_playwright
from shot import serve, OUT

CHECK = """async () => {
  const c=__ctx, {BOSSES,BOSS_IDS}=await import('./game/data/bosses.js');
  const {bossHp,stepBoss,prepareBoss}=await import('./game/foeBoss.js');
  const {BOSS_TRIAL:B}=await import('./game/data/tune.js');
  const {FOES}=await import('./game/data/foes.js');
  const {budget}=await import('./game/festivalBudget.js');
  const {updFx3d,clearFx3d}=await import('./game/fx3d.js');
  const {updHud}=await import('./game/hud.js');
  const ok=(v,msg)=>{if(!v)throw Error(msg)};
  __newRun(30); c.paused=true;
  const p=c.P;
  for(let i=1;i<=200;i++)ok(bossHp(i)>=bossHp(i-1)&&bossHp(i)<=10,'growth');
  for(const k of BOSS_IDS){
    const d=FOES[k],m=B.moves[k];
    ok(d&&m&&BOSSES[k].hint,k);
    for(const fps of [30,60,120]){
      const dt=1/fps;
      for(const path of ['stay','evade','ice','counter','dead']){
        clearFx3d();
        p.pos.set(0,0,0); p.hp=p.max; p.bar=p.iT=0; p.moving=false;
        const e={k,d,x:0,z:0,mode:'walk',cd:0,drop:0,pow:1};
        prepareBoss(e);
        ok(e.hp===d.hp*5*.8&&e.hp===e.max,'spawn');
        e.rest=0;
        stepBoss(e,dt);
        const h=e.tell;
        ok(h&&e.cd>h.time,'warning '+k);
        updFx3d(dt);ok(budget.warnings===1,'missing ring');
        if(path==='dead'){
          e.hp=0;updFx3d(dt);ok(!budget.warnings,'orphan');continue;
        }
        if(path==='evade')p.pos.x=h.radius+1;
        if(path==='ice')e.frz=1;
        if(path==='counter'){
          if(m.brittle)e.psn=1;
          else if(m.kills)c.kills+=m.kills;
          else if(m.burst)e.hp-=m.burst;
          else continue;
        }
        for(let i=1;i<=Math.ceil(m.wind*fps)+2;i++){
          stepBoss(e,dt);updFx3d(dt);
          if(i*dt<m.wind-1e-8)ok(p.hp===p.max,'early hit');
          if(i===1&&['ice','counter'].includes(path))ok(!budget.warnings&&!e.tell,'cancel');
        }
        ok(!e.tell&&(path==='stay'?p.hp<p.max:p.hp===p.max),k+path);
        const hp=p.hp;p.iT=0;stepBoss(e,dt);ok(hp===p.hp,'repeat');
      }
    }
  }
  window.cards=offset=>{
    Object.assign(c.R,{phase:'warn',cands:offset===6?['grass','snow','desert']:BOSS_IDS.slice(offset,offset+3)});
    for(let i=0;i<50;i++)updHud(.02);
    ok(document.getElementById('tip').hidden,'tip');   // 案内は はじめての ソロの 歩きだしだけ＝3択の 札と かさならない
    for(const el of document.querySelectorAll('.sign')){
      const hint=el.lastElementChild;
      ok(hint.hidden===(offset===6),'hint reset');
      for(const child of el.querySelectorAll('b,small'))ok(child.scrollWidth<=child.clientWidth+1&&child.scrollHeight<=child.clientHeight+1,'clip '+child.textContent);
    }
  };
}"""

def run(browser, name):
    for w,h in [(320,568),(390,844),(768,1024)]:
        pg=browser.new_page(viewport=dict(width=w,height=h))
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.goto(f'http://127.0.0.1:{server.server_port}/index.html?dev=1',timeout=90000)
        pg.wait_for_function('window.__boot',timeout=90000)
        pg.evaluate(CHECK)
        for i in (0,3,6):
            pg.evaluate('i=>cards(i)',i)
            if w==320 and i!=6:
                pg.screenshot(path=str(OUT/f'bossTrial-{name}-{i}.png'),timeout=60000)
        assert not errors, errors
        print(name,w,'OK',flush=True)
        pg.close()
    browser.close()

if __name__=='__main__':
    server=serve()
    OUT.mkdir(exist_ok=True)
    try:
        with sync_playwright() as pw:
            run(pw.webkit.launch(executable_path=pw.webkit.executable_path),'webkit')
            run(pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),'chromium')
    finally:
        server.shutdown()
