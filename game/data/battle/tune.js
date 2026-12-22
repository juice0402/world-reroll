// 戦闘の補正。蘇生と復活アイテムのHPは別枠。
export const BATTLE = {
  attack:1.25, pair:1.15, bossAttack:1.3, bossHp:.8,
  shield:.4, heal:.75, rest:5, regen:.1,
  chips:6, lightChips:2, chipLife:.28, chipBudget:24, chargeSteps:32
};

// 表示のみ。名前とモデルの間隔はCSSピクセル。
export const CLARITY = {
  gap:12, size:1.38, lightSize:1.2, duration:1.35, lift:.24,
  crossSpacing:.78, crossRise:1.35, tilt:-.82, accentLife:.62
};
