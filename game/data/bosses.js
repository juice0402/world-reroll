// ボスと 共鳴の 中ボス（仕様書 3.7・7・Phase 3）。形と 動きは data/foes.js（もとの 敵を 大きく した 物）
// BOSSES：10ロールごとに 3つから えらぶ（dim その ボスの 世界・mat かならず 落とす 固有の 素材・n こ・exp スキルポイントの 加点〔たおした 数に 足す〕）
// RESO：左右が 同じ 世界に なった とき 1回だけ 出る 中ボス（同じ 組みで くりかえし 出さない）
export const BOSSES = {
  bossBoar: { dim: 'grass', mat: 'horn', n: 2, exp: 40 },
  bossFennec: { dim: 'desert', mat: 'stormTail', n: 2, exp: 40 },
  bossGolem: { dim: 'snow', mat: 'giantCore', n: 2, exp: 40 },
};
export const BOSS_IDS = Object.keys(BOSSES);
export const RESO = {
  grass: { foe: 'queenBee', mat: 'royalJelly', n: 1, exp: 20 },
  desert: { foe: 'giantScorp', mat: 'scorpShell', n: 1, exp: 20 },
  snow: { foe: 'snowHare', mat: 'snowFur', n: 1, exp: 20 },
};
// 固有の 素材（落とし物の 色）
export const BOSS_MATS = {
  horn: 0xf2ead8, stormTail: 0xf0c27a, giantCore: 0x6fd8ff,
  royalJelly: 0xffd25a, scorpShell: 0x8a5a3c, snowFur: 0xf4f8fb,
};
// 救済枠（仕様書 6.3 の 試作例）：今回 じっさいに すすんだ ロール数 → 何種類 持ちかえれるか（1枠＝1種類を ぜんぶ）
export const RESCUE = [[5, 1], [10, 2], [20, 3], [30, 4], [40, 5]];
export const rescueSlots = n => { let s = 0; for (const [r, k] of RESCUE) if (n >= r) s = k; return s; };
// 開始難易度（ボスを たおした ロールまで 解放）
export const STARTS = [0, 10, 20, 30];
