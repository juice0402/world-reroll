// 各列はいずれかひとつ。武器種または防具の一致で同じ効果を強化する。
const row = (id,name,text,skill,custom,acc,weapon,armor) => ({
  id,name,text,skills:skill.split(' '),customs:custom.split(' '),acc:acc.split(' '),
  kinds:weapon.split(' '),armor,
});
export const LINKS = [
  row('spark','雷の切っ先','直接攻撃の会心から最大3体に雷が走る','shock critWave','sharp keen','luckyCharm thunderRing crystalEye','sword twinblade','cloth'),
  row('glacier','氷晶放電','凍った敵に直接当てると最大4体に雷が走る','frostMark frostBreath iceBreak','chill frostEdge','frostRing frostBloom','hammer snowcannon','furCoat'),
  row('spore','胞子の花','毒の敵に直接当てると周囲を巻き込む毒の爆発','venomNeedle miasma venomBurst','venomEdge plague','venomFang venomRing','net spear','sproutCloak'),
  row('flare','火花散らし','燃える敵に直接当てるとその場に衝撃波','kindle emberAura','flameEdge wildfire','emberRing cinderCharm','axe greatsword','fireGuard'),
  row('tide','満ち潮','あふれた回復で狙いを定めた敵に光の一撃','mend healWave','overflow mender','sproutBell mendEdge','staff relic','mageRobe'),
  row('bastion','砕氷城','バリアが割れると周囲に氷の一撃と凍結','shell wallBreak','backlash rampart','wallPrism filmNeck starGuard','shield hammer','guardPlate'),
  row('flock','いたずら小隊','召喚獣の一撃が敵の足元で毒の爆発を起こす','callPen sprite killSummon','pack spiritUp','bellCharm packFlute','staff net','spiritWeave'),
  row('drift','星の足あと','移動で近くの敵に最大3つの星が降る','trail windStep','swift quick','compass featherPin','sled flipper','gliderCoat'),
  row('forge','炉の番人','ガードかバリアで受けると周囲を焼く','counter interceptWave','wall bulwark','clawWard shellGuard','shield ironball','ironMail'),
  row('orbit','彗星の尾','通常攻撃を重ねると貫通弾を追加','twinShot streamShot','split pierce','twinClasp pierceShard','bow crossbow','windCape'),
  row('meteor','星読み','足を止めて直接当てると近くの最大2体に星が降る','aimMark steadfast','reach heavy','farCrystal crystalEye','crossbow spear','crystalGarb'),
  row('harvest','渦の中心','武器で倒すと周囲の敵を引き寄せ、足元で弾き飛ばす','killShock killBreath','wide gather','magnetStone hornCrest','ironball axe','gatherApron'),
  row('dawn','夜明けの羽','HPが3割を下回った瞬間に回復とバリア','lastStand lifeFlame','vital lifebond','heartLocket giantHeart','relic sword','dawnMail'),
  row('twin','二重奏','必殺技に続いて広がる衝撃波を2回放つ','echoHit huntBeat','focus echo','killClock ripplePin','boomerang greatsword','starVest'),
  row('thorn','棘返し','HPにダメージを受けると防御力で反撃','autoWall fleetWind','wall arcane','ironHeart shellGuard','flipper shield','thornShell'),
  row('nest','巣ごもり','召喚獣が当てると主人公を回復する','guardSprite spiritBreath spiritEcho','partner spiritUp','spiritPact bellCharm queenNectar','staff relic','spiritWeave'),
  row('shell','雫の繭','回復時にバリアをまとう','lifeStrike spillGuard healFlash','leech smite','lifeRing sproutBell','twinblade relic','sproutCloak'),
  row('thunder','嵐の前触れ','状態異常を与えると最大3体に雷が走る','chainBolt elemEcho','frostEdge venomEdge','stormCharm thunderRing','boomerang bow','galeGarb'),
];

// 追加系統が持つ強化先。系統の追加前の版でも同じ表で動く。
import { WEAPONS } from './weapons.js';
for(const [kind,w] of Object.entries(WEAPONS)) {
  for(const id of w.links||[]) LINKS.find(link=>link.id===id).kinds.push(kind);
}
