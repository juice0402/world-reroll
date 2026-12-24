// node tools/thriftCheck.mjs：拠点の 描く 回数（game/thrift.js の createBaseTurn）。止まって 見て いる 間は 毎秒 30回・さわった あとと 場面が 変わった あとは 毎こま
import assert from 'node:assert/strict';
let tap = null; globalThis.addEventListener = (name, f) => { if (name === 'pointerdown') tap = f; };
const { createBaseTurn } = await import('../game/thrift.js');
const { THRIFT } = await import('../game/data/tune.js');
const run = (turn, secs, hz, key = 'pen', full = false) => { let n = 0, sum = 0; for (let i = 0; i < secs * hz; i++) { const d = turn(1 / hz, key, full); if (d >= 0) { n++; sum += d; } } return [n, sum]; };

const t = createBaseTurn(false);
run(t, 3, 60);   // はじめの「変わった あと」を すごす
let [n, sum] = run(t, 2, 60);
assert.ok(n >= 58 && n <= 62, '止まって いる 間は 2秒で 約 60回（毎秒 30）：' + n);
assert.ok(Math.abs(sum - 2) < .05, 'とばした ぶんの 時間も 進む：' + sum);
tap(); [n] = run(t, 1, 60);
assert.ok(n === 60, 'さわった あとの 1秒は 毎こま：' + n);
run(t, 3, 60); [n] = run(t, 1, 60, 'shop:smith');
assert.ok(n === 60, '場面が 変わった あとの 1秒は 毎こま：' + n);
run(t, 3, 60, 'shop:smith'); [n] = run(t, 1, 60, 'shop:smith', true);
assert.ok(n === 60, '宝箱の 演出の 間は 毎こま：' + n);
run(t, 3, 30, 'x'); [n] = run(t, 2, 30, 'x');
assert.ok(n === 60, '毎秒 30こまの 端末では へらさない：' + n);
run(t, 3, 120, 'y'); [n] = run(t, 2, 120, 'y');
assert.ok(n >= 58 && n <= 62, '毎秒 120こまで 呼ばれても 約 30回：' + n);
[n] = run(createBaseTurn(true), 2, 60);
assert.ok(n === 120, '撮影の 場面（?scene=）は 毎こま：' + n);
const keep = THRIFT.baseFps; THRIFT.baseFps = 0; const u = createBaseTurn(false); run(u, 3, 60); [n] = run(u, 2, 60); THRIFT.baseFps = keep;
assert.ok(n === 120, 'baseFps 0 なら 前と 同じ（毎こま）：' + n);
console.log('拠点の 描く 回数 OK（止まって いる 間 毎秒 ' + THRIFT.baseFps + '回）');
