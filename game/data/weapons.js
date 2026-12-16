import { ROOK } from './tune.js';
// 武器の 種類（ふつうの 攻撃の 動き）。どの 装備が どの 種類かは data/gear.js の kind
// arc：まわりを 切る（reach 届く・arc 角度）／bolt：弾を 撃つ（range 届く・speed 弾の 速さ・pierce 貫通）
// rate：1秒に 何回（攻撃速度で 速くなる）  mult：1回の 強さ（攻撃力 × mult）  knock：はじく  model：形（data/models.js）
// 属性は 武器に 固定しない（カスタムや 装飾品で かえる）
export const WEAPONS = {
  ...ROOK.weapons,
  sword: { kind: 'arc', rate: 2.0, mult: .9, reach: 2.3, arc: 160, knock: .55, model: 'sword' },
  greatsword: { kind: 'arc', rate: 1.2, mult: 1.8, reach: 2.8, arc: 200, knock: .95, model: 'greatsword' },
  staff: { kind: 'bolt', rate: 2.6, mult: .9, range: 8, speed: 14, knock: .25, model: 'staff', shot: 'bolt' },
  bow: { kind: 'bolt', rate: 2.2, mult: .86, range: 10.5, speed: 22, knock: .15, pierce: 1, model: 'bow', shot: 'arrow' },
  shield: { kind: 'arc', rate: 1.5, mult: .9, reach: 1.7, arc: 130, knock: 1.5, model: 'shield', bash: 1 },
  // フリッパー（指南書 40 の FP）：翼に つける 手甲・短い とどき・左右 かわりばんこの 速い 連打（1発ごとに べつの 攻撃）
  flipper: { kind: 'arc', rate: 4.2, mult: .46, reach: 1.35, arc: 110, knock: .25, model: 'flipper', twin: 1 },
  // ソリ（指南書 40 の SL）：腹ばいで すべる。止まって いても 前に 短い 打撃・歩いた 距離で 勢い → 動いて いる あいだ 体あたり（game/sled.js）
  //   glide：full 何マスで 勢い いっぱい・decay 止まって 何秒で 0・ram 体あたりの 間・ramMult 体あたりの 強さ・r 体あたりの 半径・bonus 勢いで ふつうの 攻撃が 何倍まで 強く
  // 指南書 40 の のこりの 系統（12/16・基本の 1本ずつ）。上位互換に しない：とどき・はば・速さ・1発の 重さで 手ざわりを 分ける
  // 双剣 DW：左右 かわりばんこの 速い 斬撃（blade：弧を 出す）・槍 SP：ほそく 長い 刺突・斧 AX：はばの 広い 振り・ハンマー HM：まわり ぜんぶへ 重い 一打（rate 低い）
  twinblade: { kind: 'arc', rate: 3.4, mult: .52, reach: 1.75, arc: 140, knock: .3, model: 'twinblade', twin: 1, blade: 1 },
  spear: { kind: 'arc', rate: 1.8, mult: 1.1, reach: 3.7, arc: 34, knock: .6, model: 'spear' },
  axe: { kind: 'arc', rate: 1.45, mult: 1.3, reach: 2.2, arc: 230, knock: .8, model: 'axe' },
  hammer: { kind: 'arc', rate: 1.0, mult: 2.0, reach: 2.0, arc: 360, knock: 1.3, model: 'hammer', quake: 1 },
  // 聖具 RL：近めの 光の 弾が 敵を ぬける・石弓 XB：遠くへ 重い 1発（pose：かまえ方）
  relic: { kind: 'bolt', rate: 2.1, mult: .82, range: 6, speed: 10, knock: .2, pierce: 2, model: 'relic', shot: 'bolt' },
  crossbow: { kind: 'bolt', rate: 1.1, mult: 2.1, range: 12.5, speed: 30, knock: .5, pierce: 1, model: 'crossbow', shot: 'arrow', pose: 'bow' },
  // 指南書 40 の さいごの 4系統（12/16）。鉄球 IB：鎖の 輪で まわり ぜんぶ（ハンマーより 遠く・1発は 軽め）
  ironball: { kind: 'arc', rate: .95, mult: 1.5, reach: 3.0, arc: 360, knock: 1.1, model: 'ironball', ball: 1 },
  // 投網 NT・雪玉砲 SN：山なりに 投げて 落ちた 所の まわりを ぜんぶ（lob：r 半径・t 飛ぶ 秒・h 高さ・slow 足を おそくする 秒〔ボスには 効かない〕・knock はじく〔−は 内へ〕・c 色）
  net: { kind: 'bolt', rate: 1.25, mult: .9, range: 7, speed: 12, knock: .1, model: 'net', shot: 'net', lob: { r: 2.1, t: .42, h: 1.6, slow: 1.8, knock: -1.5, c: 0xe8dcc0, grow: 1.2, spin: 3 } },
  snowcannon: { kind: 'bolt', rate: .95, mult: 1.7, range: 9.5, speed: 12, knock: .6, model: 'cannon', shot: 'ball', pose: 'bow', lob: { r: 1.7, t: .5, h: 2.2, knock: 5, c: 0xffffff } },
  // 魚型ブーメラン BR：行って もどる（back）。行きと 帰りで 1回ずつ・とおった 敵 ぜんぶ
  boomerang: { kind: 'bolt', rate: 1.3, mult: .8, range: 6.5, speed: 13, knock: .2, model: 'boomerang', shot: 'fish', back: 1 },
  sled: { kind: 'arc', rate: 1.5, mult: .7, reach: 1.5, arc: 120, knock: .7, model: 'sled', sled: 1, glide: { full: 5, decay: 1.2, ram: .3, ramMult: .55, r: 1.2, bonus: .5 } },
};
