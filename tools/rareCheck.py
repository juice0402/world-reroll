"""実際の札→選択→地形の再構築→希少種→戦利品と、界主の演出を確認。"""
from shot import serve
from playwright.sync_api import sync_playwright

def check(page):
    print(page.evaluate("""async () => {
      const c=window.__ctx; c.paused=true;
      const {fillGauge,choose,updRoll,initRoll}=await import('/game/roll.js');
      const {updField}=await import('/game/field.js');
      const {spawnBoss,clearAdventure}=await import('/game/adventure.js');
      const {foes,clearFoes,hitFoe}=await import('/game/enemies.js');
      const {drops,clearDrops}=await import('/game/drops.js');
      const {updSigns}=await import('/game/signs.js');
      const {DIMS,SPECIAL_MATS}=await import('/game/data/dims.js');
      const {updRare,spawnRare,updateNames}=await import('/game/rare.js');
      const {audio}=await import('/game/sound.js');
      const check=(v,m)=>{if(!v)throw Error(m)};
      const sounds=[],tone=audio.tone;
      audio.tone=(k,...a)=>{sounds.push(k);return tone(k,...a)};
      audio.setOn(true);
      clearFoes();clearDrops();clearAdventure();
      initRoll(0,1,1);
      const r=c.R;
      for(let i=0;i<500;i++){
        r.phase='hunt';fillGauge();updRoll(.05);
        check(new Set(r.cands).size===3,'duplicate');
        if(r.cands.includes('garden'))break;
      }
      check(r.rares.garden==='lantern','no garden');
      updSigns(.05);
      check(document.querySelector('#signs').textContent.includes('宵灯の女帝'),'card');
      choose(r.cands.indexOf('garden'));c.P.pos.x=3;
      for(let i=0;i<500 && r.phase!=='hunt';i++){updRoll(.05);updField(.05)}
      const targets=foes.filter(e=>e.k==='lantern');
      check(targets.length===1 && targets[0].side===0,'spawn');
      const e=targets[0];e.drop=0;updRare(.05);updateNames(false);
      check(e.marker && sounds.includes('encounter-rare0'),'marker/sound');
      // 素材3個は1つの山。星のかけらも確定。通常ドロップの抽選はこれらと別枠。
      const rnd=c.rnd;
      for(const extra of [false,true]){
        const foe=extra?spawnRare('lantern',0):e;
        foe.drop=0;updRare(.05);updateNames(false);
        const before=drops.length;
        c.rnd=()=>extra ? .5 : .99;
        hitFoe(foe,foe.max+1,0,0,'test'); updRare(.05);
        c.rnd=rnd;
        const loot=drops.slice(before);
        check(loot.length===(extra?3:2) && !foe.marker.isConnected,'loot');
        check(loot.some(d=>d.it.id===DIMS.garden.rare.id && d.amount===3),'rare material');
        check(loot.some(d=>d.it.id===SPECIAL_MATS.starShard.id && d.amount===1),'star shard');
        if(extra)check(loot.some(d=>d.it.id===DIMS.garden.drop.id),'normal drop');
      }
      clearFoes();clearAdventure();
      r.roll=9;fillGauge();updRoll(.05);
      check(r.cands.every(id=>id.startsWith('boss')&&!r.rares[id]),'boss cards');
      const b=spawnBoss(r.cands[0],0);b.drop=0;updRare(.05);
      check(sounds.includes('encounter-land0'),'landing');
      hitFoe(b,b.max+1,0,0,'test');updRare(.05);
      check(sounds.includes('encounter-fall0'),'victory');
      r.phase='boss';r.bossDown=true;updRoll(.05);
      check(r.cands.includes('home')&&!r.rares.home,'return');
      clearAdventure();check(document.querySelector('.rareBanner').hidden,'clear');
      return '希少札・出現・討伐・報酬・ボス・効果音・帰還 OK';
    }"""),flush=True)

