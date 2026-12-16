// セーブの 手当て（game/saveFix.js）の 点検：こわれた セーブ・いまは ない 物の id でも 開ける 形に なる／ふつうの セーブは 1文字も 変わらない
// 使い方：node tools/saveCheck.mjs   （セーブの 項目を ふやした・物の id を 消した／変えた ときに 回す）
import { fixSave } from '../game/saveFix.js';
import { BUILDS } from '../game/data/builds.js';
import { GEAR } from '../game/data/gear.js';
import { CUSTOMS, SKILLS, SPECIALS } from '../game/data/kit.js';
import { NODES } from '../game/data/tree.js';

const fresh = () => ({ v: 1, sp: 2, mats: {}, exp: 0, own: { ironSword: 1, cloth: 1, luckyCharm: 1, sharp: 1, quick: 1, shock: 1, blast: 1 }, gear: { weapon: 'ironSword', armor: 'cloth', acc: ['luckyCharm', null] }, custom: Array(8).fill(null), skills: ['shock', null, null], special: 'blast', tree: {}, last: null, body: 'kuro', opt: { snd: 1, orb: 1 } });
const bad = [];
const shape = (o, name) => {   // 開ける 形か
  const g = o.gear, ok = [
    GEAR[g.weapon]?.slot === 'weapon', GEAR[g.armor]?.slot === 'armor', Array.isArray(g.acc) && g.acc.length === 2 && g.acc.every(a => a === null || GEAR[a]?.slot === 'acc'),
    o.custom.length === 8 && o.custom.every(a => a === null || CUSTOMS[a]), o.skills.length === 3 && o.skills.every(a => a === null || SKILLS[a]), !!SPECIALS[o.special],
    Object.keys(o.tree).every(a => NODES[a]), Object.values(o.mats).every(n => Number.isFinite(n) && n >= 0), Number.isFinite(o.exp) && o.exp >= 0,
    o.own && typeof o.own === 'object' && !!o.own.ironSword, !o.pend || (Object.keys(o.pend.bag).length > 0 && o.pend.slots >= 1), o.last === null || (Array.isArray(o.last.dmg) && typeof o.last.bag === 'object'),
    typeof o.body === 'string' && typeof o.opt === 'object',
  ];
  ok.forEach((v, i) => { if (!v) bad.push(`${name}：形の ${i} 番が だめ`); });
};
// こわれた セーブ
const BROKEN = [{}, { gear: null }, { gear: { weapon: 'nope', armor: 'nope', acc: ['nope', 'nope'] } }, { gear: { weapon: 'cloth', armor: 'ironSword', acc: 'x' } }, { gear: { weapon: 'ironSword' } },
  { mats: null, own: null, custom: null, skills: null, tree: null, opt: null }, { custom: ['zzz'], skills: ['zzz', 'shock', 'shock', 'zzz'], special: 'zzz', tree: { zz: 1 } }, { mats: { leaf: 'abc', sand: -5, zzz: 3 }, exp: 'x' },
  { pend: {} }, { pend: { bag: null, slots: 2 } }, { pend: { bag: { leaf: 0 }, slots: 2 } }, { pend: { bag: { leaf: 3 }, slots: 0 } }, { last: {} }, { last: { dmg: null, bag: null } }, { body: 5, opt: { snd: 'x' } },
  { exp: 1e308, mats: { leaf: 1e308 } }, { presets: 'x' }, { presets: [null, { gear: null }, 7] }, { acc: 1, gear: { acc: ['luckyCharm', 'luckyCharm'] } }];
BROKEN.forEach((b, i) => { try { shape(fixSave(JSON.parse(JSON.stringify(Object.assign({ v: 1 }, b))), fresh()), `こわれた ${i}`); } catch (e) { bad.push(`こわれた ${i}：${e.message}`); } });
// ふつうの セーブは 変わらない（試しの ビルドを ぜんぶ）
const pad = (a, n) => a.concat(Array(n).fill(null)).slice(0, n);
for (const [k, b] of Object.entries(BUILDS)) {
  const set = { gear: { weapon: b.weapon, armor: b.armor, acc: pad(b.acc, 2) }, custom: pad(b.custom, 8), skills: pad(b.skills, 3), special: b.special, tree: Object.fromEntries((b.tree || []).map(i => [i, 1])) };
  const s = Object.assign(fresh(), set, { mats: { leaf: 12, sand: 0, amber: 3 }, exp: 1234.5, last: { roll: 7, kills: 2, got: 3, pts: 1, bag: { leaf: 3 }, lost: {}, dmg: [['ironSword', 5]], fires: [], healed: 0, ok: 1, slots: 0, went: 7 }, pend: null, opt: { snd: 0, orb: 1, se: .4, oa: .3, lite: 1 }, presets: [null, JSON.parse(JSON.stringify(set)), null] });
  s.own[b.weapon] = s.own[b.armor] = 1;
  const o = fixSave(JSON.parse(JSON.stringify(s)), fresh()); shape(o, `ふつう ${k}`);
  if (JSON.stringify(o) !== JSON.stringify(s)) bad.push(`ふつう ${k}：手当てで 中身が 変わった`);
}
console.log(bad.length ? bad.join('\n') : `セーブの 手当て OK（こわれた ${BROKEN.length}・ふつう ${Object.keys(BUILDS).length}）`); process.exit(bad.length ? 1 : 0);
