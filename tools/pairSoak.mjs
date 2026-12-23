// node tools/pairSoak.mjs  仮想時計で双方2時間、受信のゆれ・途絶・静止・出撃を繰り返す。
import assert from 'node:assert/strict';
import { NET } from '../game/data/net.js';
import { createSender, createTrack } from '../game/net/smooth.js';
import { ballot } from '../game/net/vote.js';

for (const side of [-1,1]) {
  const send=createSender(NET), track=createTrack(NET), queue=[], out={};
  let checked=0;
  for (let i=0;i<7200*60;i++) {
    const t=i/60, frame=i%3600, run=Math.floor(t/600), moving=frame<3000;
    const pos={x:side*5*Math.sin(Math.min(frame,3000)/90),z:run};
    const m=send({pos,moving,face:side,swing:0,down:frame>=3000 && frame<3300},1/60,t,run);
    if (m && (frame<1200 || frame>=1500) && i%71) queue.push([i+1+i%5,m]);
    while (queue.length && queue[0][0]<=i) track.push(queue.shift()[1],t);
    const p=track.sample(t,1/60,out);
    if (p) assert.equal(p,out);
    if (p) assert.ok(Number.isFinite(p.x+p.z+p.f));
    if (frame===1499) assert.ok(track.age(t)>NET.lost);
    if ([1620,3250,3599].includes(frame)) {
      assert.equal(track.run(),run);
      assert.ok(track.age(t)<NET.lost && Math.abs(p.x-pos.x)<(moving?2:.02) && p.z===run);
      assert.equal(!!p.d,frame===3250);
      checked++;
    }
  }
  assert.equal(checked,360);
}
// 再利用する結果に以前のHP・ダウン・歩行状態を残さない。
const tr=createTrack(NET), pos={};
tr.push({x:0,z:0,f:0,c:0,r:1,hp:2,m:1,d:1,w:1},0);
tr.sample(0,1/60,pos);
assert.equal(pos.hp,2);
tr.reset();
tr.push({x:1,z:1,f:1,c:1,r:2},1);
tr.sample(1,1/60,pos);
for(const k of ['hp','d','m','w']) assert.equal(pos[k],undefined);
const wire=[], guest=ballot(m=>wire.push(m)), host=ballot(()=>{});
let old;
for(let roll=0;roll<2000;roll++) {
  const R={phase:'warn',roll,seed:roll+1,cands:['a','b'],pick:'a',warn:7,t:6.9};
  if (old) assert.equal(host.accept(R,old),undefined);
  guest.submit(R);
  old=wire.shift();
  R.pick='b';
  guest.submit(R);
  wire.shift(); // 変更した票が消え、変更前の確認だけが届く
  guest.confirm(host.accept(R,old)[1]);
  guest.tick(R,1/60);
  const ack=host.accept(R,wire.shift());
  assert.equal(host.accept(R,old),undefined);
  assert.equal(R.mate,'b');
  guest.tick(R,NET.syncGap); // 確認消失
  assert.deepEqual(host.accept(R,wire.shift()),ack);
  guest.confirm(ack[1]);
  guest.tick(R,NET.syncGap);
  assert.equal(wire.length,0);
}
console.log('OK 位置補間は双方2時間相当・各120回の途絶、締切直前の変更票2000回');
