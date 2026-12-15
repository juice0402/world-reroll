// 武器（Phase 1 は 剣と 杖の 2つ・Phase 2 で 双剣・弓・盾・聖具と カスタム）
// arc：まわりを 切る（reach 届く・arc 角度）／bolt：弾を 撃つ（range 届く・speed 弾の 速さ）
// rate：1秒に 何回 dmg：1回の 強さ knock：はじく
export const WEAPONS = {
  sword: { name: '剣', kind: 'arc', rate: 1.8, dmg: 10, reach: 2.3, arc: 160, knock: .55 },
  staff: { name: '杖', kind: 'bolt', rate: 2.6, dmg: 9, range: 8, speed: 14, knock: .25 },
};
// 必殺技（Phase 1 は 1つ・キャラを タップ。半径と 強さと もどる 秒は TUNE）
export const SPECIAL = { name: 'ペンギン ボム' };
