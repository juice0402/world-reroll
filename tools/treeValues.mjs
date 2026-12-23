// ダミーの位置と攻撃力を固定。発動ログだけでなく実際に失ったHPで判定する。
import {NODES} from '../game/data/tree.js';
import {calc,SAVE} from '../game/build.js';
import {initProc,updProc,emit,dmgFoe,healP,doAct,onKilled} from '../game/proc.js';
import {clearCombat,updCombat} from '../game/combat.js';
import {clearSummons,spawnSummon,summonCount} from '../game/summon.js';

export function measure({c,clearFoes,spawnFoe,updFoes}){
  const P=c.P,errors=[];
  let checks=0;
  const eq=(v,w,label)=>{
    checks++;
    if(!(Math.abs(v-w)<1e-6))errors.push(label+' expected '+w+' got '+v);
  };
  function reset(ids=[],skills=[]){
    clearCombat();clearFoes();clearSummons();
    SAVE.tree=Object.fromEntries(ids.map(id=>[id,1]));
    SAVE.skills=skills;
    c.B=calc();c.t=10;
    Object.assign(c.B.S,{atk:100,crit:0,hp:200});
    Object.assign(P,{hp:200,max:200,bar:0,down:false,spT:10,spCut:5,atkT:50,aim:0});
    P.pos.x=-3;P.pos.z=2;
    initProc();updProc(0);
  }
  function enemies(n){
    const targets=Array.from({length:n},(_,i)=>{
      const e=spawnFoe('slime','grass',P.pos.x,P.pos.z+.6+.35*i);
      e.hp=e.max=10000;e.drop=0;
      return e;
    });
    // 敵の移動だけ止め、ふだんの周辺検索に登録する。
    const prev=c.puppet;c.puppet=()=>{};updFoes(0);c.puppet=prev;
    return targets;
  }
  function advance(dt){c.t+=dt;updProc(dt);}
  function move(n){for(let i=0;i<n;i++){P.pos.x+=i%2?-1:1;advance(.1);}}
  function hit(e,summon=false){
    const hp=e.hp;
    dmgFoe(e,100,{src:'test',depth:summon?1:0,origin:'atk',summon,noCrit:true,noHit:true});
    return hp-e.hp;
  }
  c.onKill=(e,src,meta)=>onKilled(e,meta);
  reset(['tree_atkR6']);
  const [victim,...nearby]=enemies(4);
  victim.hp=1;hit(victim);
  nearby.forEach((e,i)=>eq(10000-e.hp,65*(1-.12*i),'断雷'+(i+1)));
  for(const [id,ev,sec] of [['e4','kill',.4],['tree_healR6','crit',.6]]){
    reset([id]);P.spT=0;emit(ev,{tags:['direct']});
    eq(c.REP.fires[id]||0,0,id+' ready');
    P.spT=10;advance(.1);emit(ev,{tags:['direct']});
    eq(P.spT,10-sec,id+' after ultimate');
    advance(4);P.spCut=.1;emit(ev,{tags:['direct']});
    eq(P.spCut,0,id+' cap');
    eq(P.spT,10-sec-.1,id+' clipped');
  }
  reset(['tree_defR7']);
  doAct({do:'guard',n:3,sec:8,pow:180},{},1,'tree_defR7','sp');
  emit('hurt');eq(P.ctr,2,'反撃1');
  reset(['tree_defR7']);emit('ultimate',{origin:'sp'},1);emit('hurt');
  eq(P.ctr,2,'反撃 新しい冒険');
  reset(['tree_atkL5','tree_spdR5']);
  emit('hurt');advance(2.5);emit('kill');
  eq(P.tempoV,18,'攻速 強い間');
  advance(.6);
  eq(P.tempoT>c.t?P.tempoV:0,16,'攻速 弱い方の残り');
  reset(['tree_atkR3']);
  const [wave]=enemies(1);
  for(let i=0;i<5;i++)emit('attack');
  updCombat(.05);
  eq(10000-wave.hp,65,'追い刃 威力');
  eq(c.REP.dmg.tree_atkR3||0,65,'追い刃 成績');
  // 各マスを単独で観測。条件直前、条件到達、待ち時間内、効果量を別々に見る。
  const triggers=Object.values(NODES).filter(n=>n.fx[0].t==='on');
  for(const {id,name,fx:[f]} of triggers){
    reset([id]);
    const targets=enemies(6),e=targets[0],a=f.act;
    const d={e,amt:20,tags:['direct'],origin:'atk'};
    const count=()=>c.REP.fires[id]||0;
    if(a.do==='summon')c.B.S.summon=1;
    if(f.need==='mixed'){
      e.frz=1;emit('status',d,1);eq(count(),0,name+' 単一');
      e.psn=1;
    }
    const fire=()=>emit(f.ev,d,['sumHit','status','ultimate'].includes(f.ev)?1:0);
    P.down=true;fire();P.down=false;eq(count(),0,name+' ダウン');
    if(f.ev==='move'){
      P.pos.x+=5;advance(.05);P.pos.x-=5;advance(.05);
      move(f.every-1);eq(count(),0,name+' 距離未達');P.pos.x--;advance(.1);
    }else if(f.ev==='attack'){
      for(let j=1;j<f.every;j++)fire();
      eq(count(),0,name+' 回数未達');fire();
    }else if(f.ev==='tick'){
      advance(f.every-.1);eq(count(),0,name+' 時間未達');advance(.101);
    }else if(f.ev==='hpCross'){
      P.hp=60;advance(.1);eq(count(),0,name+' HP30%');P.hp=59;advance(.1);
    }else{
      if(['hit','crit'].includes(f.ev)){
        emit(f.ev,{...d,tags:['secondary']},1);eq(count(),0,name+' 二次攻撃');
      }
      fire();
    }
    eq(count(),1,name+' 初回');
    if(f.cd){fire();eq(count(),1,name+' 連続');}
    if(a.do==='wave')updCombat(.05);
    if(['multi','strike'].includes(a.do))advance(.6);
    const dmg=i=>10000-targets[i].hp;
    switch(a.do){
      case 'multi':eq(dmg(0),285,name);break;
      case 'chain':
        for(let j=0;j<4;j++)eq(dmg(j),j<3?a.pow*(1-.12*j):0,name+j);
        break;
      case 'strike':
        for(let j=0;j<6;j++)eq(dmg(j),j<a.n?a.pow:0,name+j);
        break;
      case 'wave':case 'nova':eq(dmg(0),a.pow,name);break;
      case 'guard':eq(P.ctr,3,name);eq(P.ctrT-c.t,8,name+' 秒');break;
      case 'bless':eq(P.bless-c.t,3,name);break;
      case 'guardian':case 'summon':eq(summonCount(),1,name);break;
      case 'tempo':eq(P.tempoV,a.v,name);eq(P.tempoT-c.t,a.sec,name+' 秒');break;
      case 'freeze':eq(e.frz,a.sec,name);break;
      case 'poison':eq(e.psn,a.sec,name);break;
      case 'burn':eq(e.brn,a.sec,name);break;
      case 'cdr':eq(P.spT,10-a.sec,name);break;
      case 'barrier':eq(P.bar,(id==='h4'?20:200)*a.pow/100,name);break;
      default:throw Error(name);
    }
    if(f.cd && f.ev!=='hpCross'){
      c.t=10+f.cd-.001;fire();eq(count(),1,name+' 再発動直前');
      c.t=10+f.cd;fire();eq(count(),2,name+' 再発動可能');
    }
  }
  // 複合条件。発動ログと命中先の両方を調べる。
  reset(['tree_healL3','tree_healL5','tree_healL7']);
  const [mixed]=enemies(1);
  emit('hit',{tags:['direct'],e:mixed});
  eq(10000-mixed.hp,180,'炎と毒');
  emit('status',{e:mixed},1);
  eq(c.REP.fires.tree_healL7,1,'属性暴走の重複');
  reset(['tree_atkL7','tree_oddL7']);
  const [boss]=enemies(1);
  c.B.S.summon=5;P.hp=71;eq(hit(boss),100,'HP35%超');
  P.hp=70;eq(hit(boss),135,'HP35%');
  for(let j=1;j<=5;j++){
    spawnSummon(9,'atk');eq(hit(boss),135+5*Math.min(j,4),'背水＋大行進'+j);
    eq(hit(boss,true),135,'召喚は本人強化対象外');
  }
  reset(['h1','h2','h3','h4']);
  P.hp=195;healP(20);
  eq(P.hp,200,'回復上限');eq(P.bar,3.75,'余剰分とバリア強化');
  reset(['tree_healR7','tree_oddL3'],['shock']);
  emit('ultimate',{origin:'sp'},1);
  advance(.79);eq(c.REP.fires.shock||0,0,'加護直前');
  advance(.02);eq(c.REP.fires.shock,1,'加護中の自動技');
  for(let i=0;i<5;i++)advance(1);
  eq(c.REP.fires.tree_oddL3||0,0,'ツリーの時計は等速');
  eq(triggers.length,46,'発動型');
  return {checks,triggers:triggers.length,errors};
}
