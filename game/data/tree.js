import { BALANCE as B } from './tune.js';
// 共通の スキルツリー（武器と 関係なし・固定の 職なし）。5本の 道を 下から 上へ。下の 点を 取ると 上が 取れる
// pt：いる ポイント（なければ 1）。名前と 説明は 効果から 自動で（data/words.js の 道の 名前だけ）
// 振り直しは いつでも 無料
export const TREE = [
  { id: 'atk', nodes: [
    { id: 'a1', fx: [{ t: 'add', s: 'atk', v: 3 }] },
    { id: 'a2', fx: [{ t: 'add', s: 'crit', v: 5 }] },
    { id: 'a3', fx: [{ t: 'add', s: 'critDmg', v: 30 }] },
    { id: 'a4', pt: 2, fx: [{ t: 'mul', s: 'atk', v: 20 }] },
  ] },
  { id: 'def', nodes: [
    { id: 'd1', fx: [{ t: 'add', s: 'hp', v: 25 }] },
    { id: 'd2', fx: [{ t: 'add', s: 'def', v: 8 }] },
    { id: 'd3', fx: [{ t: 'add', s: 'guard', v: 8 }] },
    { id: 'd4', pt: 2, fx: [{ t: 'conv', from: 'def', to: 'atk', v: 8, cap: 8 }] },
  ] },
  { id: 'heal', nodes: [
    { id: 'h1', fx: [{ t: 'add', s: 'heal', v: 6 }] },
    { id: 'h2', fx: [{ t: 'add', s: 'leech', v: 2 }] },
    { id: 'h3', fx: [{ t: 'add', s: 'barrier', v: 25 }] },
    { id: 'h4', pt: 2, fx: [{ t: 'on', ev: 'overheal', cd: B.excessCd, act: { do: 'barrier', of: 'amt', pow: B.h4 } }] },
  ] },
  { id: 'spd', nodes: [
    { id: 's1', fx: [{ t: 'add', s: 'mspd', v: 8 }] },
    { id: 's2', fx: [{ t: 'add', s: 'aspd', v: 10 }] },
    { id: 's3', fx: [{ t: 'add', s: 'magnet', v: 1 }] },
    { id: 's4', pt: 2, fx: [{ t: 'add', s: 'cdr', v: 15 }] },
  ] },
  { id: 'odd', nodes: [
    { id: 'o1', fx: [{ t: 'add', s: 'dur', v: 20 }] },
    { id: 'o2', fx: [{ t: 'add', s: 'area', v: 15 }] },
    { id: 'o3', fx: [{ t: 'add', s: 'summon', v: 1 }] },
    { id: 'o4', pt: 2, fx: [{ t: 'add', s: 'pierce', v: 1 }, { t: 'add', s: 'split', v: 1 }] },
  ] },
];
export const NODES = {};
for (const p of TREE) p.nodes.forEach((n, i) => { NODES[n.id] = Object.assign(n, { path: p.id, i, pt: n.pt || 1 }); });
