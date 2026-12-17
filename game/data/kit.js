import { BALANCE as B } from './tune.js';
// カスタム（8つの 穴に はめる・全部の 装備で 共通・同じ 物は 1か所だけ）・自動スキル（3枠）・必殺技（1枠）
// 名前は data/words.js・効果の 書き方は game/build.js の いちばん上・cost：解放に いる 素材（null は はじめから）
export const CUSTOMS = {
  sharp: { cost: null, fx: [{ t: 'mul', s: 'atk', v: 25 }] },
  quick: { cost: null, fx: [{ t: 'add', s: 'aspd', v: 15 }] },
  keen: { cost: { leaf: 10 }, fx: [{ t: 'add', s: 'crit', v: 8 }] },
  heavy: { cost: { sand: 12 }, fx: [{ t: 'add', s: 'critDmg', v: 40 }] },
  plain: { cost: { leaf: 10, sand: 10 }, fx: [{ t: 'add', s: 'dmgNone', v: 20 }] },
  echo: { cost: { sand: 15, amber: 1 }, fx: [{ t: 'on', ev: 'hit', need: 'crit', cd: .25, act: { do: 'nova', of: 'amt', pow: 35, r: 1.8, at: 'target' } }] },
  wide: { cost: { leaf: 10 }, fx: [{ t: 'add', s: 'area', v: 20 }] },
  swift: { cost: { leaf: 8 }, fx: [{ t: 'add', s: 'mspd', v: 12 }] },
  wall: { cost: { sand: 10 }, fx: [{ t: 'add', s: 'def', v: 12 }] },
  bulwark: { cost: { sand: 20, frost: 10 }, fx: [{ t: 'conv', from: 'def', to: 'atk', v: 9, cap: 9 }] },
  arcane: { cost: { frost: 20 }, fx: [{ t: 'conv', from: 'atk', to: 'barrier', v: B.arcane, cap: 120 }] },
  overflow: { cost: { leaf: 15, frost: 10 }, fx: [{ t: 'on', ev: 'overheal', cd: B.excessCd, act: { do: 'barrier', of: 'amt', pow: B.overflow } }] },
  backlash: { cost: { frost: 15, sand: 10 }, fx: [{ t: 'on', ev: 'barrierBreak', cd: 1, act: { do: 'nova', pow: 300, r: 3 } }, { t: 'on', ev: 'blocked', cd: 1.2, act: { do: 'nova', of: 'bar', pow: 30, r: 3, at: 'self' } }] },
  smite: { cost: { leaf: 15, gleaf: 1 }, fx: [{ t: 'conv', from: 'heal', to: 'atk', v: B.smite, cap: 8 }, { t: 'on', ev: 'heal', cd: .5, act: { do: 'nova', of: 'amt', pow: 150, r: 2.2 } }] },
  lifebond: { cost: { leaf: 20, gleaf: 1 }, fx: [{ t: 'conv', from: 'hp', to: 'sumPow', v: 25, cap: 80 }] },
  pack: { cost: { leaf: 12, sand: 8 }, fx: [{ t: 'add', s: 'summon', v: 1 }] },
  partner: { cost: { frost: 15, core: 1 }, fx: [{ t: 'flag', v: 'solo' }] },
  chill: { cost: { frost: 15 }, fx: [{ t: 'vs', st: 'frz', s: 'crit', v: 35 }] },
  // 炎（12/16）：燃やす・燃えて いる 敵から 広げる
  boltEdge: { cost: { gemShard: 12 }, fx: [{ t: 'on', ev: 'hit', p: .2, cd: .2, act: { do: 'chain', n: 2, pow: 35, at: 'target' } }] },   // 雷撃：当てると となりへ 雷
  flameEdge: { cost: { ember: 12 }, fx: [{ t: 'on', ev: 'hit', p: .2, cd: .15, act: { do: 'burn', sec: 3, at: 'target' } }] },
  wildfire: { cost: { ember: 15, wood: 10 }, fx: [{ t: 'on', ev: 'kill', need: 'brn', cd: .1, act: { do: 'burn', sec: 3, r: 2.5, at: 'target' } }] },
  frostEdge: { cost: { frost: 12 }, fx: [{ t: 'on', ev: 'hit', p: .2, cd: .15, act: { do: 'freeze', sec: 1.2, at: 'target' } }] },
  plague: { cost: { leaf: 15, sand: 10 }, fx: [{ t: 'on', ev: 'kill', need: 'psn', cd: .1, act: { do: 'boom', pow: 60, r: 2, sec: 3, at: 'target' } }] },
  pierce: { cost: { sand: 10 }, fx: [{ t: 'add', s: 'pierce', v: 1 }] },
  split: { cost: { sand: 12, leaf: 8 }, fx: [{ t: 'add', s: 'split', v: 1 }] },
  leech: { cost: { leaf: 12 }, fx: [{ t: 'add', s: 'leech', v: 3 }] },
  focus: { cost: { frost: 10 }, fx: [{ t: 'add', s: 'cdr', v: 15 }] },
  linger: { cost: { leaf: 8, frost: 8 }, fx: [{ t: 'add', s: 'dur', v: 30 }] },
  // 指南書 41 の のこり（12/16）：C04 生命・C05 癒し・C11 遠達・C17 毒・C20 精霊強化・C21 防壁・C22 再動・C25 鼓動・C26 回収
  vital: { cost: { leaf: 10 }, fx: [{ t: 'add', s: 'hp', v: 35 }] },
  mender: { cost: { leaf: 12 }, fx: [{ t: 'add', s: 'heal', v: 8 }] },
  reach: { cost: { sand: 10, leaf: 6 }, fx: [{ t: 'add', s: 'range', v: 15 }] },
  venomEdge: { cost: { leaf: 12 }, fx: [{ t: 'on', ev: 'hit', p: .2, cd: .15, act: { do: 'poison', sec: 4, at: 'target' } }] },
  spiritUp: { cost: { wood: 12 }, fx: [{ t: 'add', s: 'sumPow', v: 25 }] },
  rampart: { cost: { frost: 12 }, fx: [{ t: 'add', s: 'barrier', v: 30 }, { t: 'conv', from: 'barrier', to: 'atk', v: B.rampart, cap: 10 }] },
  recast: { cost: { gemShard: 12 }, fx: [{ t: 'add', s: 'haste', v: 15 }] },
  pulse: { cost: { ember: 12 }, fx: [{ t: 'on', ev: 'kill', cd: 2.5, act: { do: 'cdr', sec: .4 } }] },
  gather: { cost: { leaf: 8, sand: 6 }, fx: [{ t: 'add', s: 'magnet', v: 1.5 }] },
};

