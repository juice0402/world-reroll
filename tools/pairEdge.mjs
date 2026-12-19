// 投票の締切を1ms刻みで動かす。ゲームの描画や実際の回線速度を計る試験ではない。
import assert from 'node:assert/strict';
import test from 'node:test';
import { ballot } from '../game/net/vote.js';

const cards = ['grass','desert','crystal'];
const round = () => ({ phase:'warn', warn:7, t:6, roll:12, seed:123, cands:cards, pick:null, mate:null });

test('同じ札へ戻した場合も、前の受領・前の投票で最後の変更を消さない', () => {
  const mail = [], guest = ballot(e=>mail.push(e)), host = ballot(), R = round(), S = round();
  for (const i of [0,1,0]) { R.pick = cards[i]; guest.submit(R); }
  const first = host.accept(S, mail[0]);
  host.accept(S,mail[1]);
  guest.confirm(first[1]);
  guest.tick(R,.85);
  assert.deepEqual(mail[3],mail[2]);
  const ack = host.accept(S,mail[3]);
  assert.deepEqual(ack,host.accept(S,mail[2]));
  assert.equal(host.accept(S,mail[1]),undefined);
  assert.equal(S.mate,cards[0]);
  guest.confirm(ack[1]);
  guest.tick(R,1);
  assert.equal(mail.length,4);
});

test('不正な札や前のロール・島・期限切れの票は受け付けない', () => {
  const h = ballot(), R = round();
  for (const [id,roll,seed,n] of [['home',12,123,1],['grass',11,123,4],['grass',12,122,2],['grass',12,123,0]]) {
    assert.equal(h.accept(R,['v',id,roll,seed,n]),undefined);
  }
  assert.equal(R.mate,null);
  assert.deepEqual(h.accept(R,['v','grass',12,123,1]),['va',1]);
  R.phase='fall';
  assert.equal(h.accept(R,['v','desert',12,123,2]),undefined);
  assert.equal(R.mate,'grass');
});

test('締切1〜500ms前の変更と遅延・欠落の組み合わせ。締切前に届いた最新の票だけ反映', () => {
  let before=0, after=0, recovered=0;
  for (const delay of [0,20,80,150,250,500]) for (const lose of [false,true]) {
    for (let remain=1;remain<=500;remain++) {
      let now=0, sent=0;
      const queue=[], R=round(), S=round(), host=ballot();
      const guest=ballot(e=>{
        if (++sent===1 && lose) return;
        queue.push({at:now+delay,e});
      });
      S.mate='grass'; R.pick='desert'; R.t=R.warn-remain/1000;
      guest.submit(R);
      // 時刻が同じなら締切の処理を先に行う。遅着の票を次のロールに持ち越さない。
      for (;now<=remain+delay;now++) {
        if (now===remain) S.phase=R.phase='fall';
        if (now && !(now%10)) { R.t=R.warn-(remain-now)/1000; guest.tick(R,.01); }
        for (const job of queue) if (job.at===now) {
          const ack=host.accept(S,job.e);
          if (ack) guest.confirm(ack[1]);
        }
      }
      const timely=queue.some(job=>job.at<remain);
      assert.equal(S.mate,timely?'desert':'grass');
      assert.equal(timely,delay+(lose?10:0)<remain);
      if (timely) { before++; if (lose) recovered++; } else after++;
      assert.ok(sent<=2);
    }
  }
  assert.ok(recovered>0 && after>0 && before+after===6000);
  console.log('6000条件の到着・締切後・再送成功',before,after,recovered);
});
