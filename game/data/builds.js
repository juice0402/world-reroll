// 試しの ビルド（調整パネルの ボタンで 一気に 組む・足りない 物は その場で 解放）
// custom：8つの 穴（武器 2・防具 2・装飾品 1つめ 2・装飾品 2つめ 2 の じゅん）
// 鉄の 剣（はじめ）と こはくの 大剣（めずらしい）で べつの ビルドが 立つかを 見る
export const BUILDS = {
  plain: {   // 無属性型：はやい 剣 × 無属性 × 会心 × 衝撃波
    weapon: 'ironSword', armor: 'cloth', acc: ['luckyCharm', 'featherPin'], special: 'blast',
    custom: ['plain', 'quick', 'keen', 'heavy', 'echo', 'sharp', 'wide', 'swift'], skills: ['shock', 'trail', 'mend'],
    tree: ['a1', 'a2', 'a3', 'a4', 's1', 's2', 's3', 's4'],
  },
  shield: {  // 盾アタッカー：防御を 攻撃に・受けたら しっぺ返し
    weapon: 'roundShield', armor: 'ironMail', acc: ['heartLocket', 'luckyCharm'], special: 'barrier',
    custom: ['wall', 'bulwark', 'sharp', 'quick', 'keen', 'heavy', 'leech', 'wide'], skills: ['counter', 'shock', 'mend'],
    tree: ['d1', 'd2', 'd3', 'd4', 'a1', 'a2', 'h1', 'h2'],
  },
  mage: {    // 魔法タンク：攻撃を バリアに・あふれた 回復も バリア・割れたら 反撃・こおらせる
    weapon: 'oakStaff', armor: 'mageRobe', acc: ['frostRing', 'heartLocket'], special: 'heal',
    custom: ['arcane', 'overflow', 'backlash', 'chill', 'frostEdge', 'pierce', 'focus', 'sharp'], skills: ['shell', 'frostBreath', 'mend'],
    tree: ['h1', 'h2', 'h3', 'h4', 'a1', 'd1', 'o1', 'o2'],
  },
  summon: {  // 召喚：HP を 召喚獣の 強さに・数で おす
    weapon: 'shortBow', armor: 'furCoat', acc: ['bellCharm', 'heartLocket'], special: 'vortex',
    custom: ['lifebond', 'pack', 'sharp', 'quick', 'pierce', 'focus', 'linger', 'leech'], skills: ['callPen', 'miasma', 'mend'],
    tree: ['o1', 'o2', 'o3', 'o4', 'd1', 'd2', 'h1', 'a1'],
  },
  amber: {   // めずらしい 大剣：おそい 一撃 × 氷 × 会心（鉄の 剣とは べつの 立ち方）
    weapon: 'amberBlade', armor: 'cloth', acc: ['frostRing', 'luckyCharm'], special: 'gale',
    custom: ['chill', 'frostEdge', 'heavy', 'keen', 'sharp', 'wide', 'swift', 'linger'], skills: ['frostBreath', 'shock', 'trail'],
    tree: ['a1', 'a2', 'a3', 'a4', 'o1', 'o2', 's1', 's2'],
  },
};
export const BUILD_IDS = Object.keys(BUILDS);
