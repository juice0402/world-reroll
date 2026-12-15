// 武器の 種類（ふつうの 攻撃の 動き）。どの 装備が どの 種類かは data/gear.js の kind
// arc：まわりを 切る（reach 届く・arc 角度）／bolt：弾を 撃つ（range 届く・speed 弾の 速さ・pierce 貫通）
// rate：1秒に 何回（攻撃速度で 速くなる）  mult：1回の 強さ（攻撃力 × mult）  knock：はじく  model：形（data/models.js）
// 属性は 武器に 固定しない（カスタムや 装飾品で かえる）
export const WEAPONS = {
  sword: { kind: 'arc', rate: 2.0, mult: .9, reach: 2.3, arc: 160, knock: .55, model: 'sword' },
  greatsword: { kind: 'arc', rate: 1.2, mult: 1.8, reach: 2.8, arc: 200, knock: .95, model: 'greatsword' },
  staff: { kind: 'bolt', rate: 2.6, mult: .9, range: 8, speed: 14, knock: .25, model: 'staff', shot: 'bolt' },
  bow: { kind: 'bolt', rate: 2.2, mult: .8, range: 10.5, speed: 22, knock: .15, pierce: 1, model: 'bow', shot: 'arrow' },
  shield: { kind: 'arc', rate: 1.5, mult: .7, reach: 1.7, arc: 130, knock: 1.5, model: 'shield', bash: 1 },
  // フリッパー（指南書 40 の FP）：翼に つける 手甲・短い とどき・左右 かわりばんこの 速い 連打（1発ごとに べつの 攻撃）
  flipper: { kind: 'arc', rate: 4.2, mult: .42, reach: 1.35, arc: 110, knock: .25, model: 'flipper', twin: 1 },
  // ソリ（指南書 40 の SL）：腹ばいで すべる。止まって いても 前に 短い 打撃・歩いた 距離で 勢い → 動いて いる あいだ 体あたり（game/sled.js）
  //   glide：full 何マスで 勢い いっぱい・decay 止まって 何秒で 0・ram 体あたりの 間・ramMult 体あたりの 強さ・r 体あたりの 半径・bonus 勢いで ふつうの 攻撃が 何倍まで 強く
  sled: { kind: 'arc', rate: 1.5, mult: .7, reach: 1.5, arc: 120, knock: .7, model: 'sled', sled: 1, glide: { full: 5, decay: 1.2, ram: .3, ramMult: .55, r: 1.2, bonus: .5 } },
};
