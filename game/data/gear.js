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
    fx: [{ t: 'add', s: 'def', v: 10 }, { t: 'add', s: 'guard', v: 15 }, { t: 'on', ev: 'hurt', cd: .8, act: { do: 'nova', of: 'def', pow: 120, r: 2.2 } }],
  },
  // 防具
  cloth: { slot: 'armor', cost: null, fx: [{ t: 'add', s: 'hp', v: 20 }] },
  ironMail: { slot: 'armor', cost: { sand: 25 }, fx: [{ t: 'add', s: 'def', v: 18 }, { t: 'add', s: 'mspd', v: -8 }] },
  mageRobe: { slot: 'armor', cost: { leaf: 20, frost: 15 }, fx: [{ t: 'add', s: 'barrier', v: 30 }, { t: 'add', s: 'heal', v: 5 }] },
  furCoat: { slot: 'armor', cost: { frost: 25 }, fx: [{ t: 'add', s: 'hp', v: 60 }, { t: 'mul', s: 'hp', v: 10 }] },
  // 装飾品
  luckyCharm: { slot: 'acc', cost: null, fx: [{ t: 'add', s: 'crit', v: 6 }] },
  featherPin: { slot: 'acc', cost: { leaf: 15 }, fx: [{ t: 'add', s: 'aspd', v: 12 }] },
  heartLocket: { slot: 'acc', cost: { leaf: 10, frost: 10 }, fx: [{ t: 'add', s: 'hp', v: 40 }, { t: 'add', s: 'heal', v: 8 }] },
  bellCharm: { slot: 'acc', cost: { sand: 15, frost: 10 }, fx: [{ t: 'add', s: 'summon', v: 1 }, { t: 'add', s: 'sumPow', v: 15 }] },
  frostRing: { slot: 'acc', cost: { frost: 20, core: 1 }, fx: [{ t: 'elem', v: 'ice' }, { t: 'add', s: 'dmgIce', v: 15 }] },
  venomFang: { slot: 'acc', cost: { leaf: 20, gleaf: 1 }, fx: [{ t: 'on', ev: 'hit', p: .3, cd: .2, act: { do: 'poison', sec: 4 } }] },
};
export const GEAR_IDS = Object.keys(GEAR);