export const SKILLS = {
  shock: { cost: { leaf: 10, sand: 10 }, fx: [{ t: 'on', ev: 'tick', every: 1.6, act: { do: 'nova', pow: B.shock, r: 2.6 } }] },
  trail: { cost: { sand: 15 }, fx: [{ t: 'on', ev: 'move', every: 3, act: { do: 'nova', pow: 60, r: 1.8 } }] },
  chainBolt: { cost: { gemShard: 18, prism: 1 }, fx: [{ t: 'on', ev: 'hit', cd: .8, act: { do: 'chain', n: 3, pow: 50, at: 'target' } }] },   // 連鎖雷：当てた 敵から 枝分かれ
  emberAura: { cost: { ember: 15, sand: 10 }, fx: [{ t: 'on', ev: 'tick', every: 4, act: { do: 'burn', r: 3, sec: 3 } }] },   // 炎の 輪：4秒ごとに まわりを 燃やす
  kindle: { cost: { ember: 14, wood: 8 }, fx: [{ t: 'on', ev: 'hit', need: 'brn', cd: .5, act: { do: 'nova', pow: 60, r: 1.6, at: 'target' } }] },   // 火種：燃えて いる 敵に 当てると はじける
  frostBreath: { cost: { frost: 20 }, fx: [{ t: 'on', ev: 'tick', every: 4, act: { do: 'freeze', r: 3, sec: 1.5 } }] },
  miasma: { cost: { leaf: 20 }, fx: [{ t: 'on', ev: 'tick', every: 3, act: { do: 'poison', r: 3, sec: 4 } }] },
  shell: { cost: { frost: 15, sand: 10 }, fx: [{ t: 'on', ev: 'tick', every: 4, act: { do: 'barrier', of: 'atk', pow: B.shell } }] },
  counter: { cost: { sand: 20 }, fx: [{ t: 'on', ev: 'hurt', cd: .5, act: { do: 'nova', of: 'def', pow: 200, r: 2.5 } }] },
  mend: { cost: { leaf: 15 }, fx: [{ t: 'on', ev: 'tick', every: 4, act: { do: 'heal', of: 'hp', pow: B.mend } }] },
  callPen: { cost: { leaf: 15, sand: 15 }, fx: [{ t: 'add', s: 'summon', v: 2 }, { t: 'on', ev: 'tick', every: 2.5, act: { do: 'summon', sec: 14 } }] },
  lastStand: { cost: { frost: 12, leaf: 8 }, fx: [{ t: 'on', ev: 'lowhp', every: 1, act: { do: 'heal', of: 'hp', pow: 4 } }] },
  // 指南書 41 の 代表（武器に しばらない・共通の きっかけで）
  echoHit: { cost: { sand: 12 }, fx: [{ t: 'on', ev: 'hit', cd: .35, perAtk: 1, act: { do: 'nova', of: 'amt', pow: 40, r: 1.4, at: 'target', max: 4 } }] },   // S01 反響撃（直接 当てたら その 敵の まわりに 小さな 衝撃）
  frostMark: { cost: { frost: 12 }, fx: [{ t: 'on', ev: 'hit', p: .25, cd: .3, act: { do: 'freeze', sec: 1, at: 'target' } }] },                // S05 氷結の印
  autoWall: { cost: { sand: 10, frost: 10 }, fx: [{ t: 'on', ev: 'hurt', cd: 2, act: { do: 'barrier', of: 'def', pow: 120 } }] },                 // S09 自動防壁（HP に ダメージ → バリア）
  healFlash: { cost: { leaf: 15 }, fx: [{ t: 'on', ev: 'heal', cd: 1, act: { do: 'nova', of: 'heal', pow: 80, r: 2.4 } }] },                    // S14 癒しの閃光（回復できたら 光で 攻撃）
  killShock: { cost: { ember: 15 }, fx: [{ t: 'on', ev: 'kill', cd: .3, gen: 2, act: { do: 'nova', pow: 80, r: 2, at: 'target' } }] },        // S20 撃破衝撃（世代 2 まで）
  killBreath: { cost: { wood: 15 }, fx: [{ t: 'on', ev: 'kill', cd: 1, act: { do: 'heal', of: 'heal', pow: 60 } }] },                           // S13 撃破の息吹
  sprite: { cost: { leaf: 12, sand: 8 }, fx: [{ t: 'add', s: 'summon', v: 1 }, { t: 'on', ev: 'hit', cd: 1.2, act: { do: 'summon', sec: 10 } }] },  // S25 小精霊召喚（直接 当てたら こぺん）
  // 指南書 41 の 自動スキル（12/16・いまの きっかけと 効果だけで）
  critWave: { cost: { sand: 14 }, fx: [{ t: 'on', ev: 'crit', cd: 1.2, act: { do: 'nova', pow: 90, r: 2.2, at: 'self' } }] },                    // 会心波（自分の まわり）
  iceBreak: { cost: { frost: 14 }, fx: [{ t: 'on', ev: 'hit', need: 'frz', cd: .5, act: { do: 'nova', pow: 80, r: 1.6, at: 'target' } }] },      // 氷砕き
  venomNeedle: { cost: { leaf: 14 }, fx: [{ t: 'on', ev: 'hit', cd: .8, act: { do: 'poison', sec: 3, at: 'target' } }] },                        // 毒針
  interceptWave: { cost: { sand: 12, frost: 8 }, fx: [{ t: 'on', ev: 'blocked', cd: 1.5, act: { do: 'wave', pow: 100 } }] },                     // 迎撃波（ガードかバリアで 受けたら）
  healWave: { cost: { leaf: 15 }, fx: [{ t: 'on', ev: 'tick', every: 2, act: { do: 'heal', of: 'heal', pow: B.wave } }] },                           // 癒やしの波（小さく こまめに）
  lifeStrike: { cost: { wood: 12 }, fx: [{ t: 'on', ev: 'hit', cd: B.strikeCd, act: { do: 'heal', of: 'heal', pow: B.strike } }] },                           // 命の一撃
  fleetWind: { cost: { leaf: 12, sand: 6 }, fx: [{ t: 'on', ev: 'hurt', cd: 15, act: { do: 'gale', sec: 1.5 } }] },                             // 逃げ足の風
  killSummon: { cost: { wood: 14, leaf: 8 }, fx: [{ t: 'add', s: 'summon', v: 1 }, { t: 'on', ev: 'kill', cd: 4, act: { do: 'summon', sec: 8 } }] },   // 撃破召喚
  huntBeat: { cost: { ember: 12, gemShard: 6 }, fx: [{ t: 'on', ev: 'kill', cd: 2, act: { do: 'cdr', sec: .5 } }] },                              // 狩りの鼓動
  lifeFlame: { cost: { ember: 12, spiritLeaf: 1 }, fx: [{ t: 'on', ev: 'hpCross', cd: 20, act: { do: 'heal', of: 'hp', pow: 20 } }] },          // 生命のともし火
  // 指南書 41 の のこり（12/16）：S08 S15 S17 S18 S19 S21 S22 S23 S27 S28 S29 S30
  venomBurst: { cost: { leaf: 16, wood: 8 }, fx: [{ t: 'on', ev: 'kill', need: 'psn', cd: .2, gen: 2, act: { do: 'boom', pow: 50, r: 2, sec: 3, at: 'target' } }] },        // 毒の連爆（世代 2 まで）
  spillGuard: { cost: { leaf: 12, frost: 8 }, fx: [{ t: 'on', ev: 'overheal', cd: 1, act: { do: 'barrier', of: 'amt', pow: 60 } }] },                                    // 溢れる守り
  windStep: { cost: { leaf: 14 }, fx: [{ t: 'on', ev: 'move', every: 6, act: { do: 'tempo', sec: 2.5, v: 20 } }] },                                                    // 疾風の歩み
  steadfast: { cost: { sand: 16 }, fx: [{ t: 'on', ev: 'hit', need: 'still', cd: 2.5, act: { do: 'barrier', of: 'atk', pow: B.steadfast } }] },                                 // 不動の構え
  aimMark: { cost: { gemShard: 12, sand: 8 }, fx: [{ t: 'add', s: 'focus', v: 18 }] },                                                                                 // 狙いの印
  twinShot: { cost: { sand: 14, leaf: 8 }, fx: [{ t: 'on', ev: 'hit', cd: .9, perAtk: 1, act: { do: 'shot', pow: B.twinShot, at: 'target' } }] },                              // 双影の弾（どの 武器でも 弾が 出る）
  streamShot: { cost: { sand: 16 }, fx: [{ t: 'on', ev: 'tick', every: 2.2, act: { do: 'shot', pow: B.stream, pierce: 3, range: 10, at: 'self' } }] },                       // 貫流弾（向いた 方へ つらぬく 弾）
  wallBreak: { cost: { frost: 14, sand: 8 }, fx: [{ t: 'on', ev: 'barrierBreak', cd: 1.5, act: { do: 'nova', pow: 220, r: 2.8 } }, { t: 'on', ev: 'blocked', cd: 1.5, act: { do: 'nova', of: 'bar', pow: 40, r: 2.8, at: 'self' } }] },                                  // 破壁の衝撃
  guardSprite: { cost: { wood: 14, frost: 8 }, fx: [{ t: 'add', s: 'summon', v: 1 }, { t: 'on', ev: 'hurt', cd: 8, act: { do: 'summon', sec: 10 } }, { t: 'on', ev: 'hurt', cd: 8, act: { do: 'barrier', of: 'hp', pow: 8 } }] },   // 守護精霊
  spiritBreath: { cost: { wood: 12, leaf: 8 }, fx: [{ t: 'on', ev: 'tick', every: 3, need: 'sum', act: { do: 'heal', of: 'heal', pow: 70 } }] },                       // 精霊の息吹（召喚獣が いる あいだ）
  spiritEcho: { cost: { wood: 14, gemShard: 6 }, fx: [{ t: 'on', ev: 'sumHit', cd: 1, act: { do: 'nova', pow: 45, r: 1.5, at: 'target' } }] },                        // 精霊の共鳴
  elemEcho: { cost: { gemShard: 14 }, fx: [{ t: 'on', ev: 'status', cd: .8, act: { do: 'nova', pow: 50, r: 1.6, at: 'target' } }] },                                   // 属性の残響
};

