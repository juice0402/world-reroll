// ペアの 守り（#113）：便りを 大きさで 分ける chunks（game/net/ledger.js）。node tools/pairSolid.mjs
import assert from 'node:assert/strict';
import { chunks } from '../game/net/ledger.js';

const len = a => JSON.stringify(a).length;
assert.deepEqual(chunks([]), []);                                   // 空の かたまりは 作らない
assert.deepEqual(chunks([['q']]), [[['q']]]);
// 数の 上限：40こずつ・順番は そのまま
const small = Array.from({ length: 95 }, (_, i) => ['x', i]);
let c = chunks(small);
assert.deepEqual(c.map(p => p.length), [40, 40, 15]); assert.deepEqual(c.flat(), small);
// 大きさの 上限：生まれた 知らせ 120こ（色の 表つき＝1こ 400字ほど）でも 1通は 8000字まで
const rec = i => ['s', { i, k: 'owlMage', d: 'crystal', x: -9.55, z: -5.71, h: 143.4, m: 143.4, p: 1.02, l: 30, dr: .45, f: 'rush', pl: Object.fromEntries(Array.from({ length: 14 }, (_, j) => ['col' + j, 0xffffff - j * i])), b: { mat: 'crystal', n: 12, exp: 40, reso: 1 } }];
const big = Array.from({ length: 120 }, (_, i) => rec(i + 1));
c = chunks(big);
assert.deepEqual(c.flat(), big); assert.ok(c.length > 3);
for (const p of c) assert.ok(len(p) <= 8000 + 2 && p.length <= 40, '1通の 大きさ ' + len(p));
assert.ok(len(big.slice(0, 40)) > 12000, '分けなければ サーバーの 上限 12000字を こえる 例に なって いる');
// 1こで 上限を こえる 物も 落とさない（その 1こだけの 便りに する）
const huge = ['s', { pl: 'x'.repeat(9000) }];
c = chunks([['x', 1], huge, ['x', 2]]);
assert.deepEqual(c, [[['x', 1]], [huge], [['x', 2]]]);
// そろえ直しの 分け方（7000字・32こ）
c = chunks(big.map(o => [1, o[1]]), 7000, 32);
for (const p of c) assert.ok(len(p) <= 7000 + 2 && p.length <= 32);
assert.equal(c.flat().length, 120);
console.log('OK ペアの 守り：便りの 分け方（120こ → ' + chunks(big).length + '通）');
