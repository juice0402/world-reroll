// ステータス（名前は data/words.js）。base：はじめの 値・u：見せ方（'' 数・'%' ％・'.' 小数1けた）
// 基本の 8つ（仕様書 5.4）。魔力は ない（魔法・物理・召喚は 攻撃力を 共通で 見る）
export const BASE8 = ['hp', 'atk', 'def', 'heal', 'aspd', 'mspd', 'crit', 'critDmg'];
export const STATS = {
  hp: { base: 120, u: '' },
  atk: { base: 10, u: '' },
  def: { base: 0, u: '' },
  heal: { base: 10, u: '' },      // 回復力（ふだんの 回復も これで 速くなる）
  aspd: { base: 100, u: '%' },    // 攻撃速度（100 で 武器の まま）
  mspd: { base: 100, u: '%' },    // 移動速度（100 で TUNE.speed）
  crit: { base: 5, u: '%', max: 100 },
  critDmg: { base: 150, u: '%' },
  // とくべつな 数（0 の ときは 拠点に 出さない）
  area: { base: 0, u: '%' },      // 攻撃範囲（剣の とどく・衝撃波の 半径）
  pierce: { base: 0, u: '' },     // 弾の 貫通数
  split: { base: 0, u: '' },      // 弾の 分裂数（ななめに ふえる）
  cdr: { base: 0, u: '%', max: 50 },   // 必殺技の 待ちを へらす
  barrier: { base: 0, u: '%' },   // バリア強化
  dur: { base: 0, u: '%' },       // 効果時間（こおり・毒・召喚・疾風）
  magnet: { base: 0, u: '.' },    // 素材回収範囲（マス）
  summon: { base: 0, u: '' },     // 召喚数（攻撃力には つながない）
  sumPow: { base: 0, u: '%' },    // 召喚獣の 強さ
  guard: { base: 0, u: '%', max: 60 },  // ガード（受ける ダメージを へらす）
  leech: { base: 0, u: '%', max: 20 },  // HP吸収（ふつうの 攻撃だけ）
  range: { base: 0, u: '%', max: 60 },  // 射程（弾・投げる 武器は その まま・近接は 半分だけ のびる）
  focus: { base: 0, u: '%' },     // 連続命中（同じ 敵に ふつうの 攻撃を 当てつづけると 1回ごとに 強く・5回ぶんまで）
  haste: { base: 0, u: '%', max: 40 },  // 自動スキルの 待ち短縮（必殺技の 待ちとは べつ）
  dmgNone: { base: 0, u: '%' },   // 無属性 ダメージ
  dmgIce: { base: 0, u: '%' },    // 氷 ダメージ
  dmgPoison: { base: 0, u: '%' }, // 毒 ダメージ
  dmgFire: { base: 0, u: '%' },   // 炎 ダメージ
  dmgBolt: { base: 0, u: '%' },   // 雷 ダメージ
};
export const STAT_IDS = Object.keys(STATS);
export const ELEMS = ['none', 'ice', 'poison', 'fire', 'bolt'];