// 必殺技：cd 待ちの 秒（強い 技ほど 長い）。キャラを タップで act
export const SPECIALS = {
  blast: { cost: null, cd: 24, act: { do: 'nova', pow: 600, r: 5, big: 1 } },
  heal: { cost: { leaf: 15 }, cd: 20, act: { do: 'heal', of: 'hp', pow: 45 } },
  barrier: { cost: { frost: 15 }, cd: 22, act: { do: 'barrier', of: 'hp', pow: 60, push: 1 } },
  gale: { cost: { sand: 15 }, cd: 14, act: { do: 'gale', sec: 3 } },
  vortex: { cost: { sand: 20, amber: 1 }, cd: 26, act: { do: 'pull', r: 7, pow: 320 } },
  // 指南書 41 の 必殺技から（12/16）。上位互換に しない：広さ・1体への 重さ・回数・守り・なかまで 分ける
  quake: { cost: { sand: 24, ember: 6 }, cd: 20, act: { do: 'nova', pow: 380, r: 6.5, big: 1, look: 'quake' } },          // U01 大地の衝撃：大爆発より 広く 弱く・早く もどる
  thunderCall: { cost: { gemShard: 22, prism: 1 }, cd: 22, act: { do: 'chain', n: 14, pow: 420, r: 6, fall: .04, big: 1 } },   // 雷雲招来：ねらった 敵から 14体へ
  counterEcho: { cost: { sand: 22, amber: 1 }, cd: 24, act: { do: 'guard', n: 4, pow: 180, sec: 10, bar: 20 } },   // 反撃の響き：受けたら 反撃（4回）
  starBless: { cost: { starShard: 2, gemShard: 14 }, cd: 30, act: { do: 'bless', sec: 8 } },   // 星の加護：自動スキルの 待ちが 半分
  guardianSpirit: { cost: { spiritLeaf: 2, wood: 20 }, cd: 30, act: { do: 'guardian', sec: 16 } },   // 守護の大精霊
  inferno: { cost: { ember: 24, magma: 1 }, cd: 22, act: { do: 'blaze', pow: 200, r: 5.5, sec: 5 } },   // 業火：まわりを 焼きはらう
  silverBreath: { cost: { frost: 24, core: 1 }, cd: 24, act: { do: 'frost', pow: 160, r: 5.5, sec: 3 } },                  // U03 白銀の息吹：まわりを こおらせる
  starfall: { cost: { gemShard: 18, starShard: 1 }, cd: 22, act: { do: 'strike', n: 8, pow: 300, r: 9 } },                // U04 の 形：近い 8体へ 1発ずつ
  bloom: { cost: { wood: 20, spiritLeaf: 1 }, cd: 22, act: { do: 'boom', pow: 220, r: 5, sec: 6 } },                     // U05 毒花開花
  march: { cost: { wood: 16, leaf: 16 }, cd: 28, act: { do: 'march', sec: 14, min: 3 } },                                         // U11 精霊大行進：召喚数 いっぱいまで
  lance: { cost: { sand: 20, gemShard: 8 }, cd: 16, act: { do: 'smite', pow: 1500, r: 9 } },                             // U14 一点突破：ねらった 1体へ
  torrent: { cost: { ember: 18, sand: 12 }, cd: 22, act: { do: 'multi', n: 3, gap: .28, pow: 230, r: 3.4 } },             // U15 無彩の奔流：衝撃波を 3回
  aurora: { cost: { spiritLeaf: 1, frost: 16 }, cd: 26, act: { do: 'aurora', pow: 25, bar: 35 } },                        // U16 極光の調べ：回復と バリア
};

export const CUSTOM_IDS = Object.keys(CUSTOMS), SKILL_IDS = Object.keys(SKILLS), SPECIAL_IDS = Object.keys(SPECIALS);
