// ことばの 表（日本語）。あとで 言語ごとの ファイルを 足せる形（コードに 字を 直書きしない）
// 効果の 説明は game/describe.js が この 表から 組み立てる
export const WORDS = {
  stat: {
    hp: '最大HP', atk: '攻撃力', def: '防御力', heal: '回復力', aspd: '攻撃速度', mspd: '移動速度', crit: 'クリティカル率', critDmg: 'クリティカル威力',
    area: '攻撃範囲', pierce: '貫通数', split: '弾の分裂数', cdr: '必殺技の待ち短縮', barrier: 'バリア強化', dur: '効果時間', magnet: '素材回収範囲',
    summon: '召喚数', sumPow: '召喚獣の強さ', guard: 'ガード', leech: 'HP吸収', dmgNone: '無属性ダメージ', dmgIce: '氷ダメージ', dmgPoison: '毒ダメージ',
  },
  elem: { none: '無属性', ice: '氷', poison: '毒' },
  kind: { sword: '剣', greatsword: '大剣', staff: '杖', bow: '弓', shield: '盾' },
  slot: { weapon: '武器', armor: '防具', acc: '装飾品', custom: 'カスタム', skill: '自動スキル', special: '必殺技' },
  name: {
    ironSword: '鉄の剣', amberBlade: 'こはくの大剣', oakStaff: '樫の杖', shortBow: '木の弓', roundShield: '鉄の盾',
    cloth: '布の服', ironMail: '鉄のよろい', mageRobe: '星の衣', furCoat: '毛皮のコート',
    luckyCharm: '会心のお守り', featherPin: '羽のピン', heartLocket: 'ハートのロケット', bellCharm: '呼び鈴', frostRing: '霜の指輪', venomFang: '毒の牙',
    sharp: '研ぎすまし', quick: '早業', keen: '急所ねらい', heavy: '重い一撃', plain: '無の刃', echo: '会心のこだま', wide: 'ひろがり', swift: '身軽',
    wall: '鉄壁', bulwark: '守りを攻めに', arcane: '攻めをバリアに', overflow: 'あふれる守り', backlash: '割れたら反撃', smite: '癒やしの牙',
    lifebond: '命のきずな', pack: '群れの呼び声', partner: 'ひとりの相棒', chill: '凍えの急所', frostEdge: '凍てつく刃', plague: '毒の連鎖',
    pierce: 'つらぬき', split: 'わかれ弾', leech: '吸いとり', focus: '集中', linger: '長もち',
    shock: '衝撃波', trail: '足あとの衝撃', frostBreath: '氷の息', miasma: '毒の霧', shell: '魔法の殻', counter: 'しっぺ返し', mend: '癒やしの光',
    callPen: 'こぺん呼び', lastStand: 'ふんばり',
    blast: '大爆発', heal: 'ヒール', barrier: 'バリア', gale: '疾風', vortex: '吸引',
    summonPen: 'こぺん', wave: '斬撃', poisonDot: '毒',
  },
  path: { atk: '攻め', def: '守り', heal: '回復', spd: '速さ', odd: 'ふしぎ' },
  node: { h4: 'あふれる守り', d4: '守りを攻めに' },   // ツリーの 点で 長い 物だけ 短い 名前（取ると 全文が 出る）
  // 効果の 説明
  ev: {
    hit: '当てたとき', kill: 'たおしたとき', hurt: 'ダメージを受けたとき', tick: '{n}秒ごと', move: '{n}マス歩くごと', status: '状態異常にしたとき',
    lowhp: 'HPが3割より少ないあいだ {n}秒ごと', attack: '{n}回攻撃するごと', heal: '回復したとき', overheal: '回復があふれたとき', barrierBreak: 'バリアが割れたとき',
  },
  need: { crit: 'クリティカルで', frz: 'こおった敵を', psn: '毒の敵を' },
  of: { atk: '攻撃力', def: '防御力', hp: '最大HP', heal: '回復力', amt: 'その量' },
  act: {
    nova: '{at}まわりに衝撃波（{of}の{pow}%・半径{r}）', freeze: '{at}{sec}秒こおらせる', poison: '{at}毒（{sec}秒）', heal: 'HPを回復（{of}の{pow}%）',
    barrier: 'バリア（{of}の{pow}%）', boom: '爆発して毒をまく（攻撃力の{pow}%・半径{r}）', summon: 'こぺんを1体よぶ（{sec}秒・召喚数まで）',
    wave: '前へ斬撃を飛ばす（攻撃力の{pow}%・つらぬく）', gale: '{sec}秒 風になって速く走り、通った所に衝撃', pull: '半径{r}の敵を吸いよせて爆発（攻撃力の{pow}%）',
    cdr: '必殺技の待ち −{sec}秒',
  },
  atTarget: 'その敵の', atTargetO: 'その敵を', atArea: 'まわり{r}マスの敵を', atSelf: '',
  chance: '{p}%で', cd: '{cd}秒に1回まで',
  add: '{s} {sign}{v}', mul: '{s} {sign}{v}%', conv: '{from}の{v}%を{to}にたす', vs: 'こおった敵へ {s} +{v}', elemFx: 'ふつうの攻撃が{e}になる',
  flag: { solo: '召喚は1体だけ・へった数ぶん強く（1体ごとに +70%）' },
  // 拠点
  body: { kuro: 'くろ', kon: 'こん', ao: 'あお', midori: 'みどり', cha: 'ちゃ', hai: 'はい', murasaki: 'むらさき', pink: 'ピンク' },   // 体の 色
  ui: {
    settings: '設定', bodyColor: 'からだの 色',
    gear: '装備', tree: 'ツリー', go: '出撃', detail: 'くわしく', close: 'とじる', empty: 'なし', unlock: '解放', equip: 'つける', remove: 'はずす',
    move: 'ここにうつす', using: 'つけている', usedAt: '{w}にはめている', need: 'いる素材', notEnough: '素材がたりない', points: 'のこり {n} 点', reset: '振り直し',
    take: '取得', drop: 'はずす', locked: '下の点を取ると取れる', solo: 'ソロで出撃', pair: 'ペアは通信のあとで', last: '前回の成績',
    cdSec: '待ち {n}秒', back: '拠点へ', again: 'もう一度出撃', mats: '素材', noMats: 'まだ素材がないよ。出撃して集めよう',
    rk: { dmg: 'ダメージ', kills: 'たおした', healed: '回復', barrier: 'バリア', fires: '発動', capped: '連鎖の上限で止めた' },
    pt: '{n}点', base: 'もと', now: 'いま', wpn: '{kind}・1秒に{rate}回・攻撃力の{mult}%', reach: '・とどく{r}マス', range: '・弾{r}マス', pierceW: '・つらぬく{n}',
    hole: '穴', free: 'あき', elemRow: '攻撃の属性', stats: 'ステータス', special: '特別な数', exp: 'たおした数 {n}', home: '拠点へ帰る（確かめ用）',
    lastNone: 'まだ出撃していないよ', treeT: 'スキルツリー', change: '変更', custom: 'カスタム', skills: 'スキル', status: 'ステータス', back: 'もどる', go2: '出撃', pts: '残りポイント', taken: '取得ずみ', step: '{p}の道・{n}段め', roll: 'ロール {n}', kills: 'たおした {n}', got: '素材 {n}',
  },
};
export const nameOf = id => WORDS.name[id] || id;
export const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : '');
