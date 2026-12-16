// 界主の固有素材で同じ世界の防具か装飾品を選択。星喰いの王と別の解放条件。
import { ARMOR_LOOK,ACC_LOOK } from './models.js';
import { GEAR,GEAR_IDS } from './gear.js';
import { ICON_OF } from './iconmodels.js';
import { WORDS } from './words.js';
import { CROWN,BOSS_GIFTS } from './tune.js';

const sets=[
  ['bossBoar','horn','tuskMail','大角の突撃鎧','guardPlate','tuskSeal','突風の角笛','bell',0xffc789,0x6c4151],
  ['bossFennec','stormTail','duneCape','砂嵐の外套','windCape','dunePin','砂塵の羽根','feather',0xffdc75,0x674e85],
  ['bossGolem','giantCore','bergCoat','永久氷の毛皮','furCoat','bergStone','氷壁の核','gem',0x95eaff,0x44658c],
  ['bossFlame','emberHeart','sunPlate','紅蓮の甲冑','fireGuard','sunPulse','熔岩の鼓動','heart',0xff9153,0x532842],
  ['bossSprout','elderSeed','elderMantle','古樹の羽衣','sproutCloak','elderBud','千年の芽','leafIc',0xaff28c,0x2e6557],
  ['bossPrism','queenShard','irisRobe','結晶の礼装','crystalGarb','irisDrop','女王の雫','gem',0xe0b6ff,0x484180],
];
export const trophies=new Map();
for(const [boss,mat,armor,title,base,acc,label,icon,light,dark] of sets){
  const look=ARMOR_LOOK[base];
  ARMOR_LOOK[armor]={...look,scarf:light,wear:look.wear.map(([a,b,,...rest],i)=>[a,b,i%2?dark:light,...rest])};
  ACC_LOOK[acc]=[.1,.12,.055,light];
  for(const [id,name,slot,art] of [[armor,title,'armor',['armor']],[acc,label,'acc',[icon,light]]]){
    GEAR[id]={slot,cost:{[mat]:CROWN.forge},fx:BOSS_GIFTS[id],crown:boss};
    trophies.set(id,{boss,mat,armor,acc});
    GEAR_IDS.push(id);WORDS.name[id]='★ '+name;ICON_OF[id]=art;
  }
}
