// マスターデータの 点検（指南書 39・42）：参照切れ・名前と アイコンの ぬけ・負の 重み・解放できない 物・試しの ビルドの まちがい・知らない きっかけ
// 使い方：node tools/check.mjs（ぜんぶ よければ「点検 OK」・だめなら 1行ずつ 出して 終わりの コード 1）
import { DIMS } from '../game/data/dims.js';
import { SPECIAL_MATS } from '../game/data/dims.js';
import { FOES } from '../game/data/foes.js';
import { GEAR } from '../game/data/gear.js';
import '../game/data/crown.js';   // 界主の装備も名前・素材・効果まで照合
import { CUSTOMS, SKILLS, SPECIALS } from '../game/data/kit.js';
import { BOSSES, RESO, BOSS_MATS, BOSS_IDS } from '../game/data/bosses.js';
import { BUILDS } from '../game/data/builds.js';
import { WEAPONS } from '../game/data/weapons.js';
import { WORDS } from '../game/data/words.js';
import { ICON_OF } from '../game/data/iconmodels.js';
import { NODES } from '../game/data/tree.js';

const bad = [], ng = s => bad.push(s);
const EVS = ['tick', 'move', 'attack', 'lowhp', 'hpCross', 'hit', 'crit', 'sumHit', 'kill', 'hurt', 'blocked', 'status', 'heal', 'overheal', 'barrierBreak', 'ultimate'];
const ACTS = ['nova', 'freeze', 'poison', 'heal', 'barrier', 'boom', 'summon', 'wave', 'gale', 'pull', 'cdr', 'frost', 'strike', 'smite', 'multi', 'march', 'aurora', 'burn', 'blaze', 'chain', 'guard', 'bless', 'guardian', 'shot', 'tempo'];
// 手に はいる 素材（世界の ふつう／めずらしい・ボスと 中ボス・星のかけら）
const mats = new Set([...Object.values(DIMS).flatMap(D => [D.drop.id, D.rare.id]), ...Object.keys(BOSS_MATS), ...Object.keys(SPECIAL_MATS)]);
for (const m of mats) { if (!WORDS.name[m]) ng(`素材 ${m}：名前が ない`); if (!ICON_OF[m]) ng(`素材 ${m}：アイコンが ない`); if (!WORDS.from[m]) ng(`素材 ${m}：入手先が ない`); }
// 世界
for (const [k, D] of Object.entries(DIMS)) {
  if (!D.name) ng(`世界 ${k}：名前が ない`);
  for (const [f, w] of Object.entries(D.mix || {})) { if (!FOES[f]) ng(`世界 ${k}：敵 ${f} が ない`); if (!(w > 0)) ng(`世界 ${k}：敵 ${f} の 重みが 0 以下`); }
  if (!D.peace && !Object.keys(D.mix || {}).length) ng(`世界 ${k}：敵が わかない（peace でもない）`);
}
// ボス・共鳴
for (const id of BOSS_IDS) { const B = BOSSES[id]; if (!FOES[id] || !FOES[id].boss) ng(`ボス ${id}：敵の 形が ない`); if (!DIMS[B.dim]) ng(`ボス ${id}：世界 ${B.dim} が ない`); if (!BOSS_MATS[B.mat]) ng(`ボス ${id}：素材 ${B.mat} が ない`); }
for (const [d, Q] of Object.entries(RESO)) { if (!DIMS[d]) ng(`共鳴 ${d}：世界が ない`); if (!FOES[Q.foe]) ng(`共鳴 ${d}：敵 ${Q.foe} が ない`); if (!BOSS_MATS[Q.mat]) ng(`共鳴 ${d}：素材 ${Q.mat} が ない`); }
// 解放できる 物（名前・アイコン・素材・効果）
const fxCheck = (id, list) => { for (const fx of list || []) {
  if (fx.t === 'on') { if (!EVS.includes(fx.ev)) ng(`${id}：知らない きっかけ ${fx.ev}`); if (!ACTS.includes(fx.act.do)) ng(`${id}：知らない 効果 ${fx.act.do}`); if (fx.p != null && !(fx.p > 0 && fx.p <= 1)) ng(`${id}：確率が 0〜1 でない`); if (fx.ev === 'kill' && !fx.cd) ng(`${id}：たおした きっかけに 内部CT が ない（連鎖の 止め）`); }
  if (fx.t === 'conv' && !(fx.cap > 0)) ng(`${id}：変換に 上限 cap が ない`);
} };
// id は 表を またいで 1つだけ（同じ id が あると、お店や 説明が べつの 表の 物を 見る）
{ const seen = {}; for (const [n, o] of [['装備', GEAR], ['カスタム', CUSTOMS], ['スキル', SKILLS], ['必殺技', SPECIALS]]) for (const id in o) { if (seen[id]) ng(`${id}：${seen[id]} と ${n} で 同じ id`); seen[id] = n; } }
const all = { ...GEAR, ...CUSTOMS, ...SKILLS, ...SPECIALS };
for (const [id, d] of Object.entries(all)) {
  if (!WORDS.name[id]) ng(`${id}：名前が ない`); if (!ICON_OF[id]) ng(`${id}：アイコンが ない`);
  for (const [m, n] of Object.entries(d.cost || {})) { if (!mats.has(m)) ng(`${id}：素材 ${m} が 手に はいらない`); if (!(n > 0)) ng(`${id}：素材の 数が 0 以下`); }
  fxCheck(id, d.fx); if (d.act && !ACTS.includes(d.act.do)) ng(`${id}：知らない 効果 ${d.act.do}`);
  if (d.slot === 'weapon' && !WEAPONS[d.kind]) ng(`${id}：武器の 種類 ${d.kind} が ない`);
}
for (const [id, n] of Object.entries(NODES)) fxCheck(id, n.fx);
// 試しの ビルド
for (const [b, B] of Object.entries(BUILDS)) {
  for (const id of [B.weapon, B.armor, ...B.acc, ...B.custom, ...B.skills, B.special].filter(Boolean)) if (!all[id]) ng(`ビルド ${b}：${id} が ない`);
  for (const n of B.tree) if (!NODES[n]) ng(`ビルド ${b}：ツリー ${n} が ない`);
  if (new Set(B.custom.filter(Boolean)).size !== B.custom.filter(Boolean).length) ng(`ビルド ${b}：同じ カスタムが 2つ`);
}
// 敵の 形
for (const [k, d] of Object.entries(FOES)) { if (!d.model || !d.model.length) ng(`敵 ${k}：形が ない`); if (!d.name) ng(`敵 ${k}：名前が ない`); if (d.atk && !(d.atk.wind > 0)) ng(`敵 ${k}：予備動作が 0`); }
if (bad.length) { console.log(bad.join('\n')); process.exit(1); } else console.log(`点検 OK（世界 ${Object.keys(DIMS).length}・敵 ${Object.keys(FOES).length}・解放できる 物 ${Object.keys(all).length}・素材 ${mats.size}）`);
