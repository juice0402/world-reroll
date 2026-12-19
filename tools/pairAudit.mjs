// ペアの通信点検。ローカルの Wrangler だけを使用。実行手順は docs/pairAudit.md。
// #105 で 通信 p4 の 形に 合わせた（待つ 画面の 知らせ ready・終えた 知らせ end〔back は なくなった〕・部屋は 2人とも 終えたら ロビー）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { newRoom, join, drop, ready, go, end, LIMIT, stale } from '../server/src/logic.js';
import { Room } from '../server/src/room.js';
import { NET } from '../game/data/net.js';

const key = () => crypto.randomUUID();
const member = () => ({key: key(), ver: NET.ver, ready: 1});
const start = {seed: 736, start: 10};
function lobby() {
  const r = newRoom('ABCDE', 0), a = member(), b = member();
  join(r, a, 1); join(r, b, 2);
  return {r, a, b};
}

test('参加直後に相手がロビーを離れたら片方だけで出撃しない', () => {
  const {r} = lobby();
  drop(r, 1, 3);
  go(r, 0, start, 4);
  assert.equal(r.phase, 'lobby');
});

test('同じ席での再接続も通信の版を照合する', () => {
  const {r, b} = lobby();
  go(r, 0, start, 3);
  drop(r, 1, 4);
  assert.equal(join(r, {...b, ver: 'old'}, 5).err, 'ver');
  assert.equal(r.seats[1].on, false);
});

test('ホスト交代後に両者が退室しても次の1人目がホストになる', () => {
  const {r} = lobby();
  drop(r, 0, 3, true);
  drop(r, 1, 4, true);
  const {seat} = join(r, member(), 5);
  assert.equal(r.host, seat);
});

test('途中離脱と復帰を交互に50周しても両席と冒険番号を維持', () => {
  const {r, a, b} = lobby();
  for (let n = 1; n <= 50; n++) {
    const t = n * 10, i = n % 2;
    assert.ok(go(r, r.host, start, t).ok);
    drop(r, i, t+1);
    assert.equal(join(r, i ? b : a, t+2).seat, i);
    assert.equal(r.run, n);
    assert.equal(r.seed, start.seed);
    assert.ok(end(r, 0, n, t+3).ok); assert.ok(end(r, 1, n, t+3).ok);
    assert.equal(r.phase, 'lobby');
    ready(r, 0, 1, t+4); ready(r, 1, 1, t+4);   // 2人とも 待つ 画面へ もどる
  }
});

test('空室を30分後の最初のアラームで片づける（時計を固定）', async () => {
  const t = LIMIT.idleMs + 1;
  const alarms = [], storage = {get: async () => newRoom('ABCDE', 0),
    setAlarm: async n => alarms.push(n), deleteAll: async () => {}};
  let loaded;
  const room = new Room({storage, blockConcurrencyWhile: fn => { loaded = fn(); }, getWebSockets: () => []});
  await loaded;
  room.room.seen = t - LIMIT.idleMs + 60000; // 作成1分後に最後の人が離れた
  const last = room.room.seen, real = Date.now;
  assert.equal(stale(room.room, t), false);
  try { Date.now = () => t; await room.alarm(); } finally { Date.now = real; }
  assert.ok(room.room && alarms.length === 1);
  assert.ok(alarms[0] <= last + LIMIT.idleMs + 1000, '次回までの合計待ち秒数 '+(alarms[0]-last)/1000);
});

