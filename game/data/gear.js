import { BALANCE as B } from './tune.js';
import { ROOK_ITEMS } from './rook.js';
// 装備（武器・防具・装飾品）。名前は data/words.js・効果の 書き方は game/build.js の いちばん上
// slot：weapon／armor／acc  kind：武器の 種類（data/weapons.js）  cost：解放に いる 素材（null は はじめから）
// 同じ 装備は いつも 同じ 性能（強化値・ランダム性能なし）。新しい 物は 上位互換に しない
export const GEAR = {
  // 武器
  ironSword: { slot: 'weapon', kind: 'sword', cost: null, fx: [{ t: 'add', s: 'atk', v: 2 }] },
  amberBlade: { slot: 'weapon', kind: 'greatsword', cost: { sand: 30, amber: 2 }, fx: [{ t: 'on', ev: 'attack', every: 3, act: { do: 'wave', pow: 140 } }] },
  oakStaff: { slot: 'weapon', kind: 'staff', cost: { leaf: 20 }, fx: [{ t: 'add', s: 'heal', v: 4 }] },
  shortBow: { slot: 'weapon', kind: 'bow', cost: { leaf: 15, sand: 15 }, fx: [{ t: 'add', s: 'pierce', v: 1 }] },
  roundShield: {
    slot: 'weapon', kind: 'shield', cost: { sand: 20, frost: 10 },
    fx: [{ t: 'add', s: 'def', v: 10 }, { t: 'add', s: 'guard', v: 15 }, { t: 'on', ev: 'hurt', cd: .8, act: { do: 'nova', of: 'def', pow: 250, r: 2.2 } }],
  },
  // 指南書 40 の 基本の 1本ずつ（12/16）：DW01・RL01・SP01・AX01・HM01・XB01
  twinBlades: { slot: 'weapon', kind: 'twinblade', cost: { sand: 12, leaf: 8 }, fx: [{ t: 'add', s: 'crit', v: 5 }] },
  bellRelic: { slot: 'weapon', kind: 'relic', cost: { leaf: 18, frost: 6 }, fx: [{ t: 'add', s: 'heal', v: 6 }] },
  ironSpear: { slot: 'weapon', kind: 'spear', cost: { sand: 18 }, fx: [{ t: 'add', s: 'atk', v: 3 }] },
  woodAxe: { slot: 'weapon', kind: 'axe', cost: { wood: 14, leaf: 10 }, fx: [{ t: 'add', s: 'area', v: 8 }] },
  ironHammer: { slot: 'weapon', kind: 'hammer', cost: { sand: 22, ember: 8 }, fx: [{ t: 'add', s: 'def', v: 5 }] },
  woodCrossbow: { slot: 'weapon', kind: 'crossbow', cost: { wood: 12, sand: 10 }, fx: [{ t: 'add', s: 'crit', v: 8 }] },
  // 指南書 40 の 2本目・3本目（12/16）：上位互換に しない＝得意な 条件を 1つずつ。数は 遊ぶ 前の 仮
  moltenSword: { slot: 'weapon', kind: 'sword', cost: { ember: 24, magma: 1 }, fx: [{ t: 'elem', v: 'fire' }, { t: 'on', ev: 'hit', p: .35, cd: .2, act: { do: 'burn', sec: 3, at: 'target' } }] },   // SW02 斬撃に 炎
  echoSword: { slot: 'weapon', kind: 'sword', cost: { gemShard: 22, prism: 1 }, fx: [{ t: 'on', ev: 'hit', cd: .6, perAtk: 1, act: { do: 'nova', pow: 45, r: 1.6, at: 'target' } }] },   // SW03 当てた 斬撃が 小さく 反響
  frostTwin: { slot: 'weapon', kind: 'twinblade', cost: { frost: 22, core: 1 }, fx: [{ t: 'elem', v: 'ice' }, { t: 'on', ev: 'hit', p: .12, cd: .4, act: { do: 'freeze', sec: 1.2, at: 'target' } }] },   // DW02 連打で こおらせる
  shadeTwin: { slot: 'weapon', kind: 'twinblade', cost: { wood: 20, spiritLeaf: 1 }, fx: [{ t: 'on', ev: 'attack', every: 5, act: { do: 'nova', pow: 70, r: 2.2 } }] },   // DW03 5回ごとに まわりを 切る
  sandLongbow: { slot: 'weapon', kind: 'bow', cost: { sand: 28, amber: 1 }, fx: [{ t: 'add', s: 'pierce', v: 3 }, { t: 'mul', s: 'aspd', v: -12 }] },   // BW02 まっすぐ つらぬく（少し おそい）
  crystalBow: { slot: 'weapon', kind: 'bow', cost: { gemShard: 20, wood: 8 }, fx: [{ t: 'on', ev: 'hit', cd: .5, perAtk: 1, act: { do: 'nova', pow: 50, r: 1.5, at: 'target' } }] },   // BW03 当たった 所で 結晶が はじける
  sandFort: { slot: 'weapon', kind: 'shield', cost: { sand: 30, amber: 2 }, fx: [{ t: 'add', s: 'def', v: 22 }, { t: 'add', s: 'guard', v: 25 }, { t: 'mul', s: 'aspd', v: -15 }, { t: 'on', ev: 'hurt', cd: .8, act: { do: 'nova', of: 'def', pow: 300, r: 2.4 } }] },   // SH02 重い 盾（守りと 反撃・攻撃は おそい）
  moltenAegis: { slot: 'weapon', kind: 'shield', cost: { magmaPlate: 1, ember: 25 }, fx: [{ t: 'add', s: 'def', v: 12 }, { t: 'add', s: 'guard', v: 18 }, { t: 'on', ev: 'blocked', cd: 1.2, act: { do: 'nova', of: 'def', pow: 300, r: 3 } }, { t: 'on', ev: 'blocked', cd: 1.2, act: { do: 'burn', sec: 3, r: 3 } }] },   // SH03 受けたら 炎の 反撃波
  mistStaff: { slot: 'weapon', kind: 'staff', cost: { frost: 24, core: 1 }, fx: [{ t: 'elem', v: 'ice' }, { t: 'on', ev: 'hit', p: .2, cd: .3, act: { do: 'freeze', sec: 1.2, at: 'target' } }] },   // ST02 当たった 敵を こおらせる
  prismStaff: { slot: 'weapon', kind: 'staff', cost: { queenShard: 1, gemShard: 20 }, fx: [{ t: 'add', s: 'split', v: 2 }] },   // ST03 弾が 分かれる
  leafSeal: { slot: 'weapon', kind: 'relic', cost: { wood: 18, spiritLeaf: 1 }, fx: [{ t: 'add', s: 'heal', v: 6 }, { t: 'on', ev: 'hit', cd: 1, act: { do: 'heal', of: 'heal', pow: 60 } }] },   // RL02 当てると 少し 回復
  starTome: { slot: 'weapon', kind: 'relic', cost: { starShard: 2, frost: 12 }, fx: [{ t: 'on', ev: 'attack', every: 6, act: { do: 'barrier', of: 'atk', pow: B.tome } }] },   // RL03 6回ごとに 小さな バリア
  crimsonBlade: { slot: 'weapon', kind: 'greatsword', cost: { ember: 30, magma: 2 }, fx: [{ t: 'elem', v: 'fire' }, { t: 'on', ev: 'hit', p: .5, cd: .2, act: { do: 'burn', sec: 3, at: 'target' } }] },   // GS02 横なぎに 炎
  hornBlade: { slot: 'weapon', kind: 'greatsword', cost: { horn: 2, sand: 25 }, fx: [{ t: 'on', ev: 'attack', every: 4, act: { do: 'wave', pow: 260 } }] },   // GS03 4回ごとに 強い 一振り
  scorpSpear: { slot: 'weapon', kind: 'spear', cost: { scorpShell: 1, sand: 22 }, fx: [{ t: 'elem', v: 'poison' }, { t: 'on', ev: 'hit', p: .4, cd: .2, act: { do: 'poison', sec: 4, at: 'target' } }] },   // SP02 刺して 毒
  icicleSpear: { slot: 'weapon', kind: 'spear', cost: { frost: 26, core: 1 }, fx: [{ t: 'elem', v: 'ice' }, { t: 'on', ev: 'hit', p: .2, cd: .3, act: { do: 'freeze', sec: 1.2, at: 'target' } }] },   // SP03 刺して こおらせる
  emberAxe: { slot: 'weapon', kind: 'axe', cost: { ember: 18, wood: 16 }, fx: [{ t: 'on', ev: 'kill', cd: 1.5, act: { do: 'burn', sec: 3, r: 2.6 } }] },   // AX02 たおすと 炎が のこる
  elderAxe: { slot: 'weapon', kind: 'axe', cost: { elderSeed: 1, wood: 24 }, fx: [{ t: 'on', ev: 'attack', every: 3, act: { do: 'wave', pow: 110 } }] },   // AX03 3回ごとに 葉の 波
  quakeHammer: { slot: 'weapon', kind: 'hammer', cost: { sand: 30, amber: 2 }, fx: [{ t: 'add', s: 'area', v: 25 }, { t: 'on', ev: 'attack', every: 3, act: { do: 'nova', pow: 80, r: 4, look: 'quake' } }] },   // HM02 衝撃が 外へ 広がる
  iceBreaker: { slot: 'weapon', kind: 'hammer', cost: { giantCore: 1, frost: 24 }, fx: [{ t: 'vs', st: 'frz', s: 'crit', v: 25 }, { t: 'on', ev: 'hit', need: 'frz', cd: .6, act: { do: 'nova', pow: 150, r: 2, at: 'target' } }] },   // HM03 こおった 敵に 追加の 衝撃
  sandCrossbow: { slot: 'weapon', kind: 'crossbow', cost: { sand: 26, amber: 1 }, fx: [{ t: 'add', s: 'pierce', v: 4 }, { t: 'mul', s: 'aspd', v: -15 }] },   // XB02 強く つらぬく（おそい）
  eyeCrossbow: { slot: 'weapon', kind: 'crossbow', cost: { gemShard: 22, prism: 1 }, fx: [{ t: 'add', s: 'crit', v: 8 }, { t: 'add', s: 'focus', v: 14 }] },   // XB03 同じ 敵に 当てつづけると 1発ごとに 強く（5回ぶんまで）
  frostClaw: { slot: 'weapon', kind: 'flipper', cost: { frost: 20, core: 1 }, fx: [{ t: 'elem', v: 'ice' }, { t: 'on', ev: 'hit', p: .08, cd: .5, act: { do: 'freeze', sec: 1, at: 'target' } }] },   // FP02 連打で こおらせる
  ironGauntlet: { slot: 'weapon', kind: 'flipper', cost: { sand: 24, leaf: 10 }, fx: [{ t: 'add', s: 'def', v: 8 }, { t: 'add', s: 'guard', v: 10 }, { t: 'on', ev: 'blocked', cd: 1, act: { do: 'nova', of: 'def', pow: 120, r: 2 } }] },   // FP03 連打と 小さな ガードの 反撃
  frostSled: { slot: 'weapon', kind: 'sled', cost: { frost: 24 }, fx: [{ t: 'elem', v: 'ice' }, { t: 'on', ev: 'move', every: 5, act: { do: 'freeze', sec: 1, r: 2 } }] },   // SL02 すべった あとに 氷
  moltenSled: { slot: 'weapon', kind: 'sled', cost: { ember: 26, magma: 1 }, fx: [{ t: 'add', s: 'def', v: 10 }, { t: 'add', s: 'area', v: 15 }, { t: 'on', ev: 'move', every: 6, act: { do: 'burn', sec: 3, r: 2.2 } }] },   // SL03 はばの 広い 打撃と 炎
  // 指南書 40 の さいごの 4系統（12/16）：鉄球 IB・投網 NT・雪玉砲 SN・魚型ブーメラン BR。数は 遊ぶ 前の 仮
  steelBall: { slot: 'weapon', kind: 'ironball', cost: { sand: 20 }, fx: [{ t: 'add', s: 'area', v: 10 }] },   // IB01 鎖の 輪で まわりを なぐる
  blazeBall: { slot: 'weapon', kind: 'ironball', cost: { ember: 24, magma: 1 }, fx: [{ t: 'elem', v: 'fire' }, { t: 'on', ev: 'hit', p: .3, cd: .2, act: { do: 'burn', sec: 3, at: 'target' } }] },   // IB02 輪に 炎
  starChain: { slot: 'weapon', kind: 'ironball', cost: { starShard: 2, sand: 18 }, fx: [{ t: 'on', ev: 'attack', every: 3, act: { do: 'nova', pow: 70, r: 3.6 } }] },   // IB03 3回ごとに 外の 輪が 反響
  fisherNet: { slot: 'weapon', kind: 'net', cost: { leaf: 14, wood: 6 }, fx: [{ t: 'add', s: 'area', v: 8 }] },   // NT01 網で まとめて 打つ・足を おそく
  thornNet: { slot: 'weapon', kind: 'net', cost: { wood: 20, spiritLeaf: 1 }, fx: [{ t: 'elem', v: 'poison' }, { t: 'on', ev: 'hit', p: .5, cd: .1, act: { do: 'poison', sec: 4, at: 'target' } }] },   // NT02 かかった 敵に 毒
  crystalNet: { slot: 'weapon', kind: 'net', cost: { gemShard: 22, prism: 1 }, fx: [{ t: 'on', ev: 'hit', cd: .7, perAtk: 1, act: { do: 'nova', pow: 55, r: 1.8, at: 'target' } }] },   // NT03 落ちた 所で 小さく 反響
  snowCannon: { slot: 'weapon', kind: 'snowcannon', cost: { leaf: 12, sand: 8 }, fx: [{ t: 'add', s: 'atk', v: 2 }] },   // SN01 玉を ぽんと 撃つ（どの 世界でも）
  frostCannon: { slot: 'weapon', kind: 'snowcannon', cost: { frost: 24, core: 1 }, fx: [{ t: 'elem', v: 'ice' }, { t: 'on', ev: 'hit', p: .3, cd: .2, act: { do: 'freeze', sec: 1.2, at: 'target' } }] },   // SN02 落ちた 所を こおらせる
  coreCannon: { slot: 'weapon', kind: 'snowcannon', cost: { ember: 26, magma: 1 }, fx: [{ t: 'elem', v: 'fire' }, { t: 'on', ev: 'hit', p: .45, cd: .2, act: { do: 'burn', sec: 3, at: 'target' } }] },   // SN03 熱い 玉・落ちた 所が 燃える
  woodFish: { slot: 'weapon', kind: 'boomerang', cost: { wood: 14 }, fx: [{ t: 'add', s: 'aspd', v: 6 }] },   // BR01 行って もどる
  boltFish: { slot: 'weapon', kind: 'boomerang', cost: { gemShard: 20, prism: 1 }, fx: [{ t: 'elem', v: 'bolt' }, { t: 'on', ev: 'hit', cd: .9, perAtk: 1, act: { do: 'chain', n: 2, pow: 40, at: 'target' } }] },   // BR02 当たると 雷が つながる
  starFish: { slot: 'weapon', kind: 'boomerang', cost: { starShard: 2, wood: 14 }, fx: [{ t: 'on', ev: 'attack', every: 2, act: { do: 'nova', pow: 55, r: 2.4 } }] },   // BR03 2回ごとに もどりの 光
  leatherFlipper: { slot: 'weapon', kind: 'flipper', cost: { leaf: 8 }, fx: [{ t: 'add', s: 'aspd', v: 5 }] },   // FP01 革の フリッパー（無属性の 速い パンチ）
  woodSled: { slot: 'weapon', kind: 'sled', cost: { leaf: 12 }, fx: [{ t: 'add', s: 'mspd', v: 5 }] },               // SL01 木の ソリ（歩いた 距離で 体あたり）
  // 防具
  cloth: { slot: 'armor', cost: null, fx: [{ t: 'add', s: 'hp', v: 20 }] },
  ironMail: { slot: 'armor', cost: { sand: 25 }, fx: [{ t: 'add', s: 'def', v: 18 }, { t: 'add', s: 'mspd', v: -8 }] },
  mageRobe: { slot: 'armor', cost: { leaf: 20, frost: 15 }, fx: [{ t: 'add', s: 'barrier', v: 30 }, { t: 'add', s: 'heal', v: 5 }] },
  furCoat: { slot: 'armor', cost: { frost: 25 }, fx: [{ t: 'add', s: 'hp', v: 60 }, { t: 'mul', s: 'hp', v: 10 }] },
  // 指南書 41 の 防具（12/16・1つずつ ちがう 向き）
  windCape: { slot: 'armor', cost: { leaf: 22 }, fx: [{ t: 'add', s: 'mspd', v: 15 }] },                                              // 風見のケープ：移動速度
  guardPlate: { slot: 'armor', cost: { sand: 28 }, fx: [{ t: 'add', s: 'barrier', v: 45 }, { t: 'add', s: 'mspd', v: -5 }, { t: 'conv', from: 'barrier', to: 'atk', v: B.guardPlate, cap: 12 }] },   // 衛士の甲冑：バリア強化を 攻撃にも（少し 重い）
  sproutCloak: { slot: 'armor', cost: { wood: 22, leaf: 8 }, fx: [{ t: 'add', s: 'heal', v: 10 }] },                                  // 若葉の外套：回復力
  crystalGarb: { slot: 'armor', cost: { gemShard: 22, prism: 1 }, fx: [{ t: 'mul', s: 'atk', v: 10 }, { t: 'add', s: 'area', v: 15 }, { t: 'add', s: 'hp', v: -20 }] },   // 晶術師の衣：攻めと 範囲（もろい）
  thornShell: { slot: 'armor', cost: { wood: 24 }, fx: [{ t: 'add', s: 'def', v: 8 }, { t: 'on', ev: 'hurt', cd: 2.5, act: { do: 'nova', of: 'def', pow: 150, r: 1.8 } }] },   // 棘殻の甲：HP に とどいたら 小さな 反撃
  galeGarb: { slot: 'armor', cost: { leaf: 18, gleaf: 1 }, fx: [{ t: 'add', s: 'aspd', v: 15 }] },                                    // 疾風の旅衣：攻撃速度
  // 指南書 41 の 防具の のこり 7着（12/16・A08 A10 A12 A13 A14 A15 A16）
  fireGuard: { slot: 'armor', cost: { ember: 24 }, fx: [{ t: 'add', s: 'def', v: 6 }, { t: 'on', ev: 'hurt', cd: 6, act: { do: 'barrier', of: 'hp', pow: 12 } }] },          // 火守りの鎧：HP に ダメージ → 小さな バリア
  dawnMail: { slot: 'armor', cost: { sand: 22, amber: 1 }, fx: [{ t: 'add', s: 'crit', v: 10 }, { t: 'add', s: 'critDmg', v: 20 }, { t: 'add', s: 'hp', v: B.dawnHp }] },   // 夜明けの軽鎧：会心（守りは うすい）
  spiritWeave: { slot: 'armor', cost: { wood: 18, gemShard: 10 }, fx: [{ t: 'add', s: 'dur', v: 30 }, { t: 'add', s: 'sumPow', v: 10 }] },                             // 精霊織の衣：効果と 召喚が 長く つづく
  gliderCoat: { slot: 'armor', cost: { frost: 22 }, fx: [{ t: 'add', s: 'hp', v: 20 }, { t: 'on', ev: 'move', every: 7, act: { do: 'barrier', of: 'hp', pow: 5 } }] },   // 滑り師の防寒衣：歩くと 小さな バリア
  gatherApron: { slot: 'armor', cost: { leaf: 14, sand: 8 }, fx: [{ t: 'add', s: 'magnet', v: 2 }, { t: 'add', s: 'mspd', v: 6 }] },                                   // 採集家の前掛け：ひろいやすい
  plainIron: { slot: 'armor', cost: { sand: 20, gemShard: 8 }, fx: [{ t: 'add', s: 'dmgNone', v: 12 }, { t: 'add', s: 'def', v: 8 }] },                               // 無彩の鉄衣：無属性の 安定
  starVest: { slot: 'armor', cost: { starShard: 2, frost: 12 }, fx: [{ t: 'add', s: 'hp', v: 20 }, { t: 'on', ev: 'hpCross', cd: 10, act: { do: 'barrier', of: 'hp', pow: 60 } }] },   // 星晶の守衣：あぶない とき 大きめの バリア
  // 装飾品
  luckyCharm: { slot: 'acc', cost: null, fx: [{ t: 'add', s: 'crit', v: 6 }] },
  featherPin: { slot: 'acc', cost: { leaf: 15 }, fx: [{ t: 'add', s: 'aspd', v: 12 }] },
  heartLocket: { slot: 'acc', cost: { leaf: 10, frost: 10 }, fx: [{ t: 'add', s: 'hp', v: 40 }, { t: 'add', s: 'heal', v: 8 }] },
  bellCharm: { slot: 'acc', cost: { sand: 15, frost: 10 }, fx: [{ t: 'add', s: 'summon', v: 1 }, { t: 'add', s: 'sumPow', v: 15 }] },
  frostRing: { slot: 'acc', cost: { frost: 20, core: 1 }, fx: [{ t: 'elem', v: 'ice' }, { t: 'add', s: 'dmgIce', v: 15 }] },
  venomFang: { slot: 'acc', cost: { leaf: 20, gleaf: 1 }, fx: [{ t: 'on', ev: 'hit', p: .3, cd: .2, act: { do: 'poison', sec: 4 } }] },
  // 変換の 装飾（指南書 41 の D22〜D28・変換の 前の 値から 別枠に 足す・上限つき）
  ironCrest: { slot: 'acc', cost: { sand: 20 }, fx: [{ t: 'conv', from: 'def', to: 'atk', v: 12, cap: 12 }] },              // D22 防御 → 攻撃
  wallPrism: { slot: 'acc', cost: { frost: 20 }, fx: [{ t: 'conv', from: 'atk', to: 'barrier', v: B.prism, cap: 60 }] },        // D23 攻撃 → バリア
  lifeChorus: { slot: 'acc', cost: { leaf: 15, frost: 10 }, fx: [{ t: 'conv', from: 'hp', to: 'sumPow', v: 20, cap: 60 }] }, // D24 最大HP → 召喚獣
  mendEdge: { slot: 'acc', cost: { leaf: 20 }, fx: [{ t: 'conv', from: 'heal', to: 'atk', v: B.mendEdge, cap: 10 }] },               // D25 回復 → 攻撃
  ironSpring: { slot: 'acc', cost: { sand: 15, leaf: 10 }, fx: [{ t: 'conv', from: 'def', to: 'heal', v: 30, cap: 25 }] },   // D28 防御 → 回復
  // 指南書 41 の 装飾品（12/16・1つの 強みだけ）
  plainRing: { slot: 'acc', cost: { sand: 12, leaf: 8 }, fx: [{ t: 'add', s: 'dmgNone', v: 15 }] },                                   // 無彩の環
  ironHeart: { slot: 'acc', cost: { sand: 18 }, fx: [{ t: 'add', s: 'def', v: 10 }] },                                                 // 鉄心の環
  sproutBell: { slot: 'acc', cost: { wood: 12, leaf: 6 }, fx: [{ t: 'add', s: 'heal', v: 10 }] },                                      // 若葉の鈴
  compass: { slot: 'acc', cost: { leaf: 14, sand: 6 }, fx: [{ t: 'add', s: 'mspd', v: 12 }] },                                         // 歩みの羅針盤
  thunderRing: { slot: 'acc', cost: { gemShard: 20, prism: 1 }, fx: [{ t: 'elem', v: 'bolt' }, { t: 'add', s: 'dmgBolt', v: 15 }] },   // 雷鼓の環（ふつうの 攻撃が 雷に）
  emberRing: { slot: 'acc', cost: { ember: 20, magma: 1 }, fx: [{ t: 'elem', v: 'fire' }, { t: 'add', s: 'dmgFire', v: 15 }] },   // 熾火の指輪（ふつうの 攻撃が 炎に）
  cinderCharm: { slot: 'acc', cost: { ember: 18 }, fx: [{ t: 'add', s: 'dmgFire', v: 35 }] },   // 燃えさしの飾り（炎の 攻撃が ある ときに）
  venomRing: { slot: 'acc', cost: { leaf: 20, wood: 8 }, fx: [{ t: 'elem', v: 'poison' }, { t: 'add', s: 'dmgPoison', v: 15 }] },   // 毒沼の指輪（ふつうの 攻撃が 毒に・12/16）
  stormCharm: { slot: 'acc', cost: { gemShard: 18 }, fx: [{ t: 'add', s: 'dmgBolt', v: 35 }] },   // 雷雲の飾り（雷の 攻撃が ある とき・12/16）
  frostBloom: { slot: 'acc', cost: { frost: 18 }, fx: [{ t: 'add', s: 'dmgIce', v: 35 }] },                                            // 霜花の飾り（氷の 攻撃が ある とき）
  herbPin: { slot: 'acc', cost: { leaf: 14, wood: 6 }, fx: [{ t: 'add', s: 'dmgPoison', v: 35 }] },                                    // 薬草毒のピン（毒が ある とき）
  packFlute: { slot: 'acc', cost: { wood: 14, leaf: 8 }, fx: [{ t: 'add', s: 'summon', v: 2 }, { t: 'add', s: 'sumPow', v: -15 }] },  // 群れ呼びの笛：数は ふえる・1体は 弱く
  spiritPact: { slot: 'acc', cost: { spiritLeaf: 1, wood: 10 }, fx: [{ t: 'add', s: 'sumPow', v: 30 }] },                             // 精霊の契り
  filmNeck: { slot: 'acc', cost: { gemShard: 14, frost: 6 }, fx: [{ t: 'add', s: 'barrier', v: 25 }] },                               // 膜晶の首飾り
  lifeRing: { slot: 'acc', cost: { ember: 12, wood: 6 }, fx: [{ t: 'on', ev: 'hit', cd: 1.5, act: { do: 'heal', of: 'amt', pow: 10 } }] },   // 吸命の小環：直接 当てた ダメージの 1わり 回復
  farCrystal: { slot: 'acc', cost: { gemShard: 14, sand: 8 }, fx: [{ t: 'add', s: 'range', v: 20 }] },                              // D10 遠見の水晶：射程
  twinClasp: { slot: 'acc', cost: { gemShard: 12, wood: 8 }, fx: [{ t: 'add', s: 'split', v: 1 }] },                                // D11 双影の留め具：弾の 分裂
  pierceShard: { slot: 'acc', cost: { gemShard: 12, sand: 8 }, fx: [{ t: 'add', s: 'pierce', v: 2 }] },                             // D12 穿つ晶片：弾の 貫通
  killClock: { slot: 'acc', cost: { gemShard: 10, starShard: 1 }, fx: [{ t: 'on', ev: 'kill', cd: 3, act: { do: 'cdr', sec: .6 } }] },     // 撃破時計
  // ボスと 中ボスの 固有の 素材で だけ 解放（仕様書 3.7・Phase 3。上位互換に しない：くせの ある 1つの 強み）
  hornCrest: { slot: 'acc', cost: { horn: 2, leaf: 20 }, fx: [{ t: 'add', s: 'atk', v: 4 }, { t: 'on', ev: 'kill', cd: .8, act: { do: 'nova', pow: 120, r: 2.2, at: 'target' } }] },   // 大角イノシシ
  stormBand: { slot: 'acc', cost: { stormTail: 2, sand: 20 }, fx: [{ t: 'add', s: 'mspd', v: 12 }, { t: 'add', s: 'aspd', v: 12 }] },                                                 // 砂嵐の大フェネック
  giantHeart: { slot: 'acc', cost: { giantCore: 2, frost: 20 }, fx: [{ t: 'add', s: 'def', v: 15 }, { t: 'on', ev: 'hurt', cd: 3, act: { do: 'freeze', r: 2.5, sec: 1.5 } }] },   // 雪山の巨人
  queenNectar: { slot: 'acc', cost: { royalJelly: 1, leaf: 15 }, fx: [{ t: 'add', s: 'summon', v: 1 }, { t: 'on', ev: 'hit', cd: 2, act: { do: 'summon', sec: 12 } }] },         // ハチの女王
  shellGuard: { slot: 'acc', cost: { scorpShell: 1, sand: 15 }, fx: [{ t: 'add', s: 'guard', v: 10 }, { t: 'add', s: 'def', v: 10 }] },                                         // 巨大砂蠍
  // 火山・森林・結晶洞窟の ボス（12/16）：たおすと 爆発／回復すると なかま／会心で 氷の 輪
  emberCrown: { slot: 'acc', cost: { emberHeart: 2, ember: 20 }, fx: [{ t: 'add', s: 'area', v: 10 }, { t: 'on', ev: 'kill', cd: 1.2, act: { do: 'nova', pow: 160, r: 2.6, at: 'target', big: 1 } }] },   // 炎の大精霊
  elderRing: { slot: 'acc', cost: { elderSeed: 2, wood: 20 }, fx: [{ t: 'add', s: 'heal', v: 8 }, { t: 'add', s: 'summon', v: 1 }, { t: 'on', ev: 'kill', cd: 6, act: { do: 'summon', sec: 10 } }] },   // 森の主
  queenTiara: { slot: 'acc', cost: { queenShard: 2, gemShard: 20 }, fx: [{ t: 'add', s: 'crit', v: 8 }, { t: 'on', ev: 'crit', cd: 2.5, act: { do: 'freeze', r: 2.4, sec: 1.2 } }] },   // 水晶の女王
  // 火山・森林・結晶洞窟・星降る世界の 素材で（指南書 41 の D04・D06・D07・D09・D20・D27・A16 に 近い 物）
  lifeDrop: { slot: 'acc', cost: { wood: 15 }, fx: [{ t: 'add', s: 'hp', v: 45 }] },                                        // D04 生命の雫
  crystalEye: { slot: 'acc', cost: { prism: 1, gemShard: 10 }, fx: [{ t: 'add', s: 'crit', v: B.eye }] },                      // D06 晶眼の耳飾り
  amberFang: { slot: 'acc', cost: { ember: 15, magma: 1 }, fx: [{ t: 'add', s: 'critDmg', v: B.fang }] },                      // D07 琥珀の牙章
  ripplePin: { slot: 'acc', cost: { gemShard: 12 }, fx: [{ t: 'add', s: 'area', v: 15 }] },                                 // D09 波紋のブローチ
  thankBell: { slot: 'acc', cost: { spiritLeaf: 1, wood: 10 }, fx: [{ t: 'on', ev: 'heal', cd: B.thankCd, act: { do: 'barrier', of: 'heal', pow: B.thankBell } }] },   // D20 返礼の鈴
  magnetStone: { slot: 'acc', cost: { ember: 8, wood: 8 }, fx: [{ t: 'add', s: 'magnet', v: 1.5 }] },                      // D27 拾い上げの磁石
  starGuard: { slot: 'acc', cost: { starShard: 1, frost: 10 }, fx: [{ t: 'on', ev: 'hpCross', cd: 12, act: { do: 'barrier', of: 'hp', pow: 50 } }] },   // A16 星晶の守り
  snowCharm: { slot: 'acc', cost: { snowFur: 1, frost: 15 }, fx: [{ t: 'on', ev: 'hpCross', cd: 10, act: { do: 'barrier', of: 'hp', pow: 40 } }] },
  magmaShell: { slot: 'acc', cost: { magmaPlate: 1, ember: 15 }, fx: [{ t: 'add', s: 'def', v: 6 }, { t: 'on', ev: 'hurt', cd: 3, act: { do: 'nova', pow: 90, r: 2.2 } }] },   // 溶岩の大甲虫：うけたら 熱の 衝撃
  owlQuill: { slot: 'acc', cost: { owlPlume: 1, wood: 15 }, fx: [{ t: 'add', s: 'aspd', v: 8 }, { t: 'add', s: 'crit', v: 5 }] },   // 森の大ふくろう
  clawWard: { slot: 'acc', cost: { prismClaw: 1, gemShard: 15 }, fx: [{ t: 'add', s: 'guard', v: 8 }, { t: 'on', ev: 'blocked', cd: 2, act: { do: 'nova', pow: 60, r: 1.8 } }] },   // 水晶の大がに：ふせいだら はじく                            // 雪の大うさぎ
};
Object.assign(GEAR,ROOK_ITEMS);
export const GEAR_IDS = Object.keys(GEAR);
