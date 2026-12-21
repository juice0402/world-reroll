// 攻撃と敵の位置の通信量・番号・途中欠落。
import assert from 'node:assert/strict';
import { packHits, unpackHits, packFoes, unpackFoes } from '../game/net/pack.js';

const hit = { id: 1, dmg: 5.25, kx: 1, kz: -1 };
for (const gen of [0, 1, 255]) {
  const h = { run: 65535, seq: 0, gen };
  const b = packHits(h, Array(255).fill(hit));
  assert.equal(b.byteLength, 2047);
  assert.deepEqual(unpackHits(b).h, h);
  assert.deepEqual(unpackHits(b).list[254], hit);
  for (const n of [6, 7, 15, 2045, 2046]) assert.equal(unpackHits(b.slice(0, n)).h.gen, undefined);
}
for (const serial of [254, 255, 1]) {
  const b = packFoes({ gen: 0, serial, count: 60 }, Array(60).fill({ id: 1, hp: 1 }));
  assert.equal(b.byteLength, 732);
  assert.equal(unpackFoes(b).h.serial, serial);
  assert.equal(unpackFoes(b.slice(0, -1)), null);
}
console.log('OK 攻撃255体2047B・位置60体732B・世代0/1/255・途中欠落');

// 確認が遅れて控えの上限をまたぐ。古い便のぶんまでHPから引き続けない。
globalThis.window = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener };
const net = await import('../game/net/foes.js');
const { foes } = await import('../game/enemies.js');
const e = { id: 1, hp: 1000, max: 1000, pk: {}, d: { act: 'idle' } };
foes.push(e);
function send(dmg) {
  net.guestHit(e, dmg, 0, 0, 'atk');
  net.guestFlush(1, [], 0);
}
function snap(ack, hp) {
  net.guestSnap({ h: { ack }, list: [{ id: 1, hp: hp / e.max, flags: 0, mode: 0, k: 0 }] });
}
for (let i = 0; i < 83; i++) send(1);
snap(82, 918);
assert.equal(e.hp, 917);
net.guestHit(e, 2, 0, 0, 'atk');
snap(83, 917);
assert.equal(e.hp, 915);
net.guestFlush(1, [], 0);
snap(84, 915);
assert.equal(e.pend, 0);
assert.equal(e.hp, 915);
console.log('OK 83便の遅れ・未送信の次撃・全便確認後のHP');
