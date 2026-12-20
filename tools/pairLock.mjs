// 3択の停止位置と床が崩れる通知の検査。node --test tools/pairLock.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { NET } from '../game/data/net.js';
import { createTrack } from '../game/net/smooth.js';
import { chunks } from '../game/net/ledger.js';
import { LIMIT } from '../server/src/logic.js';

test('止まった位置を採用した後は古い歩行と先読みを再生しない', () => {
  for (const hz of [30,60,120]) {
    const dt = 1/hz, track = createTrack(NET);
    for (let i=0;i<5;i++) {
      const t = i/20;
      track.push({r:1,c:t,x:6*t,z:0,m:1,vx:6,f:0},t+.04);
      track.sample(t+.04,dt);
    }
    assert.equal(track.stopped(),null);
    const end = {r:1,c:.24,x:1.44,z:0,f:0};
    track.push(end,.28);
    assert.deepEqual(track.stopped(),end);
    track.push({r:1,c:.22,x:1.32,z:0,m:1,vx:6,f:0},.31);
    assert.equal(track.stopped().x,end.x);
    for(let i=0;i<hz;i++)assert.equal(track.sample(.31+i*dt,dt).x,end.x);
    track.reset();
    assert.equal(track.stopped(),null);
  }
});

test('落下420体・残る素材360個の崩壊通知がほかの便と混ざっても部屋の上限を超えない', () => {
  const ids=Array.from({length:420},(_,i)=>65000-i);
  const floor=Array.from({length:360},(_,i)=>255999999-i);
  const fall=['rf','sanctuary',999999999,floor,ids];
  const packets=chunks([['s','x'.repeat(3000)],fall,['s','x'.repeat(3000)]]);
  assert.deepEqual(packets[1],[fall]);
  for (const ev of packets) {
    const m=JSON.stringify({t:'w',r:65535,g:255,n:65535,ev});
    assert.ok(Buffer.byteLength(m)<LIMIT.passBytes);
  }
});
