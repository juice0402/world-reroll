// 端末に返事が来ない間の操作と、接続をまたぐ古い処理を再現する。
import test from 'node:test';
import assert from 'node:assert/strict';
import { NET } from '../game/data/net.js';
import { createSender, createTrack } from '../game/net/smooth.js';

async function setup(t) {
  const sockets = [], events = new EventTarget();
  const keep = { WebSocket, fetch, addEventListener: globalThis.addEventListener };
  globalThis.WebSocket = class {
    readyState = 0; sent = []; bufferedAmount = 0;
    constructor() { sockets.push(this); }
    open() { this.readyState = 1; this.onopen(); }
    room(peer = true, ready = true) {
      this.onmessage({ data: JSON.stringify({ t:'room', code:'ABCDE', you:1, seats:[{on:peer,run:1,ready},{on:true,run:1,ready}], phase:'run', run:1 }) });
    }
    send(s) { this.sent.push(JSON.parse(s)); }
    close() { this.readyState = 3; }
  };
  globalThis.addEventListener = events.addEventListener.bind(events);
  t.mock.timers.enable({apis:['setTimeout','setInterval']});
  const { link } = await import('../game/net/link.js?endurance='+encodeURIComponent(t.name));
  t.after(()=>{ link.leave(); Object.assign(globalThis, keep); });
  const enter = () => { link.join('ABCDE'); sockets.at(-1).open(); sockets.at(-1).room(); };
  return {link, sockets, events, enter};
}

test('部屋作成の応答が止まっても試し直せる',async t=>{
  const {link}=await setup(t);
  globalThis.fetch=()=>new Promise(()=>{});
  void link.create();
  t.mock.timers.tick(NET.openWait*1000+1);
  assert.equal(link.s.busy,false);
  assert.equal(link.s.err,'net');
});

test('先に取り消した部屋の作成応答で、次の部屋を上書きしない',async t=>{
  const {link,sockets,enter}=await setup(t);
  const pending=Promise.withResolvers();
  globalThis.fetch=()=>pending.promise;
  const creating=link.create();
  link.leave(); enter();
  pending.resolve({json:async()=>({code:'OTHER'})});
  await creating;
  assert.equal(link.s.code,'ABCDE');
  assert.equal(sockets.length,1);
});

test('古い接続の疎通確認が後から失敗しても今の部屋が残る',async t=>{
  const {link,sockets,enter}=await setup(t);
  const pending=Promise.withResolvers();
  globalThis.fetch=()=>pending.promise;
  link.join('OTHER');
  sockets[0].onclose({code:1006});
  link.leave(); enter();
  pending.reject(Error('offline'));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(link.s.code,'ABCDE');
  assert.ok(link.s.on);
});

test('同じ冒険中に相方だけつなぎ直した場合も一度だけ同期し直す',async t=>{
  const {link,sockets,enter}=await setup(t);
  enter();
  const before=link.session;
  for(const on of [true,false,false,true,true]) sockets[0].room(on);
  assert.equal(link.session,before+1);
});

test('回線復帰と画面復帰が重なっても接続中のソケットを捨てない',async t=>{
  const {link,sockets,events,enter}=await setup(t);
  enter();
  sockets[0].onclose({code:1006});
  for(const name of ['online','pageshow','online','pageshow'])events.dispatchEvent(new Event(name));
  assert.equal(sockets.length,2);
  sockets[1].open();sockets[1].room();
  assert.ok(link.s.on);
});

test('混雑中の移動をためず、止まった最終位置は送る',async t=>{
  const {link,sockets,enter}=await setup(t);
  enter();
  const w=sockets[0], positions=()=>w.sent.filter(m=>m.t==='p');
  w.bufferedAmount=16000;
  for(let i=0;i<40;i++) {
    link.pos({r:1,x:i,c:i,m:1});
    t.mock.timers.tick(50);
  }
  link.pos({r:1,x:40,c:40});
  assert.equal(positions().length,0);
  link.world({r:1,ev:[['v',0]]});
  assert.equal(w.sent.at(-1).t,'w');
  w.bufferedAmount=0;
  t.mock.timers.tick(100);
  assert.deepEqual(positions().map(p=>p.x),[40]);
  w.bufferedAmount=16000;
  link.pos({r:1,x:41,c:41});
  link.end();
  w.bufferedAmount=0;
  t.mock.timers.tick(100);
  assert.equal(positions().length,1);
});

