// 旧上限までは従来の曲線。以後は次の一点に必要な撃破数を段階的に増やす。
export const GROW = {extra:38, step:30, crowns:2, cost:3,
  low:.35, fury:35, ally:5, allies:4, gold:4, boxes:5, harvest:10};
const add=(name,icon,s,v)=>({name,icon,fx:[{t:'add',s,v}]});
const flag=(name,icon,v,text)=>({name,icon,text,fx:[{t:'flag',v}]});
const on=(name,icon,text,ev,cd,act,every,need)=>({
  name,icon,text:text+(cd?' ・ '+cd+'秒間隔':''),fx:[{t:'on',ev,cd,act,every,need,gen:2}]
});
const nova=(pow,r=2.5)=>({do:'nova',r,pow,max:8});
const chain=(pow,n=3)=>({do:'chain',pow,n});
const shield=pow=>({do:'barrier',of:'hp',pow});
const aura=(v,sec)=>({do:'tempo',v,sec});
const wave=pow=>({do:'wave',pow});
const summon=sec=>({do:'summon',sec});
const cut=sec=>({do:'cdr',sec});
const strike=(pow,n)=>({do:'strike',pow,n,r:7});
const mark=(kind,sec,r)=>({do:kind,sec,r});
const G=GROW;
export const ROOTS={
 atk:['刃研ぎ','急所','会心の極み','剛力'],
 def:['体幹','鉄壁','堅守','盾の刃'],
 heal:['祈り','吸命','結界','あふれる守り'],
 odd:['長い契り','広がる輪','仲間の絆','分かれ星'],
 spd:['軽い足','早技','引き寄せ','時渡り']
};
export const EXPLORE=[
 add('星の羅針盤','luckyCharm','magnet',.6),add('旅支度','trail','mspd',3),
 add('遠眼鏡','lance','range',5),on('宝探しの勘','keen','撃破で必殺を0.4秒短縮','kill',3,cut(.4))
];
// 各枝は 入口 → 二択 → 特技 → 中継 → 特技二択 → 奥義。分岐は両取りも可。
export const BRANCHES={
 atk:[
  add('剣気','sharp','dmgNone',6),add('深手','venomFang','critDmg',10),add('一心','keen','focus',1),
  on('爆心','blast','会心で小爆発 70%','crit',1.6,nova(70)),
  add('覚悟','lastStand','hp',8),
  on('血潮','quick','被弾で攻速+18%・3秒','hurt',5,aura(18,3)),
  on('窮鼠','counter','瀕死に転じると衝撃波 160%','hpCross',6,nova(160,4)),
  flag('背水の陣','crimsonBlade','fury','HP'+G.low*100+'%以下で威力+'+G.fury+'%'),
  add('連斬','twinBlades','aspd',4),add('鋭気','a2','crit',3),add('大振り','s1','area',6),
  on('追い刃','echo','攻撃5回で斬波 65%','attack',0,wave(65),5),
  add('剣先','lance','range',5),
  on('火花','heavy','会心で2秒の燃焼','crit',1.5,mark('burn',2)),
  on('断雷','counter','撃破で連鎖雷 65%','kill',2,chain(65)),
  on('千刃一閃','echoSword','攻撃7回で周囲5体に流星 125%','attack',0,strike(125,5),7)
 ],
 def:[
  add('石壁','ironCrest','def',3),add('息継ぎ','mend','heal',2),add('備え','shell','barrier',8),
  on('氷の砦','frostMark','バリア破壊で周囲を1秒凍結','barrierBreak',4,mark('freeze',1,3)),
  add('行軍','trail','mspd',3),
  on('氷道','silverBreath','16マスで周囲を0.6秒凍結','move',0,mark('freeze',.6,2.5),16),
  on('堅陣','wallPrism','必殺で最大HPの5%の壁','ultimate',1,shield(5)),
  on('移動要塞','moltenAegis','12マスごとに最大HPの3%の壁','move',0,shield(3),12),
  add('重装','ironMail','hp',12),add('石肌','quake','guard',3),add('闘気','sharp','atk',1),
  on('返し技','counter','被弾で周囲に反撃 90%','hurt',2,nova(90)),
  add('防陣','autoWall','def',4),
  on('返り雷','starfall','防いだ時に連鎖雷 75%','blocked',2,chain(75)),
  on('鏡の刃','echo','壁が破れると斬波 110%','barrierBreak',2,wave(110)),
  on('不落の城','sandFort','必殺で反撃を3回蓄える・8秒','ultimate',1,{do:'guard',pow:180,n:3,sec:8})
 ],
 heal:[
  add('火種','blast','dmgFire',10),add('雪華','frostMark','dmgIce',10),add('毒牙','venomFang','dmgPoison',10),
  on('発火','heavy','命中で3秒の燃焼','hit',1.2,mark('burn',3)),
  add('余熱','s4','dur',8),
  on('毒の刻印','miasma','命中で3秒の毒','hit',1.5,mark('poison',3)),
  on('氷の刻印','silverBreath','命中で0.8秒凍結','hit',2.6,mark('freeze',.8)),
  on('属性暴走','prismStaff','炎・氷・毒の2種が重なると爆発 180%','status',1.5,nova(180,3),0,'mixed'),
  add('魔力循環','vortex','haste',4),add('遠雷','starfall','dmgBolt',10),add('詠唱','lifeChorus','cdr',5),
  on('星の導き','keen','必殺で周囲3体に流星 105%','ultimate',1,strike(105,3)),
  add('魔法陣','frostRing','area',6),
  on('雷鳴','shock','状態異常を与えると連鎖雷 60%','status',2,chain(60)),
  on('星読み','s4','会心で必殺を0.6秒短縮','crit',2,cut(.6)),
  on('双星の祝福','starTome','必殺で3秒間、自動スキルの時計が倍速','ultimate',1,{do:'bless',sec:3})
 ],
 odd:[
  add('絆の力','o3','sumPow',8),add('呼び声','bellCharm','dur',8),add('爪研ぎ','sharp','sumPow',10),
  on('雪の仲間','callPen','9秒ごとに仲間を召喚・7秒','tick',0,summon(7),9),
  add('大家族','lifeChorus','summon',1),
  on('応援歌','quick','仲間の命中で攻速+12%・2秒','sumHit',4,aura(12,2)),
  on('集合の鐘','aurora','撃破で仲間を召喚・5秒','kill',6,summon(5)),
  flag('大行進','march','parade','仲間1体につき本人の威力+'+G.ally+'%（最大'+G.allies+'体）'),
  add('精霊の息','s2','dur',6),add('共闘','a1','atk',1),add('牙の契約','venomFang','sumPow',12),
  on('使い魔','sprite','攻撃10回で仲間を召喚・6秒','attack',0,summon(6),10),
  add('共振','shock','area',5),
  on('氷の爪','frostClaw','仲間の命中で1秒凍結','sumHit',2.8,mark('freeze',1)),
  on('雷の爪','ironGauntlet','仲間の命中で連鎖雷 60%','sumHit',2,chain(60)),
  on('王の呼び声','bellRelic','必殺で大精霊を召喚・10秒','ultimate',1,{do:'guardian',sec:10})
 ],
 spd:[
  add('追風','gale','mspd',4),add('疾駆','s1','range',5),add('瞬撃','sharp','crit',2),
  on('飛燕','lance','10マスで斬波 60%','move',0,wave(60),10),
  add('手さばき','quick','aspd',4),
  on('風の刃','echo','攻撃6回で斬波 85%','attack',0,wave(85),6),
  on('雷足','s1','13マスで連鎖雷 70%','move',0,chain(70),13),
  on('残像','shadeTwin','8マスごとに近くの2体へ追撃 95%','move',0,strike(95,2),8),
  add('旋風','vortex','area',6),add('加速','s2','aspd',4),add('風切り','featherPin','mspd',4),
  on('風圧','shock','15マスで周囲に衝撃 90%','move',0,nova(90),15),
  add('時の羽','s4','cdr',4),
  on('追い風の歌','bellCharm','撃破で攻速+16%・2秒','kill',4,aura(16,2)),
  on('疾風の時計','s4','12マスで必殺を0.5秒短縮','move',0,cut(.5),12),
  on('嵐の目','frostSled','必殺で3連衝撃波 95%','ultimate',1,{do:'multi',n:3,pow:95,gap:.25,r:3})
 ],
 seek:[
  add('採集','luckyCharm','magnet',.5),add('身軽','featherPin','mspd',3),add('丈夫な靴','s1','hp',10),
  flag('豊作','bloom','harvest','通常素材を'+G.harvest+'回拾うごとに1個追加'),
  add('先見','lance','range',5),
  on('道しるべ','keen','6秒ごとに近くの2体へ流星 95%','tick',0,strike(95,2),6),
  on('旅の護符','shell','18マスで最大HPの2%の壁','move',0,shield(2),18),
  flag('黄金律','starfall','gold','宝箱ごとに威力+'+G.gold+'%（冒険中'+G.boxes+'箱まで）'),
  add('狩人','shortBow','range',6),add('目利き','a2','crit',2),add('熟練','s4','haste',3),
  on('狩りの合図','bellCharm','撃破で斬波 75%','kill',2.4,wave(75)),
  add('拾い上げ','vortex','magnet',.6),
  on('狩りの罠','miasma','撃破で自分の周囲に毒・2秒','kill',4,mark('poison',2,3)),
  on('追跡者','trail','撃破で周囲に爆発 80%','kill',2,nova(80)),
  on('流星の雨','crystalBow','撃破で周囲4体に流星 120%','kill',3,strike(120,4))
 ]
};
// 順序に関係なく同じ共鳴。追加の戦闘ループを持たない。
export const DUETS={
 atk_def:['盾割り','atk',2],atk_heal:['魔剣','crit',4],atk_odd:['群狼','sumPow',18],atk_spd:['早太刀','aspd',7],atk_seek:['一攫千金','critDmg',18],
 def_heal:['聖域','barrier',15],def_odd:['群れの砦','hp',20],def_spd:['風の盾','guard',4],def_seek:['旅の鎧','def',6],
 heal_odd:['精霊祭','dur',15],heal_spd:['高速詠唱','haste',6],heal_seek:['天文台','cdr',7],
 odd_spd:['渡り鳥','mspd',6],odd_seek:['旅の一座','summon',1],spd_seek:['地平線','area',12]
};
