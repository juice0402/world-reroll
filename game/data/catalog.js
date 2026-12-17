import { GEAR } from './gear.js';
// 品物の性能や素材はそのまま。行は同じ時期に出会う品をまとめたもの。
// 個別の討伐条件がある装備は通常の入荷表に入れない。
import { CATALOG_ROLLS } from './tune.js';
const batches = [
  // はじめの6本、衝撃波・歩き・回復・守り。カスタムは 4つ 持って 始まり、3つ（急所ねらい・生命・ひろがり）が 宝石屋に 並ぶ（12/18）。槍と斧は はじめから 鍛冶屋に 並ぶ（12/17 しょーくん：買える 武器が ゼロだと 目標が なくなる）
  'ironSword amberBlade shortBow twinBlades oakStaff ironHammer ironSpear woodAxe cloth ironMail luckyCharm featherPin shock trail mend shell sharp quick wall swift keen vital wide blast heal',
  // 最初の帰還前から、攻撃と生存の選択
  'windCape heartLocket sproutBell counter critWave lifeStrike gale',
  // 防御と回復
  'roundShield bellRelic furCoat mageRobe ironHeart shellGuard lifeRing autoWall healWave lastStand bulwark mender leech barrier',
  // 氷・毒・火
  'woodCrossbow snowCannon frostRing venomFang emberRing frostBreath miasma emberAura frostEdge venomEdge flameEdge vortex',
  // 召喚と機動
  'leatherFlipper woodSled fisherNet gliderCoat bellCharm compass packFlute callPen sprite windStep fleetWind pack spiritUp gather quake',
  // 最初の界主、全武器種が揃う
  'steelBall woodFish guardPlate gatherApron thunderRing wallPrism twinClasp hornCrest chainBolt interceptWave twinShot killShock boltEdge split rampart heavy thunderCall counterEcho',
  // 凍結と反撃
  'mistStaff frostTwin iceBreaker icicleSpear frostCannon thornShell frostBloom filmNeck clawWard snowCharm frostMark iceBreak wallBreak steadfast chill backlash arcane silverBreath',
  // 継続ダメージ
  'moltenSword emberAxe shadeTwin thornNet blazeBall fireGuard cinderCharm venomRing herbPin emberCrown kindle venomNeedle venomBurst elemEcho wildfire plague linger inferno bloom',
  // 召喚の連携
  'leafSeal prismStaff elderAxe crystalNet spiritWeave sproutCloak spiritPact queenNectar elderRing queenTiara killSummon guardSprite spiritBreath spiritEcho partner lifebond overflow guardianSpirit march',
  // 遠距離と集中
  'sandLongbow sandCrossbow crystalBow eyeCrossbow boltFish crystalGarb farCrystal pierceShard crystalEye stormCharm stormBand aimMark streamShot echoHit pierce reach echo lance',
  // 回復から攻撃へ
  'sandFort moltenAegis ironGauntlet quakeHammer dawnMail plainIron ironCrest ironSpring lifeChorus mendEdge giantHeart thankBell plainRing healFlash spillGuard lifeFlame smite plain pulse aurora',
  // 撃破を次の一手につなぐ
  'crimsonBlade hornBlade scorpSpear moltenSled coreCannon galeGarb killClock lifeDrop magnetStone amberFang magmaShell huntBeat killBreath focus recast torrent',
  // 星の装備
  'echoSword starTome frostClaw frostSled starChain starFish starVest ripplePin starGuard owlQuill starBless starfall',
];
export const STOCK = new Map(batches.flatMap((row,i)=>row.split(' ').map(id=>[id,CATALOG_ROLLS[i]])));
// 追加武器は自分の入荷ロールを持つ。討伐条件だけの品は通常入荷の対象外。
for(const [id,d] of Object.entries(GEAR)) if(Number.isSafeInteger(d.roll)) STOCK.set(id,d.roll);