// 実際の link.js を独立した2つのタブとして読み、ローカルの部屋に接続する。
globalThis.location = new URL('http://127.0.0.1:8799/');
const clients = async t => {
  const links = [];
  // NodeでタブごとのsessionStorageを用意し、終了時には監視タイマーを解除する。
  const store = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const timers = [], real = globalThis.setInterval;
  t.after(() => {
    timers.forEach(clearInterval);
    if (store) Object.defineProperty(globalThis,'sessionStorage',store);
    else delete globalThis.sessionStorage;
  });
  t.after(() => links.forEach(l => l.leave()));
  for (let i=0; i<2; i++) {
    Object.defineProperty(globalThis,'sessionStorage',{value:undefined,configurable:true});
    globalThis.setInterval = (...args) => {
      const timer = real(...args);
      timers.push(timer);
      return timer;
    };
    let tab;
    try { tab = await import('../game/net/link.js?tab=' + key()); }
    finally { globalThis.setInterval = real; }
    const {link, API} = tab;
    assert.equal(API, location.origin);
    links.push(link);
  }
  const [a,b] = links;
  await a.create({});
  await until(() => a.s.on);
  b.join(a.s.code, {});
  await until(() => a.mate()?.on && b.mate()?.on);
  a.ready(true); b.ready(true);   // 2人とも ペアの 待つ 画面に いる
  await until(() => a.mate()?.ready && b.mate()?.ready);
  return links;
};
async function until(ok, ms = 6000) {
  const end = Date.now()+ms;
  while (!ok()) {
    if (Date.now() > end) throw Error('時間切れ '+ok);
    await wait(20);
  }
}

test('同時再接続を5回繰り返しても1冒険・2席、位置は双方向', async t => {
  const [a,b] = await clients(t);
  let starts=0;
  a.onGo = b.onGo = () => starts++;
  a.go(start.seed, start.start);
  await until(() => a.s.run===1 && b.s.run===1);
  for (let i=0; i<5; i++) {
    a.kick(); b.kick();
    await until(() => a.s.on && b.s.on && a.mate()?.on && b.mate()?.on);
    assert.deepEqual([a.s.you,b.s.you,a.s.run,b.s.run], [0,1,1,1]);
    for (const l of [a,b]) {
      assert.equal(l.cur(),1);
      assert.deepEqual(l.s.seats.map(s=>s.run),[1,1], '部屋と2人の冒険番号を照合');
    }
    let pa, pb;
    a.onPos = p => pa=p; b.onPos = p => pb=p;
    a.pos({x:i,z:1,c:i,r:1}); b.pos({x:i,z:2,c:i,r:1});
    await until(() => pa && pb);
    assert.deepEqual([pa.s,pa.z,pb.s,pb.z], [1,2,0,1]);
  }
  assert.equal(starts, 2);
});

test('出撃の通知直前に切れたゲストが、待機画面のまま冒険中にならない', async t => {
  const [a,b] = await clients(t);
  let starts = 0;
  b.onGo = () => starts++;
  // 出撃ボタンが有効だった瞬間、別端末で回線を切替。
  b.kick(); a.go(start.seed, start.start);
  await until(() => b.s.on && a.mate()?.on);
  await wait(300);
  assert.equal(b.s.phase === 'run' && starts === 0, false);
});

test('切断と同時にホストが帰還しても再接続後に部屋を使える', async t => {
  const [a,b] = await clients(t);
  a.go(start.seed, start.start);
  await until(() => a.s.run===1 && b.s.run===1);
  a.kick(); a.end();
  await until(() => a.s.on && b.mate()?.on);
  await wait(500);
  assert.deepEqual([a.s.seats[0].run, b.mate().run, b.s.phase], [0, 0, 'run'], 'ホストの 帰還が 届いて いない');   // ゲストは まだ 冒険中
  b.end();
  await until(() => a.s.phase==='lobby' && b.s.phase==='lobby');
  a.ready(true); b.ready(true); a.go(start.seed+1, start.start);   // 次の 冒険に 出られる
  await until(() => a.s.run===2 && b.s.run===2);
});

