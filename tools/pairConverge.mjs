// node tools/pairConverge.mjs（ブラウザ・サーバー不要）
import assert from 'node:assert/strict';
import { assemble, ledger } from '../game/net/ledger.js';

const host = ledger(), guest = ledger();
let awarded = 0;
const award = () => { awarded++; return true; };
assert.equal(guest.receive(2, award), false);
assert.equal(guest.receive(1, () => false), false);
assert.equal(guest.seen(), 0);
for (let n = 1; n <= 70000; n++) {
  const id = (n - 1) % 65000 + 1;
  assert.equal(host.record({ i: id }, n % 2), n);
  if (n % 123 !== 0 && n !== 70000) continue;
  const batch = host.pending().slice();
  host.ack(n + 1);
  host.ack(-1);
  assert.equal(host.pending().length, batch.length);
  for (const k of batch) assert.equal(guest.receive(k.n, award), true);
  for (const k of batch) assert.equal(guest.receive(k.n, award), true);
  host.ack(guest.seen());
  host.ack(guest.seen() - 1);
  assert.equal(host.pending().length, 0);
  assert.equal(awarded, n);
}
assert.equal(ledger().seen(), 0);

const part = (i, n = 8, g = 1, of = 3) => ({
  n, g, sy: { i, of, R: i ? null : { roll: 10 }, foes: [i], kills: [{ n: i + 1 }] },
});
for (const bad of [part(2), part(1, 9), part(1, 8, 2), part(1, 8, 1, 4)]) {
  const push = assemble();
  assert.equal(push(part(0)), undefined);
  assert.equal(push(bad), undefined);
  assert.equal(push(part(2)), undefined);
  assert.equal(push(part(0)), undefined);
  assert.equal(push(part(1)), undefined);
  const done = push(part(2));
  assert.deepEqual(done.foes, [0, 1, 2]);
  assert.deepEqual(done.kills.map(k => k.n), [1, 2, 3]);
  assert.equal(done.R.roll, 10);
  assert.equal(push(part(2)), undefined);
}
console.log('OK 撃破7万件の受領・番号一周・再送・重複・分割欠落と世代の混入');
