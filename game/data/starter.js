// 最初から持つ基本武器。並び順は初回の選択画面と共通。
export const STARTERS = [
  { id: 'ironSword', name: '剣', style: '扱いやすい斬撃' },
  { id: 'amberBlade', name: '大剣', style: '広くなぎ払う' },
  { id: 'shortBow', name: '弓', style: '遠くまで貫く' },
  { id: 'twinBlades', name: '双剣', style: '素早い連撃' },
  { id: 'oakStaff', name: '杖', style: '魔法弾を連射' },
  { id: 'ironHammer', name: 'ハンマー', style: '周囲を吹き飛ばす' },
];

// はじめに 1つ えらぶ スキル（12/18 しょーくん）。えらばなかった 物は スキル屋で 買う（値段は data/kit.js）。
export const STARTER_SKILLS = [
  { id: 'shock', style: '近くの敵をまとめて攻撃' },
  { id: 'trail', style: '歩くと足もとで衝撃' },
  { id: 'mend', style: '少しずつ体力を回復' },
  { id: 'shell', style: 'バリアで身を守る' },
];
