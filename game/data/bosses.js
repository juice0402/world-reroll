// ボスと 共鳴の 中ボス（仕様書 3.7・7・Phase 3）。形と 動きは data/foes.js（もとの 敵を 大きく した 物）
// BOSSES：10ロールごとに 3つから えらぶ（dim その ボスの 世界・mat かならず 落とす 固有の 素材・n こ・exp スキルポイントの 加点〔たおした 数に 足す〕）
// RESO：左右が 同じ 世界に なった とき 1回だけ 出る 中ボス（同じ 組みで くりかえし 出さない）
import { KING } from './legend.js';
import { LEGEND } from './tune.js';
export const BOSSES = {
  bossBoar: { hint: '足元から離れる', dim: 'grass', mat: 'horn', n: 2, exp: 40 },
  bossFennec: { hint: '進路を変える', dim: 'desert', mat: 'stormTail', n: 2, exp: 40 },
  bossGolem: { hint: '炎・毒で阻止', dim: 'snow', mat: 'giantCore', n: 2, exp: 40 },
  // 火山・森林・結晶洞窟（12/16・指南書 39 の ボス 6体）
  bossFlame: { hint: '大技は離れて', dim: 'volcano', mat: 'emberHeart', n: 2, exp: 40 },
  bossSprout: { hint: '２体倒して阻止', dim: 'forest', mat: 'elderSeed', n: 2, exp: 40 },
  bossPrism: { hint: '集中攻撃で阻止', dim: 'crystal', mat: 'queenShard', n: 2, exp: 40 },
};
export const BOSS_IDS = Object.keys(BOSSES);
// 常設の抽選には混ぜない。条件を満たす回だけ三枚目を置き換える。
BOSSES[KING] = { dim:'crystal', mat:'starHeart', n:LEGEND.drops, exp:LEGEND.xp, fixedDrop:true, hint:'裏ボス' };
export const RESO = {
  grass: { foe: 'queenBee', mat: 'royalJelly', n: 1, exp: 20 },
  desert: { foe: 'giantScorp', mat: 'scorpShell', n: 1, exp: 20 },
  snow: { foe: 'snowHare', mat: 'snowFur', n: 1, exp: 20 },
  volcano: { foe: 'magmaBeetle', mat: 'magmaPlate', n: 1, exp: 20 },
  forest: { foe: 'greatOwl', mat: 'owlPlume', n: 1, exp: 20 },
  crystal: { foe: 'prismCrab', mat: 'prismClaw', n: 1, exp: 20 },
};
// 固有の 素材（落とし物の 色）
export const BOSS_MATS = {
  starHeart: 0xffb641, horn: 0xf2ead8, stormTail: 0xf0c27a, giantCore: 0x6fd8ff, emberHeart: 0xff7a3a, elderSeed: 0xa8d86a, queenShard: 0xd8c8ff,
  royalJelly: 0xffd25a, scorpShell: 0x8a5a3c, snowFur: 0xf4f8fb,
  magmaPlate: 0xff6a30, owlPlume: 0xd8b080, prismClaw: 0xb8d8ff,
};
// 救済枠（仕様書 6.3 の 試作例）：今回 じっさいに すすんだ ロール数 → 何種類 持ちかえれるか（1枠＝1種類を ぜんぶ）
export const RESCUE = [[3, 1], [10, 2], [20, 3], [30, 4], [40, 5]];   // 12/16：1枠めは 3ロールから（はじめの 5分で 持ちかえりを 1回 ためせる）
export const rescueSlots = n => { let s = 0; for (const [r, k] of RESCUE) if (n >= r) s = k; return s; };