def pace(page):
    print(page.evaluate("""async () => {
      const c=__ctx, {RARE:R,TUNE:T}=await import('/game/data/tune.js');
      const {RESO}=await import('/game/data/bosses.js');
      const {RARITIES}=await import('/game/data/rare.js');
      const {initField}=await import('/game/field.js');
      const {initRoll}=await import('/game/roll.js');
      const {spawnRare}=await import('/game/rare.js');
      const {clearAdventure,checkReso}=await import('/game/adventure.js');
      const {foes,clearFoes,spawnFoe,updFoes}=await import('/game/enemies.js');
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const reset=(start,roll)=>{
        clearFoes();clearAdventure();initRoll(0,11,start);c.R.roll=roll;
        c.P.pos.set(-1.5,0,6);
      };
      T.spawnPerSec=0;
      initField('grass','desert',11);
      // 1回目の区間だけ、群れが少し遠くから寄ってくる。途中開始で再発させない。
      for(const [start,roll,notice] of [[0,2,false],[0,7,true],[0,10,false],[10,17,false],[30,37,false]]){
        reset(start,roll);
        const pk={aggro:false}, p=c.P.pos;
        const e=spawnFoe('boar','grass',p.x,p.z-T.aggro-1,pk);
        e.y=e.drop=0; updFoes(.05);
        check(pk.aggro===notice,'sight '+roll);
      }
      const cases=[
        ...Object.entries(RESO).map(([d,q])=>[q.foe,[d,d]]),
        ...Object.entries(RARITIES).map(([id,[,dims]])=>[id,dims])
      ];
      for(const [id,[left,right]] of cases){
        initField(left,right||(left==='grass'?'desert':'grass'),11);
        let continued;
        for(const [start,roll] of [[0,3],[0,33],[30,33],[50,53]]){
          reset(start,roll);
          if(left===right){checkReso(0);checkReso(0)}else spawnRare(id,0);
          const e=foes[0], label=id+' '+start+'->'+roll;
          check(foes.length===1 && e.k===id,label);
          const gain=e.big?.reso?R.resoHp:R.extraHp[e.d.rareRank];
          const bonus=e.max-e.d.hp*T.enemyHp*e.level.hp;
          check(e.hp===e.max && bonus>0 &&
            Math.abs(bonus-gain*T.enemyHp*Math.min(e.level.hp,R.scaleLimit))<1e-6,'HP '+label);
          check(e.cd>0 && e.cd<=(e.d.act==='shoot'?R.firstShot:R.firstMelee),'first '+label);
          if(start===0 && roll===33)continued=e.max;
          if(start===30)check(continued===e.max,'restart '+label);
          if(e.big?.reso){
            e.y=e.drop=0;e.cd=1;updFoes(.05);
            check(Math.abs(e.cd-.95)<1e-6,'normal '+label);
            e.hp=e.max*R.resoRush;e.cd=1;updFoes(.05);
            check(e.cd<.95,'rush '+label);
          }
        }
      }
      return '序盤・途中開始・中ボス6体・希少種10体 OK';
    }"""),flush=True)

def names(page):
    print(page.evaluate("""async()=>{
      const c=__ctx; c.paused=true;
      const {T}=await import('/engine/core.js');
      const {FOES}=await import('/game/data/foes.js');
      const {clearFoes,drawFoes}=await import('/game/enemies.js');
      const {clearRare,showEncounter,updateNames}=await import('/game/rare.js');
      const {gap}= (await import('/game/data/battle/tune.js')).CLARITY;
      const m=new T.Matrix4(), v=new T.Vector3(), p=c.P.pos;
      let count=0;
      for(const [id,d] of Object.entries(FOES)){
        if(!d.rareRank&&!d.boss)continue;
        clearRare();clearFoes();
        __foe('slime','forest',p.x+3,p.z);
        const e=__foe(id,'forest',p.x,p.z-2);
        e.drop=e.y=0;
        if(d.boss)e.big={reso:id==='greatOwl'};
        showEncounter(e);
        for(const turn of [0,1,2]){
          e.ry=turn; e.t=turn*.4; e.y=turn*.25;
          drawFoes();updateNames(false);
          if(e.marker.far||e.marker.hidden)throw Error(id+' hidden');
          let top=Infinity;
          for(let i=0;i<e.labelCount;i++){
            e.labelMesh.getMatrixAt(e.labelStart+i,m);
            for(let j=0;j<8;j++){
              v.set((j&1)-.5,((j>>1)&1)-.5,((j>>2)&1)-.5);
              v.applyMatrix4(m).applyMatrix4(e.labelMesh.matrixWorld).project(c.stage.cam);
              top=Math.min(top,(1-v.y)*c.cam.v.h/2);
            }
          }
          const actual=top-e.marker.getBoundingClientRect().bottom;
          if(!(Math.abs(actual-gap)<1))throw Error(id+' gap '+actual);
          count++;
        }
        updateNames(true);
        if(!e.marker.hidden)throw Error('vote');
      }
      clearRare();clearFoes();
      return '頭上の余白 '+count+'姿勢 OK';
    }"""),flush=True)

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page(viewport={'width':390,'height':844})
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?scene=start&dev=1')
        pg.wait_for_function('window.__boot && window.__ctx')
        check(pg)
        pace(pg)
        names(pg)
        assert not errors,errors
        b.close()
    srv.shutdown()
