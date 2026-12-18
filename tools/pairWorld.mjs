// ペアの 便りの 詰め方（game/net/pack.js）：詰めて ほどいて 同じ・大きさの めやす・通し番号の 前後。node tools/pairWorld.mjs
import assert from 'node:assert/strict';
import { packFoes, unpackFoes, packHits, unpackHits, ahead, MODES, FLAG, SNAP, HITS } from '../game/net/pack.js';

const rnd = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; })();
// 敵の まとめ：60体
const list = Array.from({ length: 60 }, (_, i) => ({ id: i * 37 + 1, x: (rnd() - .5) * 32, z: (rnd() - .5) * 48, ry: (rnd() - .5) * 20, hp: i ? rnd() : 1e-7, mode: i % MODES.length, k: rnd(), flags: (i * 13) & 255 }));
const h = { gen: 3, run: 12, ev: 65535, ack: 40000, gauge: .731, count: 77 };
const buf = packFoes(h, list), u = unpackFoes(buf);
assert.equal(buf.byteLength, 12 + 60 * 12);                       // 1体 12バイト（60体で 732バイト・毎秒 10回で 約 7KB）
assert.equal(new Uint8Array(buf)[0], SNAP);
assert.deepEqual({ ...u.h, gauge: 0 }, { ...h, gauge: 0 }); assert.ok(Math.abs(u.h.gauge - h.gauge) < 1 / 255);
assert.equal(u.list.length, 60);
u.list.forEach((e, i) => {
  const o = list[i], turn = Math.PI * 2, d = Math.abs((((e.ry - o.ry) % turn) + turn * 1.5) % turn - turn / 2);
  assert.equal(e.id, o.id); assert.ok(Math.abs(e.x - o.x) < .002 && Math.abs(e.z - o.z) < .002);   // 場所は 1/400 マスまで
  assert.ok(d < turn / 256 + 1e-9, '向き'); assert.equal(e.mode, o.mode); assert.equal(e.flags, o.flags); assert.ok(Math.abs(e.k - o.k) < 1 / 255);
  assert.ok(e.hp > 0 && e.hp >= o.hp && e.hp - o.hp < 1 / 65535 + 1e-9, 'HP：生きて いる 敵は 0 に ならない・少なくは 見せない');
});
assert.equal(unpackFoes(packFoes(h, [{ id: 5, x: 0, z: 0, ry: 0, hp: 0, mode: 0, k: 0, flags: 0 }])).list[0].hp, 0);
assert.equal(unpackFoes(packFoes(h, [])).list.length, 0);
assert.equal(unpackFoes(new ArrayBuffer(4)), null); assert.equal(unpackFoes(packHits({ run: 1, seq: 1 }, [])), null);
assert.ok(Object.values(FLAG).reduce((a, b) => a + b, 0) === 255, 'しるしは 8つ（1バイト）');

// 当てた ダメージ：1通に 255体まで
const hits = Array.from({ length: 300 }, (_, i) => ({ id: i + 1, dmg: rnd() * 5000, kx: (rnd() - .5) * 12, kz: (rnd() - .5) * 60 }));
const hb = packHits({ run: 12, seq: 65535 }, hits), hu = unpackHits(hb);
assert.equal(new Uint8Array(hb)[0], HITS); assert.equal(hb.byteLength, 6 + 255 * 8); assert.deepEqual(hu.h, { run: 12, seq: 65535 }); assert.equal(hu.list.length, 255);
hu.list.forEach((e, i) => { const o = hits[i]; assert.equal(e.id, o.id); assert.ok(Math.abs(e.dmg - o.dmg) < o.dmg * 1e-6 + 1e-6); assert.ok(Math.abs(e.kx - o.kx) <= .0626); assert.ok(Math.abs(e.kz - Math.max(-15.875, Math.min(15.875, o.kz))) <= .0626); });
assert.equal(unpackHits(buf), null); assert.equal(unpackHits(new ArrayBuffer(2)), null);
assert.equal(unpackHits(hb.slice(0, 6 + 8 * 3 + 5)).list.length, 3);   // とちゅうで 切れた 便りは 読める 分だけ

// 通し番号（16ビットで 回る）
assert.ok(ahead(2, 1) && !ahead(1, 2) && !ahead(5, 5) && ahead(0, 65535) && !ahead(65535, 0) && ahead(100, 65000));
console.log('OK ペアの 便りの 詰め方（敵 60体 ' + buf.byteLength + 'B・ダメージ 255体 ' + hb.byteLength + 'B）');
