// node --test tools/pairResume.mjs（外部接続なし）
import test from 'node:test';
import assert from 'node:assert/strict';
import { NET } from '../game/data/net.js';

async function setup(t) {
  const sockets = [], original = globalThis.WebSocket;
  globalThis.WebSocket = class {
    readyState = 0;
    constructor() { sockets.push(this); }
    open() { this.readyState = 1; this.onopen(); }
    room() { this.onmessage({data:JSON.stringify({t:'room',code:'ABCDE',you:1,seats:[{on:true},{on:true}]})}); }
    send() {}
    close() { this.readyState = 3; }
  };
  const events = new EventTarget();
  const add = globalThis.addEventListener;
  globalThis.addEventListener = events.addEventListener.bind(events);
  t.mock.timers.enable({apis:['setTimeout','setInterval']});
  const {link} = await import('../game/net/link.js?resume='+t.name);
  t.after(() => {
    link.leave();
    globalThis.WebSocket = original;
    if (add) globalThis.addEventListener = add;
    else delete globalThis.addEventListener;
  });
  Object.assign(link.s,{code:'ABCDE',you:1,on:true});
  link.kick();
  sockets[0].open();
  return {link,sockets,events};
}

test('回線は開いたが入室の返事が消えたら接続をやり直す', async t => {
  const {link,sockets} = await setup(t);
  t.mock.timers.tick(NET.openWait*1000);
  assert.equal(sockets[0].readyState,3);
  t.mock.timers.tick(NET.retry[0]*1000);
  assert.equal(sockets.length,2);
  sockets[0].room();
  assert.equal(link.s.on,false);
  sockets[1].open();
  sockets[1].room();
  t.mock.timers.tick(NET.openWait*1000);
  assert.equal(link.s.on,true);
  assert.equal(sockets.length,2);
});

test('画面復帰時は生きている接続を残し、無受信のままの接続はすぐ張り直す', async t => {
  const {link,sockets,events} = await setup(t);
  sockets[0].room();
  events.dispatchEvent(new Event('pageshow'));
  assert.equal(sockets.length,1);
  const next = performance.now()+NET.dead*1000+1;
  t.mock.method(performance,'now',()=>next);
  events.dispatchEvent(new Event('pageshow'));
  assert.equal(sockets.length,2);
  sockets[1].open();
  sockets[1].room();
  assert.equal(link.session,2);
  assert.equal(link.s.you,1);
});
