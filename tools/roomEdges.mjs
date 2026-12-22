// node --test tools/roomEdges.mjs：同じ座席の接続が交代する境目を、受信順序を固定して再現。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../server/src/room.js';
import { newRoom } from '../server/src/logic.js';

async function setup() {
  const sockets = [], room = Object.assign(Object.create(Room.prototype), {
    state: { getWebSockets: () => sockets }, rate: new WeakMap(),
    room: newRoom('ABCDE', 0), save: async () => {}
  });
  async function connect(id) {
    let at = { seat: -1, sec: 0, n: 0 };
    const ws = {
      readyState: 1, inbox: [],
      deserializeAttachment: () => ({ ...at }),
      serializeAttachment(v) { at = { ...v }; },
      send(v) { this.inbox.push(v); },
      close() { this.readyState = 2; },
      msg: (t, fields) => room.webSocketMessage(ws, JSON.stringify({ t, ...fields }))
    };
    sockets.push(ws);
    if (id) await ws.msg('hello', { key: id.repeat(16), ver: 'test', ready: true });
    return ws;
  }
  const host = await connect('a'), guest = await connect('b');
  return { room, connect, host, guest };
}

test('再接続前の古い回線から遅れて届く退出で、新しい席を消さない', async () => {
  const { room, connect, guest } = await setup();
  const current = await connect('b');
  await guest.msg('leave');
  await room.webSocketClose(guest, 1000);
  assert.equal(room.room.seats[1]?.on, true);
  await current.msg('ready', {v:0});
  assert.equal(room.room.seats[1].ready, false);
});

test('通信エラー後に別の人が座っても、前の回線の終了で席を消さない', async () => {
  const { room, connect, guest } = await setup();
  await room.webSocketError(guest);
  const next = await connect('c');
  await room.webSocketClose(guest, 1000);
  assert.equal(next.readyState, 1);
  assert.equal(room.room.seats[1].key, 'c'.repeat(16));
});

test('出撃と退出がどちらの順でも、残った人は次のペアで出撃できる', async () => {
  for (const first of [true,false]) {
    const { room, connect, host, guest } = await setup();
    if (first) await guest.msg('leave');
    await host.msg('go', {seed:7});
    if (!first) await guest.msg('leave');
    assert.equal(room.room.run, first ? 0 : 1);
    if (!first) await host.msg('end',{run:1});
    assert.equal(room.room.phase,'lobby');
    await connect('c');
    await host.msg('ready',{v:1});
    await host.msg('go',{seed:8});
    assert.equal(room.room.phase,'run');
    assert.equal(room.room.seed,8);
  }
});

test('入室待ちと交代前の回線には部屋・戦闘の通知を配らない', async () => {
  const { room, host, guest, connect } = await setup();
  const pending = await connect(), current = await connect('b');
  for (const ws of [pending, guest, current]) ws.inbox.length = 0;
  await host.msg('go',{seed:1});
  await host.msg('p',{x:1});
  await room.webSocketMessage(host,new ArrayBuffer(5));
  assert.equal(current.inbox.length,3);
  assert.equal(pending.inbox.length,0);
  assert.equal(guest.inbox.length,0);
});
