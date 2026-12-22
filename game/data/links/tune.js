// 必殺技ごとに2候補。通常連携とは別枠で、既存の発動予算と再発動制限を共有する。
export const formationRange=5;
export const formationText={
  close:`生きている味方と${formationRange}マス以内`,apart:`生きている味方と${formationRange}マスより遠く`,
  cover:`生きている味方から${formationRange}マス以内の敵`,rescue:`ダウンした味方と${formationRange}マス以内`,
};
function recipe(group,id,name,special,custom,acc,kinds,armor,text,ev,cd,normal,strong,act,options={}){
  return {group,id,name,special,customs:custom.split(' '),acc:acc.split(' '),kinds:kinds.split(' '),armor,text,
    power:{normal,strong,fx:{t:'on',ev,cd,gen:2,act,...options}}};
}
const art=(...args)=>recipe('変化',...args);
const vow=(...args)=>recipe('一枠',...args);
const duo=(formation,...args)=>{
  const row=recipe('ペア',...args);
  row.power.fx.formation=formation;
  return row;
};
export const techniques=[
  art('bladeWind','風切り','blast','reach wide','hornCrest featherPin','sword greatsword','windCape','通常攻撃から前方に貫通斬撃を飛ばす','attack',2,70,110,{do:'wave'},{every:4}),
  art('dewBolt','雫の稲妻','heal','mender overflow','sproutBell lifeChorus','relic staff','mageRobe','あふれた回復で最大3体へ雷をつなぐ','overheal',4,60,95,{do:'chain',n:3,r:4}),
  art('mirror','鏡の矢','barrier','wall backlash','wallPrism ironCrest','shield bow','guardPlate','防御かバリアで受けると貫通弾を返す','blocked',3,90,135,{do:'shot',pierce:3,range:10}),
  art('skate','氷の轍','gale','swift quick','compass snowCharm','sled flipper','gliderCoat','移動で周囲に氷の輪を広げて凍結','move',4,50,85,{do:'frost',r:2.6,sec:.7},{every:9}),
  art('pollen','毒花の種','vortex','plague linger','venomRing herbPin','net boomerang','sproutCloak','武器で倒した場所から毒が広がる','kill',3,50,80,{do:'boom',r:2.6,sec:2},{gen:1}),
  art('fault','断層','quake','heavy echo','amberFang ironHeart','hammer axe','ironMail','直接攻撃の会心で命中地点に衝撃波','crit',2,100,155,{do:'nova',r:2.5}),
  art('stormEye','雷雲の芯','thunderCall','boltEdge chill','stormBand crystalEye','gemspit snowcannon','crystalGarb','凍った敵に直接当てると周囲に毒の爆発','hit',3,65,100,{do:'boom',r:2.2,sec:2},{need:'frz'}),
  art('rippleGuard','返し波','counterEcho','rampart bulwark','shellGuard clawWard','shield ironball','thornShell','バリアが割れると自分の周囲を焼く','barrierBreak',5,85,125,{do:'blaze',r:3.4,sec:2}),
  art('northStar','導きの星','starBless','focus recast','owlQuill farCrystal','crossbow spear','starVest','静止して直接当てると貫通弾で追撃','hit',2.5,80,125,{do:'shot',pierce:4,range:12},{need:'still'}),
  art('wolf','群れの稲妻','guardianSpirit','pack spiritUp','bellCharm spiritPact','choir staff','spiritWeave','召喚獣の命中から最大3体に雷が走る','sumHit',3,60,95,{do:'chain',n:3,r:4}),
  art('cinder','残り火','inferno','flameEdge wildfire','emberRing cinderCharm','axe greatsword','fireGuard','燃える敵に直接当てると貫通弾で追撃','hit',2,75,120,{do:'shot',pierce:2,range:9},{need:'brn'}),
  art('snowBell','雪の鈴','silverBreath','frostEdge chill','frostRing frostBloom','snowcannon voice','furCoat','状態異常を与えた地点に衝撃波','status',3,65,105,{do:'nova',r:2.5}),
  // 一枠：装飾品1つと、それに属するカスタム2枠を空ける選択。
  vow('comet','孤星','starfall','keen sharp','crystalEye luckyCharm','bow crossbow','starVest','直接攻撃の会心から近くの3体に流星','crit',3,100,155,{do:'strike',n:3,r:10}),
  vow('fungus','毒の王冠','bloom','venomEdge plague','venomFang venomRing','spear net','sproutCloak','毒の敵に直接当てると最大4体に雷が走る','hit',3,95,145,{do:'chain',n:4,r:4},{need:'psn'}),
  vow('packIce','氷の号令','march','partner spiritUp','packFlute bellCharm','choir nestbox','spiritWeave','召喚獣の命中で自分の周囲を凍らせる','sumHit',4,105,155,{do:'frost',r:3.5,sec:1}),
  vow('sniper','一羽の狙撃手','lance','heavy reach','farCrystal pierceShard','crossbow spear','crystalGarb','静止して直接当てると狙った1体に光の一撃','hit',3,170,250,{do:'smite',r:12},{need:'still'}),
  vow('surge','大潮','torrent','echo split','ripplePin twinClasp','boomerang twinblade','windCape','通常攻撃から周囲へ2段の衝撃波','attack',3,80,125,{do:'multi',n:2,gap:.25,r:3},{every:5}),
  vow('whiteNight','白夜','aurora','lifebond vital','heartLocket lifeDrop','relic shield','dawnMail','HPが3割を切ると広範囲を凍結','hpCross',14,160,230,{do:'frost',r:5,sec:1.6}),
  vow('ash','灰の羽','blast','pulse gather','magnetStone hornCrest','hammer ironball','gatherApron','武器で倒すと周囲を引き寄せて爆発','kill',5,115,175,{do:'pull',r:4},{gen:1}),
  vow('offering','光の供物','heal','smite leech','lifeRing mendEdge','relic twinblade','mageRobe','回復すると狙った1体に光の一撃','heal',3,125,190,{do:'smite',r:10}),
  vow('shards','砕けた鏡','barrier','arcane backlash','filmNeck starGuard','shield sword','guardPlate','バリアが割れると近くの4体に流星','barrierBreak',5,120,185,{do:'strike',n:4,r:9}),
  vow('blazeTrail','火渡り','gale','swift linger','featherPin emberCrown','sled flipper','gliderCoat','移動で周囲を焼き、燃焼を残す','move',3.5,85,130,{do:'blaze',r:3,sec:2},{every:8}),
  vow('abyss','深い渦','vortex','wide gather','magnetStone elderRing','ironball net','gatherApron','必殺技で自分の周囲に毒の爆発','ultimate',6,180,280,{do:'boom',r:5,sec:3}),
  vow('bedrock','岩盤返し','quake','bulwark wall','ironHeart ironCrest','hammer shield','ironMail','被弾してHPを失うと防御力で反撃','hurt',2.5,190,280,{do:'nova',of:'def',r:3.5,at:'self'}),
  // ペア：受信済みの相手の位置とダウン状態だけで判定。効果は装備した本人の攻撃として扱う。
  duo('cover','relay','雷の受け渡し','thunderCall','boltEdge echo','thunderRing stormCharm','voice boomerang','galeGarb','直接当てると最大3体へ連鎖雷','hit',3,65,105,{do:'chain',n:3,r:4}),
  duo('close','shelter','背中合わせ','counterEcho','backlash rampart','clawWard shellGuard','shield ironball','ironMail','防御かバリアで受けると周囲を凍結','blocked',5,60,100,{do:'frost',r:3,sec:.8}),
  duo('apart','twilight','双子星','starBless','focus recast','killClock crystalEye','gemspit staff','starVest','必殺技で近くの3体に流星','ultimate',6,95,145,{do:'strike',n:3,r:10}),
  duo('cover','warden','護衛隊','guardianSpirit','partner pack','spiritPact queenNectar','nestbox choir','spiritWeave','召喚獣が当てると命中地点に衝撃波','sumHit',3,90,135,{do:'nova',r:2.8}),
  duo('close','hearth','焚き火','inferno','wildfire heavy','emberCrown magmaShell','axe greatsword','fireGuard','通常攻撃で自分の周囲を焼く','attack',4,65,100,{do:'blaze',r:3,sec:2},{every:5}),
  duo('rescue','floe','救援の氷床','silverBreath','chill frostEdge','snowCharm frostRing','snowcannon hammer','furCoat','直接当てると周囲を凍らせ、蘇生を助ける','hit',6,80,130,{do:'frost',r:4,sec:1.4}),
  duo('apart','signal','合図の星','starfall','reach keen','owlQuill farCrystal','bow spear','windCape','直接攻撃の会心で狙った1体に光の一撃','crit',3,115,170,{do:'smite',r:12}),
  duo('cover','seed','芽吹き','bloom','plague venomEdge','herbPin venomFang','net spear','sproutCloak','直接当てると命中地点に毒の爆発','hit',4,55,90,{do:'boom',r:2.5,sec:2}),
  duo('close','chorus','行進曲','march','pack spiritUp','bellCharm queenTiara','voice choir','spiritWeave','召喚獣の命中で自分から貫通斬撃','sumHit',3,85,130,{do:'wave'}),
  duo('cover','cross','交差射撃','lance','split pierce','pierceShard twinClasp','crossbow bow','crystalGarb','直接当てると貫通弾で追撃','hit',2.5,80,120,{do:'shot',pierce:3,range:12}),
  duo('apart','echoSea','遠鳴り','torrent','echo pulse','ripplePin killClock','boomerang sword','galeGarb','武器で倒すと近くの3体に流星','kill',3,75,110,{do:'strike',n:3,r:9},{gen:1}),
  duo('rescue','lifeline','命綱','aurora','mender vital','thankBell heartLocket','relic staff','dawnMail','必殺技で周囲の敵を弾き飛ばす','ultimate',6,135,200,{do:'nova',r:5,big:1}),
];
