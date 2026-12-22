// node tools/pairReviveState.mjs で蘇生の通知と時間を点検（通信は外に出さない）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {ctx} from '../game/state.js';
import {link} from '../game/net/link.js';
import {life,resetLife,sendLife,raised,alive,height} from '../game/reviveState.js';
import {RESCUE} from '../game/data/tune.js';

test('初報を落とす・返信・待機中は無送信・再接続', t=>{
  resetLife();
  const messages=[];
  t.mock.method(link,'world',m=>messages.push(m.rv));
  ctx.R={roll:2}; ctx.t=0;
  sendLife({});
  ctx.t=.99; sendLife({}); assert.equal(messages.length,1);
  ctx.t=1; sendLife({}); assert.equal(messages.length,2);
  ctx.recvRevive(messages[1]); sendLife({});
  assert.equal(messages.length,3); assert.equal(messages[2][7],0);
  for(let i=0;i<3600;i++){ ctx.t+=1/60;sendLife({}); }
  assert.equal(messages.length,3);
  link.session++; sendLife({}); assert.equal(messages[3][7],1);
  ctx.recvRevive(messages[3]); sendLife({});
  const p={down:true,helpDir:1,reviveT:.5};
  sendLife(p); ctx.t+=.8; sendLife(p);
  assert.equal(messages.length,6);
  ctx.t+=.3; sendLife(p); assert.equal(messages.length,7);
  p.helpDir=0; sendLife(p); assert.equal(messages.length,8);
});
test('成功通知の重複・逆順・範囲外の着地は無視',()=>{
  resetLife();
  ctx.recvRevive([2,1,3.5,0,0,0,0,0]);
  alive(1);
  for(const id of [2,1]) ctx.recvRevive([id,2,4,1,1,300,1,0]);
  ctx.recvRevive([3,2,4,3,0,0,1,0,900,0,.1]);
  assert.deepEqual([life.n,life.sec,life.safe,life.peer.state],[1,3.5,1,0]);
});
test('連続成功の上限と戦闘45秒の境界',()=>{
  resetLife();
  for(const sec of [3.5,4,4.5,4.5,4.5]) {raised();assert.equal(life.sec,sec);}
  for(let i=0;i<45*60-1;i++) alive(1/60);
  assert.equal(life.sec,4.5);
  alive(1/60); assert.equal(life.sec,3);
});
test('落下と跳ね返りは地面を突き抜けない',()=>{
  assert.equal(height(RESCUE.flight),RESCUE.height);
  for(let i=0;i<=100;i++) assert.ok(height(i*RESCUE.flight/100)>=0);
  assert.equal(height(-.1),0);
});