test('瞬間移動で生じる見かけの速度を先読みに持ち込まない',()=>{
  const send=createSender(NET), tr=createTrack(NET);
  for(let i=0;i<=8;i++){
    const m=send({pos:{x:i<8?-9:9,z:0},face:0,moving:true},.05,i*.05,1);
    tr.push(m,i*.05);
    tr.sample(i*.05,.05);
  }
  const x=tr.sample(.85,.05).x;
  assert.ok(Math.abs(x-9)<.1,'実際は9マス、予測は'+x);
});

test('回線が切れた通知の後は、開いたままに見える古い接続で待たない',async t=>{
  const {link,sockets,events,enter}=await setup(t);
  enter(); link.rtt=400;
  events.dispatchEvent(new Event('offline'));
  events.dispatchEvent(new Event('online'));
  events.dispatchEvent(new Event('pageshow'));
  assert.equal(sockets.length,2);
  assert.equal(sockets[0].readyState,3);
  sockets[1].open();sockets[1].room();
  assert.equal(link.rtt,0);
  sockets[0].room(false);
  assert.equal(link.mate().on,true);
});

test('再接続をまたいだ古い位置を新しいソケットへ流さない',async t=>{
  const {link,sockets,enter}=await setup(t);
  enter(); sockets[0].bufferedAmount=24000;
  link.pos({r:1,x:9});
  link.kick();
  sockets[1].open(); sockets[1].room();
  t.mock.timers.tick(200);
  assert.ok(!sockets[1].sent.some(m=>m.t==='p'));
});

test('停止から歩き始めた後の座標を余計に1こま待たない',()=>{
  for(const fps of [60,120]){
    const s=createSender(NET), P={pos:{x:0,z:0},moving:false,face:0};
    s(P,1/fps,0,1);P.moving=true;
    const frames=[];
    for(let i=0;i<=fps;i++){
      P.pos.x+=6/fps;
      if(s(P,1/fps,i/fps,1))frames.push(i);
    }
    assert.deepEqual(frames,Array.from({length:NET.hz+1},(_,i)=>i*fps/NET.hz));
  }
});

test('混雑が解けた直後の位置はすぐ送り、相手の切断前の保留分は捨てる',async t=>{
  const {link,sockets,enter}=await setup(t);
  enter();
  const w=sockets[0];
  w.bufferedAmount=1000;link.pos({r:1,x:1});
  w.bufferedAmount=0;link.pos({r:1,x:2});
  assert.equal(w.sent.at(-1).x,2);
  w.bufferedAmount=1000;link.pos({r:1,x:3});
  w.room(false);
  w.bufferedAmount=0;
  t.mock.timers.tick(100);
  assert.deepEqual(w.sent.filter(m=>m.t==='p').map(m=>m.x),[2]);
});

test('連続した高速移動中も毎こま送らない',()=>{
  const send=createSender(NET);
  let n=0;
  for(let i=0;i<120;i++) {
    const m=send({pos:{x:i/4,z:0},moving:true,face:0},1/120,i/120,1);
    if(m) n++;
  }
  assert.ok(n<=NET.hz+1 && n>=NET.hz);
});

test('出撃準備の変化は無視し、古い回線が残ったままの席の取り直しは再同期する',async t=>{
  const {link,sockets,enter}=await setup(t);
  enter();
  const before=link.session;
  sockets[0].room(true,false);
  assert.equal(link.session,before);
  sockets[0].room(true,false);
  assert.equal(link.session,before+1);
});

test('入室前に別の人宛ての部屋通知が届いても席とタイムアウトを保つ',async t=>{
  const {link,sockets,enter}=await setup(t);
  enter();
  const session=link.session;
  link.kick();
  const w=sockets[1];
  w.open();
  w.onmessage({data:JSON.stringify({t:'room',you:-1,seats:[{on:true},null]})});
  assert.equal(link.s.on,false);
  assert.equal(link.s.you,1);
  assert.equal(link.session,session);
  t.mock.timers.tick(NET.openWait*1000);
  assert.equal(w.readyState,3);
  t.mock.timers.tick(NET.retry[0]*1000);
  sockets[2].open();sockets[2].room();
  assert.ok(link.s.on);
});
