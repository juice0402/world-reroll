import { NODES } from "./tree.js";
import { ROOK_KINDS,rookMap } from './rook.js';
// ことばの 表（日本語）。あとで 言語ごとの ファイルを 足せる形（コードに 字を 直書きしない）
// 効果の 説明は game/describe.js が この 表から 組み立てる
export const WORDS = {
  stat: {
    hp: '最大HP', atk: '攻撃力', def: '防御力', heal: '回復力', aspd: '攻撃速度', mspd: '移動速度', crit: 'クリティカル率', critDmg: 'クリティカル威力',
    area: '攻撃範囲', pierce: '貫通数', split: '弾の分裂数', cdr: '必殺技の待ち短縮', barrier: 'バリア強化', dur: '効果時間', magnet: '素材回収範囲',
    range: '射程', focus: '連続命中の強化', haste: 'スキルの待ち短縮',
    summon: '召喚数', sumPow: '召喚獣の強さ', guard: 'ガード', leech: 'HP吸収', dmgNone: '無属性ダメージ', dmgIce: '氷ダメージ', dmgFire: '炎ダメージ', dmgBolt: '雷ダメージ', dmgPoison: '毒ダメージ',
  },
  elem: { none: '無属性', ice: '氷', poison: '毒', fire: '炎', bolt: '雷' },
  kind: { ...ROOK_KINDS, sword: '剣', greatsword: '大剣', staff: '杖', bow: '弓', shield: '盾', flipper: 'フリッパー', sled: 'ソリ', twinblade: '双剣', relic: '聖具', spear: '槍', axe: '斧', hammer: 'ハンマー', crossbow: '石弓', ironball: '鉄球', net: '投網', snowcannon: '雪玉砲', boomerang: '魚型ブーメラン' },
  slot: { weapon: '武器', armor: '防具', acc: '装飾品', custom: 'カスタム', skill: '自動スキル', special: '必殺技' },
  name: {
    ...rookMap(d=>d.name),
    steelBall: '鋼の鉄球', blazeBall: '灼熱の鉄球', starChain: '星鎖鉄球', fisherNet: '漁師の投網', thornNet: '棘草の投網', crystalNet: '水晶の投網',
    snowCannon: '手作り雪玉砲', frostCannon: '氷結雪玉砲', coreCannon: '熔核玉砲', woodFish: '木魚ブーメラン', boltFish: '雷魚ブーメラン', starFish: '星魚ブーメラン',
    fireGuard: '火守りの鎧', dawnMail: '夜明けの軽鎧', spiritWeave: '精霊織の衣', gliderCoat: '滑り師の防寒衣', gatherApron: '採集家の前掛け', plainIron: '無彩の鉄衣', starVest: '星晶の守衣',
    farCrystal: '遠見の水晶', twinClasp: '双影の留め具', pierceShard: '穿つ晶片',
    vital: '生命', mender: '癒し', reach: '遠達', venomEdge: '毒', spiritUp: '精霊強化', rampart: '防壁', recast: '再動', pulse: '鼓動', gather: '回収',
    venomBurst: '毒の連爆', spillGuard: '溢れる守り', windStep: '疾風の歩み', steadfast: '不動の構え', aimMark: '狙いの印', twinShot: '双影の弾', streamShot: '貫流弾',
    wallBreak: '破壁の衝撃', guardSprite: '守護精霊', spiritBreath: '精霊の息吹', spiritEcho: '精霊の共鳴', elemEcho: '属性の残響',
    ironSword: '鉄の剣', amberBlade: 'こはくの大剣', oakStaff: '樫の杖', shortBow: '木の弓', roundShield: '鉄の盾', leatherFlipper: '革のフリッパー', woodSled: '木のソリ', twinBlades: '旅人の双刃', bellRelic: '旅人の聖鈴', ironSpear: '旅の鉄槍', woodAxe: '木こりの斧', ironHammer: '鉄のハンマー', woodCrossbow: '木の石弓',
    moltenSword: '熔火の剣', echoSword: '共鳴の晶剣', frostTwin: '霜花の双刃', shadeTwin: '森影の双刃', sandLongbow: '砂穿の長弓', crystalBow: '晶枝の弓', sandFort: '砂城の盾', moltenAegis: '巨神の熔盾', mistStaff: '冬霧の杖', prismStaff: 'プリズム杖',
    leafSeal: '若葉の聖印', starTome: '星守りの聖典', crimsonBlade: '朱熱の大剣', hornBlade: '巨角の大剣', scorpSpear: '砂蠍の槍', icicleSpear: '霜柱の槍', emberAxe: '炎樹の斧', elderAxe: '古樹の斧', quakeHammer: '震岩のハンマー', iceBreaker: '氷砕きの槌',
    sandCrossbow: '砂穿の石弓', eyeCrossbow: '晶眼石弓', frostClaw: '霜爪フリッパー', ironGauntlet: '鉄甲フリッパー', frostSled: '霜翼のソリ', moltenSled: '熔鉄のソリ',
    ironCrest: '鐵魂の紋章', wallPrism: '魔壁のプリズム', lifeChorus: '生命の群像', mendEdge: '癒命の刃飾り', ironSpring: '鉄泉のしずく',
    echoHit: '反響撃', frostMark: '氷結の印', autoWall: '自動防壁', healFlash: '癒しの閃光', sprite: '小精霊召喚', move: '体あたり',
    cloth: '布の服', ironMail: '鉄のよろい', mageRobe: '星の衣', furCoat: '毛皮のコート',
    luckyCharm: '会心のお守り', featherPin: '羽のピン', heartLocket: 'ハートのロケット', bellCharm: '呼び鈴', frostRing: '霜の指輪', venomFang: '毒の牙',
    sharp: '研ぎすまし', quick: '早業', keen: '急所ねらい', heavy: '重い一撃', plain: '無の刃', echo: '会心のこだま', wide: 'ひろがり', swift: '身軽',
    wall: '鉄壁', bulwark: '守りを攻めに', arcane: '攻めをバリアに', overflow: 'あふれる守り', backlash: '割れたら反撃', smite: '癒やしの牙',
    lifebond: '命のきずな', pack: '群れの呼び声', partner: 'ひとりの相棒', chill: '凍えの急所', boltEdge: '雷撃', flameEdge: '燃えたつ刃', wildfire: '燃えうつり', frostEdge: '凍てつく刃', plague: '毒の連鎖',
    pierce: 'つらぬき', split: 'わかれ弾', leech: '吸いとり', focus: '集中', linger: '長もち',
    shock: '衝撃波', trail: '足あとの衝撃', chainBolt: '連鎖雷', emberAura: '炎の輪', kindle: '火種', frostBreath: '氷の息', miasma: '毒の霧', shell: '魔法の殻', counter: 'しっぺ返し', mend: '癒やしの光',
    callPen: 'こぺん呼び', lastStand: 'ふんばり',
    blast: '大爆発', heal: 'ヒール', barrier: 'バリア', gale: '疾風', vortex: '吸引', inferno: '火焔の輪', thunderCall: '雷雲招来', counterEcho: '反撃の響き', starBless: '星の加護', guardianSpirit: '守護の大精霊', quake: '大地の衝撃', silverBreath: '白銀の息吹', starfall: '星降り', bloom: '毒花開花', march: '精霊大行進', lance: '一点突破', torrent: '無彩の奔流', aurora: '極光の調べ',
    summonPen: 'こぺん', wave: '斬撃', poisonDot: '毒', burnDot: '燃焼',
    leaf: '草のせんい', sand: '砂岩のかけら', frost: '氷のかけら', gleaf: 'こがねの葉', amber: '太陽のこはく', core: '雪結晶のしん',   // 素材
    ember: '熱鉱石', magma: '溶岩のしん', wood: '森の木材', spiritLeaf: '精霊の葉', gemShard: '結晶片', prism: '虹のプリズム', starShard: '星のかけら',
    lifeDrop: '生命の雫', crystalEye: '晶眼の耳飾り', amberFang: '琥珀の牙章', ripplePin: '波紋のブローチ', thankBell: '返礼の鈴', magnetStone: '拾い上げの磁石', starGuard: '星晶の守り',
    killShock: '撃破衝撃', killBreath: '撃破の息吹', chest: '宝箱',
    windCape: '風見のケープ', guardPlate: '衛士の甲冑', sproutCloak: '若葉の外套', crystalGarb: '晶術師の衣', thornShell: '棘殻の甲', galeGarb: '疾風の旅衣',   // 指南書 41（12/16）
    thunderRing: '雷鼓の環', venomRing: '毒沼の指輪', stormCharm: '雷雲の飾り', emberRing: '熾火の指輪', cinderCharm: '燃えさしの飾り', plainRing: '無彩の環', ironHeart: '鉄心の環', sproutBell: '若葉の鈴', compass: '歩みの羅針盤', frostBloom: '霜花の飾り', herbPin: '薬草毒のピン', packFlute: '群れ呼びの笛', spiritPact: '精霊の契り', filmNeck: '膜晶の首飾り', lifeRing: '吸命の小環', killClock: '撃破時計',
    critWave: '会心波', iceBreak: '氷砕き', venomNeedle: '毒針', interceptWave: '迎撃波', healWave: '癒やしの波', lifeStrike: '命の一撃', fleetWind: '逃げ足の風', killSummon: '撃破召喚', huntBeat: '狩りの鼓動', lifeFlame: '生命のともし火',
    horn: '大角のかけら', stormTail: '砂嵐の尾毛', giantCore: '巨人の氷核', royalJelly: '女王のみつ', scorpShell: '大蠍の甲殻', snowFur: '大うさぎの雪毛', magmaPlate: '大甲虫の溶岩殻', owlPlume: '大ふくろうの風切羽', prismClaw: '大がにの水晶爪', emberHeart: '大精霊の火種', elderSeed: '森の主の種', queenShard: '女王の結晶',   // ボスと 中ボスの 素材
    hornCrest: '大角の紋章', stormBand: '砂嵐の腕輪', giantHeart: '巨人の心臓石', queenNectar: '女王のしずく', shellGuard: '大蠍の盾章', snowCharm: '雪毛のお守り', magmaShell: '溶岩殻の胸当て', owlQuill: '風切羽の髪飾り', clawWard: '水晶爪の守り', emberCrown: '火種の冠', elderRing: '芽吹きの指輪', queenTiara: '女王のティアラ',   // 固有の 素材で 解放
  },
  // 素材の 入手先（お店で たりない 素材の 下に 出す・指南書 39）
  from: {
    leaf: '草原', gleaf: '草原（めずらしい）', sand: '砂漠', amber: '砂漠（めずらしい）', frost: '氷原', core: '氷原（めずらしい）',
    ember: '火山', magma: '火山（めずらしい）', wood: '森林', spiritLeaf: '森林（めずらしい）', gemShard: '結晶洞窟', prism: '結晶洞窟（めずらしい）', starShard: '星降る世界',
    horn: '10ロールごとのボス・大角イノシシ', stormTail: '10ロールごとのボス・砂嵐の大フェネック', giantCore: '10ロールごとのボス・雪山の巨人', emberHeart: '10ロールごとのボス・炎の大精霊', elderSeed: '10ロールごとのボス・森の主', queenShard: '10ロールごとのボス・水晶の女王',
    royalJelly: '草原×草原の共鳴', scorpShell: '砂漠×砂漠の共鳴', snowFur: '氷原×氷原の共鳴', magmaPlate: '火山×火山の共鳴', owlPlume: '森林×森林の共鳴', prismClaw: '結晶洞窟×結晶洞窟の共鳴',
  },
  fromT: '入手：{w}',
  // 武器の 遊び方の ひとこと（お店と くわしく）・3択の 札の ひとこと（特別な 世界と 帰還の地）
  wnote: { sword: '3回目は ぐるっと 大振り', greatsword: 'ためて なぎはらう・まとめて 当てるほど 強い', staff: '3発目は つらぬく 大きな 弾', bow: '止まって 撃つと 強い', shield: 'ガード直後は 強く押し返す', flipper: '近くで 連打・6発目で ふっとばす', sled: '走ると 体あたり・止まっても なぐる', twinblade: '左右に斬る・連続命中で加速', relic: '光の弾が 小さな敵を 軌道に寄せる', spear: '先の ほうで 当てると 強い', axe: '広く なぎはらう・弱った 敵に とどめ', hammer: '振りかぶって ドーン・ふっとばして ひるませる', crossbow: 'かまえて 重い 1発・列ごと つらぬく', ironball: 'ぶんぶん 回しつづける', net: '投げた 所の 敵を まとめて・足を おそく', snowcannon: '玉が 落ちた 所で はじける', boomerang: '帰りに加速・往復で 2回当たる' },
  hint: { slime: '敵が いっぱい', awaken: '攻撃と 速さ↑', sanctuary: 'この側で 回復', gold: '宝箱 6こ', gem: 'レア素材↑', star: '星が 降る', home: '全部 持ち帰り' },
  reso: '共鳴', resoBoss: '共鳴＋中ボス',
  // お店（店主の ひとことは あいさつ・解放した とき）
  shop: { smith: '鍛冶屋', scholar: 'スキル屋', jeweler: '宝石屋', master: '必殺技屋' },
  wait: { smith: ['仕上げの一打…', '鍛造中'], scholar: ['書き写しています…', '書写中'], jeweler: ['みがいています…', '研磨中'], master: ['気をこめています…', '伝授中'] },   // 46 の 画面で 解放を 待つ あいだ（説明の 行・ボタン）
  hello: {
    smith: ['いい素材があれば、なんでも打ってやるぞ！', 'まいど！ 大事に使えよ！'],
    scholar: ['ふむ…この本に、新しい技がのっているよ。', 'よし、書き写しておいたよ。'],
    jeweler: ['いらっしゃい！ きらきらの品がそろってるよ。', 'お目が高い！ よく似合うよ！'],
    master: ['わしの技、見ていくかの？', 'うむ。あとは実戦でみがくのじゃ。'],
  },
  tab: { weapon: '武器', armor: '防具', acc: '装飾品', custom: 'カスタム', skill: 'スキル', special: '必殺技' },
  path: { atk:'闘争', def:'守護', heal:'魔導', odd:'召喚', spd:'疾風', seek:'探求' },
  node: { h4: 'あふれる守り', d4: '守りを攻めに' },   // ツリーの 点で 長い 物だけ 短い 名前（取ると 全文が 出る）
  // 効果の 説明
  ev: {
    hit: '武器で当てたとき', kill: 'たおしたとき', hurt: 'HPにダメージを受けたとき', tick: '{n}秒ごと', move: '{n}マス歩くごと', status: '状態異常にしたとき',
    lowhp: 'HPが3割より少ないあいだ {n}秒ごと', attack: '{n}回攻撃するごと', heal: 'HPを回復できたとき', overheal: '回復があふれたとき', barrierBreak: 'バリアが割れたとき',
    crit: '武器でクリティカルのとき', sumHit: '召喚獣が当てたとき', blocked: 'ガードかバリアで受けたとき', hpCross: 'HPが3割を下まわったしゅんかん', ultimate: '必殺技を使ったとき',
  },
  need: { crit: 'クリティカルで', frz: 'こおった敵を', psn: '毒の敵を', brn: '燃えている敵を', sum: '召喚獣がいるとき ', still: '立ち止まって ' },
  of: { atk: '攻撃力', def: '防御力', hp: '最大HP', heal: '回復力', amt: 'その量' },
  act: {
    nova: '{at}まわりに衝撃波（{of}の{pow}%・半径{r}）', freeze: '{at}{sec}秒こおらせる', poison: '{at}毒（{sec}秒）', burn: '{at}燃やす（{sec}秒）', heal: 'HPを回復（{of}の{pow}%）',
    barrier: 'バリア（{of}の{pow}%）', boom: '爆発して毒をまく（攻撃力の{pow}%・半径{r}）', summon: 'こぺんを1体よぶ（{sec}秒・召喚数まで）',
    wave: '前へ斬撃を飛ばす（攻撃力の{pow}%・つらぬく）', gale: '{sec}秒 風になって速く走り、通った所に衝撃', pull: '半径{r}の敵を吸いよせて爆発（攻撃力の{pow}%）',
    cdr: '必殺技の待ち −{sec}秒', shot: '{at}追加の弾を撃つ（{of}の{pow}%・分裂と貫通がのる）', tempo: '{sec}秒 攻撃が速くなる（+{v}%）',
    chain: '{at}近くの敵へ雷がつながる（{n}体・攻撃力の{pow}%）', guard: '{sec}秒のあいだ、攻撃を受けるたびに反撃（{n}回・攻撃力の{pow}%）', bless: '{sec}秒のあいだ、自動スキルの待ちが半分になる', guardian: '強い守護精霊を1体呼ぶ（{sec}秒）',
    blaze: 'まわり{r}マスを焼きはらう（炎・攻撃力の{pow}%・{sec}秒燃える）', frost: 'まわり{r}マスの敵を{sec}秒こおらせる（氷・攻撃力の{pow}%）', strike: '近くの敵{n}体に星を落とす（1体に攻撃力の{pow}%）', smite: 'ねらった敵1体に強い一撃（攻撃力の{pow}%）',
    multi: '衝撃波を{n}回つづけて放つ（1回 攻撃力の{pow}%・半径{r}〜）', march: 'こぺんを召喚数いっぱいまでよぶ（少なくとも{n}体・{sec}秒）', aurora: 'HPを回復（最大HPの{pow}%）＋バリア（最大HPの{bar}%）',
  },
  atTarget: 'その敵の', atTargetO: 'その敵を', atArea: 'まわり{r}マスの敵を', atSelf: '',
  chance: '{p}%で', cd: '{cd}秒に1回まで', perAtk: '1回の攻撃で{n}回まで', gen: '{n}段めまで', maxT: '・{n}体まで', capT: '（{n}まで）',
  anyHit: '（効果の攻撃でも）', notNow: 'いまの装備では効かない：{w}', needShot: '弾を出す武器かスキルで効く', needSum: '召喚獣がいると効く',
  add: '{s} {sign}{v}', mul: '{s} {sign}{v}%', conv: '{from}の{v}%を{to}にたす', vs: 'こおった敵へ {s} +{v}', elemFx: 'ふつうの攻撃が{e}になる',
  flag: { solo: '召喚は1体だけ・へった数ぶん強く（1体ごとに +110%）' },
  // 拠点
  // 希少種：[名前, 図鑑の ひとこと]・札と 登場の 幕の 字（rareTag は 札・rareTitle は 幕。0 は 使わない・1 希少種／2 境界種／3 宵灯の庭）
  rare: {
    dawnBoar: ['朝露の金猪', '朝露を全部集めてから走る。一歩目で半分こぼす。'],
    duskFox: ['夕映えの砂狐', '夕焼けに紛れて昼寝をする。朝焼けでも、もう一度寝る。'],
    moonHare: ['月白うさぎ', '月まで跳べた夜も、足あとだけは雪の上に残った。'],
    sunShell: ['日輪甲虫', '背中に日が昇る。寝返りを打つと近所の朝がやり直しになる。'],
    mossOwl: ['苔むす賢者', '考え込んでいたら苔が生えた。何を考えていたかは、苔に聞いてほしい。'],
    roseCrab: ['薔薇水晶ガニ', '片方のハサミで花束を作り、もう片方で丁寧に切りそろえる。残るのは茎。'],
    groveWing: ['花冠のミツバチ', '草原で花粉を集め、森で花を届ける。送り主も受取人も本人。'],
    kilnFox: ['蜃気楼の双尾', '尾がふたつ見えるのは暑さのせい。数えてみたら本当にふたつあった。'],
    iceLuna: ['氷鏡の夜蝶', '羽の模様は夜空の地図。裏返すと帰り道になる。'],
    lantern: ['宵灯の女帝', '消灯の見回り中。最後の一灯を探して、朝まで自分の光を追っている。'],
  },
  rareTag: ['', '希少種', '境界種', '希少世界'], rareTitle: ['', '希 少 種', '境 界 種', '宵 灯 の 庭 ・ 主'], bossTitle: '界 主 降 臨', resoTitle: '共 鳴 ・ 中 ボ ス',
  body: { kuro: 'くろ', kon: 'こん', ao: 'あお', midori: 'みどり', cha: 'ちゃ', hai: 'はい', murasaki: 'むらさき', pink: 'ピンク' },   // 体の 色
  ui: {
    settings: '設定', bodyColor: 'からだの 色',
    gear: '装備', tree: 'ツリー', go: '出撃', detail: 'くわしく', close: 'とじる', empty: 'なし', unlock: '解放', equip: 'つける', remove: 'はずす',
    move: 'ここにうつす', using: 'つけている', usedAt: '{w}にはめている', need: 'いる素材', notEnough: '素材がたりない', points: 'のこり {n} 点', reset: '振り直し',
    take: '取得', drop: 'はずす', locked: '下の点を取ると取れる', solo: 'ソロで出撃', pair: 'ペアは通信のあとで', last: '前回の成績',
    pResume: 'ペアに戻る', pRoom: 'ペアの部屋', pTogether: 'ペア継続中', pAway: '相手は冒険中', pWaiting: '相手待ち', pAtRoom: '相手が待機中', pRetry: '再接続中',
    cdSec: '待ち {n}秒', back: '拠点へ', again: 'もう一度出撃', mats: '素材', noMats: 'まだ素材がないよ。出撃して集めよう',
    rk: { dmg: 'ダメージ', kills: 'たおした', healed: '回復', barrier: 'バリア', fires: '発動', capped: '連鎖の上限で止めた' },
    pt: '{n}点', base: 'もと', now: 'いま', wpn: '{kind}・1秒に{rate}回・攻撃力の{mult}%', reach: '・とどく{r}マス', range: '・弾{r}マス', pierceW: '・つらぬく{n}',
    hole: '穴', free: 'あき', elemRow: '攻撃の属性', stats: 'ステータス', special: '特別な数', exp: 'たおした数 {n}', home: '拠点へ帰る（確かめ用）',
    lastNone: 'まだ出撃していないよ', treeT: 'スキルツリー', change: '変更', custom: 'カスタム', skills: 'スキル', status: 'ステータス', back: 'もどる', go2: '出撃', pts: '残りポイント', taken: '取得ずみ', step: '{p}の道・{n}段め', roll: 'ロール {n}', kills: 'たおした {n}', got: '素材 {n}',
    // 12/15 UI の 作り込み
    chgT: '{s}変更', detT: '{s}詳細', cusT: 'カスタム', goT: '出撃', setT: '設定', equipped: '装備中', all: 'すべて', see: 'くわしく', doEquip: '装備する',
    cmp: '装備時の比較', same: 'かわらない', unset: '未設定', common: '共通カスタム', set: 'セット', done: '完了', fxT: '発動効果', whole: 'キャラクター全体に効く',
    toShop: '{s}へ', lockedAt: '{s}で解放', unlocked: '解放済み', needT: '必要素材', wear: 'つけにいく', short: '素材がたりない', gotIt: '{n} を解放！',
    saveNoPay: '保存できませんでした。素材はへっていません', saveRetry: '保存できませんでした。もう一度ためしてね', saveFull: '保存できませんでした。空き容量をたしかめてね',
    leftN: '{m}があと{n}個', usedN: '使用 {n}', haveN: '所持 {n} 個', spinHint: '左右に指をうごかすと回る',
    nextPt: 'つぎの1点まで あと {n}体', maxPt: 'ポイントは さいだい', playT: 'あそびかた', solo2: 'ソロ', pair2: 'ペア', pairSoon: '通信のあとで',
    startT: '開始', startRoll: 'ロール {n} から', bossLock: 'ボスをたおすと', lastT: '前回の成績', noLast: 'まだ出撃していないよ',
    sound: '音', on: 'ON', off: 'OFF', orb: 'スティックの玉', show: '見せる', hide: 'かくす', lang: '言語', langJa: '日本語',
    pause: '一時停止', resume: 'つづける', quit: '拠点にもどる', quitNote: '終えると、たおれたときと 同じく 救済枠の 素材だけ 持ちかえるよ',
    overT: 'たおれた…', overMsg: 'ロール {r} まで・素材 {n} こ', bag: '素材 {n}', rare: '{n} ×1 獲得', near: '近く', boss: 'ボス優先', tgtNear: 'ねらい：近くの敵', tgtBoss: 'ねらい：ボス優先',
    flee: '退避', tipStick: '下の 光を ドラッグして あるく', tipHold: '画面を 長おしで あるく', tipSp: 'ペンギンを タップで 必殺技', portalIn: '金の 輪に 入ると 素材を 全部 持ち帰り', portalGo: '帰還',
    matsT: '持っている素材', kind: '種類', rate: '攻撃の速さ', mult: '威力', reachT: 'とどく', rateV: '1秒に{n}回', multV: '攻撃力の{n}%', reachV: '{n}マス', pierceT: 'つらぬく',
    loading: 'よみこみ中…',
    highest: '最高ロール', starting: '開始', rollLock: 'ロール{n}のボスで解放', rollOpen: 'ロール{n}開始を解放！ 帰還も選べるよ',
    normalMat: '通常素材', foeLife: '敵HP', foePower: '敵攻撃', rareOdds: 'レア率', bossMat: '固有素材', skillExp: 'SP経験値',
    soloSub: '1人で冒険', pairSub: '2人で冒険', diffT: '開始難易度', fromStart: '最初から', rollEq: '{n}ロール相当', nextBoss: '次のボス：{n}ロール目', lockT: '未解放',
    pairT: 'ペアで出撃', pMake: '部屋を作る', pMakeSub: 'コードを相手に伝える', pJoin: 'コードで入る', pJoinSub: '相手のコードを入力', pCode: '部屋のコード', pAbc: 'コードは英数字だよ（キーボードを abc に）', pEnter: '入る', pWaitMate: '相手を待っています…', pWaitHost: 'ホストの出撃を待っています…', pYou: 'あなた', pMate: '相手', pHost: 'ホスト', pLeave: '部屋を出る', pLinking: 'つないでいます…', pRe: 'つなぎ直しています…', pTip: 'たおれても 相手が そばに 来ると 起きられるよ', downWait: '救助待ち', landing: '着地中', broken: '蘇生中断', bothDown: 'ふたりともダウン', seconds: '秒', reviving: '蘇生中', mateDown: 'たすけて！', giveUp: 'あきらめる', giveUp2: 'もう一度 押すと 冒険を 終える', pMatePick: '相手',
    pQr: 'カメラで 読むと この 部屋に 入れるよ', pErrNone: 'その部屋は見つからないよ', pErrFull: 'その部屋は満員だよ', pErrVer: '相手と版がちがうよ。ページを読みこみ直してね', pErrNet: 'いまは部屋につながらないよ。ソロなら遊べるよ', pErrMoved: 'べつの画面でこの部屋に入ったよ', pErrCode: 'コードは5文字だよ', pErrMany: '部屋を作りすぎたよ。少し待ってね', pPend: '先に、前の冒険の持ち帰りをえらんでね', pMateIn: '相手が入ったよ', pMateOut: '相手がはなれたよ', pMateBusy: '相手の準備を待っています…', pMateEnd: '相手が冒険を終えたよ',
    sndT: 'サウンド', se: '効果音', bgm: '曲（BGM）', ctrlT: '操作・表示', stickA: 'スティックの濃さ', lite: 'エフェクト軽減', num: 'ダメージ数字', numSub: '与えたダメージを数字で出す', liteSub: '画面のゆれ・空気のつぶを へらす\n地面を 少し あらく（次の 冒険から）', charT: 'キャラクター',
    resT: '冒険終了', reachR: '到達ロール', killsT: '撃破', ptsGot: '獲得ポイント', matsGot: '持ち帰った素材', noMatsGot: '今回は 素材なし', detailT: '戦闘詳細', backHome: '拠点へ戻る',
    resNote: 'いまの試作では、たおれても 素材は ぜんぶ 持ちかえるよ（帰還ポータルと 救済枠は このあと）',
    bossDown: 'ボスをたおした！ 次の3つに「帰還の地」があるよ', bossCome: '{n} があらわれた！', resoCome: '共鳴！ {n} があらわれた！', bossLock2: 'ボスをたおすと えらべるよ',
    presetT: 'プリセット', pName: 'プリセット {n}', pEmpty: 'まだ ないよ', pPts: 'ツリーの ポイントが たりないよ', pSave: '保存', pLoad: '呼び出す', pSaved: 'プリセット {n} に保存したよ', pLoaded: 'プリセット {n} を呼び出したよ', pLocked: 'まだ解放していない物があるよ',
    resOk: '帰還成功', resNoteOk: '帰還ポータルから もどったので、集めた素材は ぜんぶ 持ちかえり！',
    resNoteLost: '今回は {n}ロール すすんだので、救済枠の 素材だけ 持ちかえったよ', resNoteNone: '3ロールより前に おわったので、今回の素材は 持ちかえれなかったよ（拠点の素材は そのまま）',
    rescueT: '持ち帰る素材　{a} / {n}種類', rescueKeep: '持ち帰る', rescueAsk: 'この選択で確定', rFull: '最大{n}種類',
    resume2: '戦闘に戻る', quitT: '冒険を終了', quitAsk: 'もう一度 押すと 終了', quitWent: '今回は {n}ロール すすんだよ', quitNow0: 'いま 終えると 素材は 持ちかえれない', quitNow: 'いま 終えると {k}種類を ぜんぶ 持ちかえれる', quitNext: 'あと {m}ロールで {k}種類に', quitAll: '（帰還ポータルなら ぜんぶ）', moreT: '全文を 見る ›', quitNote2: '終了すると 救済枠の 素材だけ 持ちかえるよ（帰還ポータルなら ぜんぶ）', menuSet: '設定', nearT: '近くの敵',
  },
};
export const nameOf = id => WORDS.name[id] || NODES[id]?.name || id;
export const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : '');
