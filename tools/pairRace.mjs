// 仮想の時計で終了確認の締切、古い返事、両者同時の終了を検査。
import assert from 'node:assert/strict';
import test from 'node:test';
import { ctx } from '../game/state.js';
import { link } from '../game/net/link.js';
import { NET } from '../game/data/net.js';
import { settlement } from '../game/net/settle.js';

const limit=Math.round(NET.syncGap*1000);
function setup(t) {
  t.mock.timers.enable({apis:['setTimeout']});
  const run=9, gen=3, peer={on:true,run};
  const prev={...link}, hold=ctx.hold, paused=ctx.paused;
  t.after(()=>{ Object.assign(link,prev);Object.assign(ctx,{hold,paused}); });
  const events=[];
  ctx.hold={clear(){}};
  Object.assign(link,{s:{on:true},cur:()=>run,mate:()=>peer,world:m=>events.push(m)});
  const w={on:true,alone:false,auth:false,run,gen,synced:true,evN:5,got:5};
  const exit=settlement(w,()=>events.push('flush'),n=>events.push(n),()=>4);
  const ready={r:run,g:gen,end:'ready',last:5,picks:4};
  return {exit,w,peer,events,ready};
}

test('返事の到着を1msずつずらす。先着した確定か時間切れで1回だけ保存',t=>{
  const {w,exit,events,ready}=setup(t);
  let n=0;
  for (const auth of [true,false]) for (let ms=0;ms<=limit+1;ms++) {
    w.auth=auth;events.length=0;
    let saved=0;
    exit.start(()=>saved++);
    exit.start(()=>assert.fail('帰還とダウンを重複して保存'));
    assert.equal(events[0],'flush');
    exit.receive({...ready,r:w.run-1});
    exit.receive({...ready,g:w.gen-1});
    t.mock.timers.tick(ms);
    assert.equal(saved,Number(ms>=limit));
    exit.receive(ready);exit.receive(ready);
    t.mock.timers.tick(limit);
    assert.equal(saved,1);
    assert.equal(events.filter(e=>e.end==='check').length,ms<limit/2?1:2);
    n++;
  }
  console.log('締切の検査',n,'通り');
});

test('同時帰還中に相手も再取得を要求。返事を送る前に未送信分と最終状態を渡す',t=>{
  const {w,exit,events,ready}=setup(t);
  w.auth=true;
  let saved=0;
  exit.start(()=>saved++);
  exit.receive({...ready,end:'check',refresh:true});
  assert.deepEqual(events.slice(-3),['flush',-1,ready]);
  assert.equal(saved,0);
  exit.receive({...ready,picks:7});
  assert.equal(saved,0);
  assert.equal(events.at(-1).end,'check');
  exit.receive(ready);
  assert.equal(saved,1);
});

test('通知の欠落時は一度だけ取り直す。重複した返事や取消後のタイマーは保存しない',t=>{
  const {exit,events,ready}=setup(t);
  let saved=0;
  exit.start(()=>saved++);
  for(let i=0;i<100;i++)exit.receive({...ready,last:6});
  assert.equal(events.filter(e=>e.refresh).length,1);
  assert.equal(saved,0);
  exit.cancel();
  exit.receive(ready);
  t.mock.timers.tick(limit*2);
  assert.equal(saved,0);
});

test('別の冒険・回線断・ソロ継続なら即時終了',t=>{
  const {exit,w,peer,events}=setup(t);
  let saved=0;
  peer.run++;exit.start(()=>saved++);
  peer.run--;peer.on=false;exit.start(()=>saved++);
  peer.on=true;w.alone=true;exit.start(()=>saved++);
  w.alone=false;w.on=false;exit.start(()=>saved++);
  assert.equal(saved,4);
  assert.deepEqual(events,[]);
});

test('同じ冒険の部屋の帰還通知だけを一度受け取る。遅れた投票・終了判定より優先',t=>{
  const {exit,w}=setup(t);
  const before={...ctx};
  t.after(()=>Object.assign(ctx,before));
  let count=0;
  Object.assign(ctx,{mode:'battle',P:{wait:true},R:{phase:'warn'},REP:{end:'hp'},onReturn:()=>count++});
  exit.start(()=>assert.fail('帰還後に失敗が確定'));
  exit.receipt(w.run-1);
  assert.equal(count,0);
  exit.receipt(w.run);
  exit.receipt(w.run);
  t.mock.timers.tick(limit*2);
  assert.equal(count,1);
  assert.equal(ctx.P.wait,false);
  assert.equal(ctx.REP.end,null);
});