test('待って いない 相手は 出撃を ことわり、進行中の 冒険を 守る。同じ 番号は 1回だけ', async t => {
  const [a,b] = await clients(t);
  let sa = 0, sb = 0, no = 0;
  a.onGo = () => { sa++; }; b.onGo = () => { sb++; return false; };   // ゲストは 出撃の しゅんかんに 待つ 画面を はなれて いた
  a.onNo = () => no++;
  a.go(start.seed, start.start);
  await until(() => a.mate()?.run === 0 && a.s.phase === 'run' && no === 1);
  a.kick(); b.kick();
  await until(() => a.s.on && b.s.on && a.mate()?.on && b.mate()?.on);
  await wait(300);
  assert.deepEqual([sa, sb, a.cur(), b.cur(), b.s.phase], [1, 1, 1, 0, 'run']);   // つなぎ直しても もう一度 出撃しない
  b.ready(true); a.go(start.seed, start.start);   // ホストが 冒険中の 間は 次の 出撃が できない
  await wait(300);
  assert.equal(a.s.run, 1);
  a.end();
  await until(() => a.s.phase === 'lobby' && b.s.phase === 'lobby');
});

test('実時間で往復と無受信を確認し、閉じる通知なしでも同じ席に戻る', async t => {
  const Real = globalThis.WebSocket;
  let muted = null;
  // 一度だけ片方の接続で受信を止める。再接続した回線は通常どおり。
  class Socket extends Real {
    constructor(url) {
      super(url);
      this.addEventListener('message', e => {
        if (muted === this) e.stopImmediatePropagation();
      });
      sockets.push(this);
    }
  }
  const sockets = [];
  globalThis.WebSocket = Socket;
  t.after(() => { globalThis.WebSocket = Real; });
  const [a,b] = await clients(t);
  await until(() => a.rtt > 0 && b.rtt > 0);
  muted = sockets[1];
  const startTime = Date.now();
  await until(() => sockets.length > 2 && b.s.on && a.mate()?.on, NET.dead*1000+6000);
  console.log('無受信から復帰', Date.now()-startTime, 'ms');
  assert.equal(sockets.length, 3);
  assert.equal(b.s.you, 1);
});

test('再接続先が応答も切断も返さない場合も制限時間で抜ける（時計を進める）', async t => {
  const real = globalThis.WebSocket;
  // 接続中のままの回線を再現。タイマーと performance.now の両方を進める。
  globalThis.WebSocket = class { readyState=0; close() {} };
  t.after(() => { globalThis.WebSocket = real; });
  const time = performance.now();
  t.mock.timers.enable({apis:['setTimeout','setInterval']});
  const {link} = await import('../game/net/link.js?tab=' + key());
  t.after(() => link.leave());
  Object.assign(link.s, {code:'ABCDE',you:1,on:true});
  link.kick();
  const elapsed = (NET.giveUp + 10) * 1000;
  t.mock.method(performance, 'now', () => time+elapsed);
  t.mock.timers.tick(elapsed);
  assert.ok(!link.inRoom() && link.s.err, '復帰が止まったまま');
});

test('別々の2部屋で60秒間、双方向の位置の混線・欠落・重複を検査', {timeout:90000}, async t => {
  const pairs = [await clients(t), await clients(t)];
  const all = pairs.flat();
  assert.notEqual(pairs[0][0].s.code,pairs[1][0].s.code);
  const received = all.map(() => []);
  const errors = [];
  for (const [i,l] of all.entries()) {
    l.onPos = p => {
      if (p.s !== (i%2 ? 0 : 1) || p.z !== (i^1)) errors.push(i);
      received[i].push(p.c);
    };
    if (l.isHost()) l.go(start.seed+i, start.start);
  }
  await until(() => all.every(l => l.s.run === 1));
  const n = NET.hz * 60;
  for (let c=0; c<n; c++) {
    all.forEach((l,i) => l.pos({c, x: Math.sin(c/NET.hz), z:i, r:1, m:1, f:0, vx:0, vz:0}));
    await wait(1000/NET.hz);
  }
  await wait(500);
  console.log('受信数', received.map(r => r.length));
  assert.equal(errors.length,0);
  for (const stream of received) {
    assert.equal(stream.length,n);
    assert.ok(stream.every((c,i) => c === i));
  }
});
