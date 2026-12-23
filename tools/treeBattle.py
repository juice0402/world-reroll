"""12奥義の戦闘処理、同種必殺、個人報酬を戦闘中に検査。"""
from festivalCheck import setup,serve,sync_playwright
from soloField import launch

def check(p):
    print(p.evaluate("""async()=>{
      const {c,clearFoes,spawnFoe,credit}=test;
      const {TREE}=await import('/game/data/tree.js');
      const {calc}=await import('/game/build.js');
      const {initProc,updProc,dmgFoe,emit,doAct}=await import('/game/proc.js');
      const {SPECIALS}=await import('/game/data/kit.js');
      const {openChest}=await import('/game/chestGifts.js');
      const {DIMS}=await import('/game/data/dims.js');
      const {clearSummons,summonCount,spawnSummon}=await import('/game/summon.js');
      const ok=(v,id)=>{if(!v)throw Error(id)};
      const P=c.P;
      for(const p of TREE)for(let i of [4,12]){
        clearFoes();clearSummons();
        const list=p.nodes.slice(i,i+8),end=list[7].id;
        __SAVE.tree=Object.fromEntries(p.nodes.slice(0,4).concat(list).map(n=>[n.id,1]));
        c.B=calc();P.hp=P.max;P.bar=0;P.down=false;initProc();updProc(.02);
        const e=spawnFoe('slime','grass',P.pos.x+1,P.pos.z);
        e.hp=1e6;
        const hit=()=>{
          const old=e.hp;
          dmgFoe(e,100,{origin:'atk',src:'test',noCrit:true,noHit:true,depth:1});
          return old-e.hp;
        };
        const initial=hit(),flags=c.B.flags;
        if(flags.fury){P.hp=P.max*.34;ok(hit()>initial*1.34,end);P.hp=P.max}
        if(flags.parade){spawnSummon(5,'atk');ok(hit()>initial*1.04,end)}
        if(flags.gold){
          for(let k=0;k<7;k++){
            const chest={box:{gifts:[]}};
            openChest(null,chest);openChest(null,chest);
            ok(c.B.goldBonus===Math.min(5,k+1)*4,end);
          }
          ok(hit()>initial*1.19,end);
          const it=DIMS.grass.drop;c.bag={};
          for(let j=0;j<10;j++){const d={it,amount:1};credit(d);credit(d)}
          ok(c.bag[it.id]===11,'harvest');
        }
        for(let k=0;k<14;k++){
          P.pos.x+=k%2?-1:1;updProc(.05);emit('attack',{aid:k});
        }
        const sp={def:'counterEcho',heal:'starBless',odd:'guardianSpirit'}[p.id]||'blast';
        doAct(SPECIALS[sp].act,{},1,sp,'sp');
        const previous=P.bless;
        emit('ultimate',{sp,origin:'sp'},1);
        if(i===12&&p.id==='heal')ok(P.bless>previous,'bless');
        if(i===12&&p.id==='def')ok(P.ctr===7,'guard');
        if(i===12&&p.id==='odd')ok(summonCount()>=1,'guardian');
        emit('hit',{e,tags:['direct']});emit('kill',{e});
        updProc(.5);
        if(list[7].fx[0].t==='on')ok(c.REP.fires[end]>0,end);
        ok(Number.isFinite(e.hp+P.hp+P.bar),end);
      }
      __SAVE.tree={};c.B=calc();ok(!c.B.goldBonus&&!c.B.gathered,'reset');
      return '12奥義、必殺との重複、収穫・宝箱と再出撃 OK'
    }"""))

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as pw:
        b=launch(pw,False)
        p=b.new_page(viewport={'width':390,'height':844})
        setup(p,srv.server_port)
        check(p)
        b.close()
    srv.shutdown()
