// node tools/pairTraffic.mjs。実際の送信口を使い、同一の入力をp14の個別送信と比較する。
import test from 'node:test';
import assert from 'node:assert/strict';
import { NET } from '../game/data/net.js';
import { LIMIT } from '../server/src/logic.js';
import { createSender, createTrack } from '../game/net/smooth.js';
import { packFoes, packHits } from '../game/net/pack.js';
import { compress, position, positionFilter, receive, transmit } from '../game/net/wire.js';

const decode = b => {
  if (typeof b === 'string') return [JSON.parse(b)];
  const parts = [];
  receive(b, p => parts.push(p));
  return parts;
};
const bytes = b => typeof b === 'string' ? Buffer.byteLength(b) : b.byteLength;
const pos = {r:1,c:1.005,x:-13.22,z:23.2,f:-2.33,vx:1.78,vz:-4.98,m:1,w:.85};
const foe = { id:1, x:1.25, z:-1.25, ry:.4, hp:1, mode:0, k:0, flags:1 };
const snap = n => packFoes({count:n,gen:1,run:1,ev:1,ack:2,gauge:.996,serial:255},
  Array.from({length:n},(_,i)=>({...foe,id:i+1,hp:i%3 ? 1 : .4, mode:i%4 ? 0 : 3, flags:i%5 ? 1 : 129})));

test('位置は時刻・向き・負の速度・ダウンを維持、丸めが必要な場合はJSONのまま',()=>{
  for (const p of [pos,{...pos,c:86400.001,r:65536,d:1,stride:true},{...pos,x:-327.68,z:327.67}]) {
    assert.deepEqual(decode(position(p)),[{t:'p',...p}]);
  }
  for (const x of [-327.69,327.68,.005,Infinity,NaN]) assert.equal(position({...pos,x}),null);
});

test('敵0〜999体と全256フラグ・全動作・HP境界がバイト単位で元に戻る',()=>{
  assert.equal(NET.batchBytes,LIMIT.passBytes);
  for (let n=0;n<=999;n++) {
    const b=snap(n), c=compress(b);
    assert.ok(c.byteLength<=b.byteLength);
    assert.deepEqual(decode(c),[b]);
  }
  for(const hp of [0,.000001,.5,.999,1]) for(let mode=0;mode<7;mode++){
    const b=packFoes({count:512},Array.from({length:512},(_,i)=>i<256?{...foe,hp,mode,k:i/255,flags:i}:foe));
    const c=compress(b);
    assert.ok(c.byteLength<b.byteLength);
    assert.deepEqual(decode(c),[b]);
    assert.deepEqual(decode(c.slice(0,-1)),[]);
  }
});

test('区切り・マルチバイト・上限付近でも順番と内容を維持。壊れた同梱は途中まで適用しない',()=>{
  const w = n => JSON.stringify({t:'w',r:1,ev:[['h',1,'界主','光'.repeat(n)]]});
  const hit=packHits({run:1,seq:1,gen:0},[{id:4,dmg:5,kx:0,kz:1}]);
  const parts=[position(pos),w(3),hit,compress(snap(400)),...Array(35).fill(w(0)),w(3990),w(4000),hit,snap(999)];
  const sent=[];
  transmit(parts,p=>sent.push(p));
  for(const p of sent) assert.ok((typeof p==='string'?p.length:p.byteLength)<=LIMIT.passBytes);
  assert.deepEqual(sent.flatMap(decode),parts.flatMap(decode));
  assert.ok(sent.length<parts.length/2);
  const b=sent[0];
  assert.deepEqual(decode(b.slice(0,-1)),[]);
  const broken=b.slice(0); new Uint8Array(broken)[3]=4;
  assert.deepEqual(decode(broken),[]);
  transmit([position(pos),'{"t":"room"}'],p=>assert.deepEqual(decode(p),[]));
});

test('等速時に続けて2便は省かない。停止・反転・攻撃・ダウン・冒険変更はそのまま通す',()=>{
  const filter=positionFilter();
  for(let i=0;i<15;i++){
    const m=filter({...pos,c:i*.05,x:i*.3,vx:6,vz:0});
    assert.equal(!!m,i===0||i%2===1);
  }
  for(const change of [{vx:-6},{f:1.55},{w:.3},{m:0},{d:1},{r:2}]){
    const f=positionFilter();
    for(let i=0;i<3;i++) assert.ok(f({...pos,c:i*.05,x:i*.3,vx:6,vz:0,...(i===2?change:{})}));
  }
});

// 位置を間引く前後の画面を同じ回線、同じ描画時計で比べる。
function trace(fps,latency,filtered) {
  const send=createSender(NET), filter=positionFilter(), track=createTrack(NET);
  const q=[], samples=[];
  let last=0, gap=0, sent=0;
  for(let i=0;i<5*fps;i++) {
    const t=i/fps,x=Math.min(t,4)*6-12;
    let m=send({pos:{x,z:0},face:1.57,moving:t<4},1/fps,t,1);
    if(m && filtered)m=filter(m);
    if(m) {
      last=Math.max(last,t+latency(i));q.push({at:last,m});sent++;
    }
    while(q.length && q[0].at<=t+1e-9) track.push(q.shift().m,t);
    const view=track.sample(t,1/fps);
    if(t>=1 && t<4) samples.push(view.x);
    if(t>=4)gap=Math.max(gap,view.x-12);
  }
  return {samples, gap,sent};
}
test('30/60/120fpsで直進・急停止。遅れが増えていないかを元の全件送信と比較',()=>{
  for(const fps of [30,60,120]) for(const delay of [()=>.04,i=>.04+(i%7)*.006,i=>i%17===0?.16:.04]){
    const a=trace(fps,delay,false),b=trace(fps,delay,true);
    // 秒速6マスの直進。先に届いた改善を後退と取り違えないよう、実際の移動時刻から表示の遅れを求める。
    const lag=xs=>xs.reduce((s,x,i)=>s+(1+i/fps)-(x+12)/6,0)*1000/xs.length;
    const speeds=b.samples.slice(1).map((x,i)=>(x-b.samples[i])*fps);
    console.log('直進',fps,a.sent,b.sent,'平均遅れms',lag(a.samples).toFixed(2),lag(b.samples).toFixed(2),'停止後の越境',b.gap.toFixed(4));
    assert.ok(b.sent<a.sent*.65 && lag(b.samples)<=lag(a.samples)+1 && b.gap<=.01);
    assert.ok(Math.min(...speeds)>5 && Math.max(...speeds)<7);
    assert.ok(b.samples.every((x,i)=>x<=6*(1+i/fps)-12));
  }
});

async function socket(t) {
  let w;
  const Real=globalThis.WebSocket;
  globalThis.WebSocket=class {
    readyState=1; sent=[]; bufferedAmount=0;
    constructor(){w=this}
    send(p){this.sent.push(p)}
    close(){this.readyState=3}
  };
  const {link}=await import('../game/net/link.js?traffic='+encodeURIComponent(t.name));
  t.after(()=>{link.leave();globalThis.WebSocket=Real});
  link.join('ABCDE');
  const room=()=>w.onmessage({data:JSON.stringify({t:'room',code:'ABCDE',you:1,run:1,phase:'run',
    seats:[{run:1,on:true,ready:false},{run:1,on:true,ready:false}]})});
  room();
  return {link,w,room,latest:()=>w};
}

test('同じこまの位置・投票・攻撃は描画内に発送。再接続後の同一座標を省かない',async t=>{
  const {link,w,room}=await socket(t);
  link.beginFrame();link.pos(pos);
  const vote={r:1,g:0,ev:[['v','grass',1,1,1]]};
  link.world(vote);
  const hits=packHits({run:1,seq:1,gen:0},[]);
  link.bin(hits);link.endFrame();
  assert.equal(w.sent.length,1);
  const got=[];
  link.onPos=link.onWorld=link.onBin=m=>got.push(m);
  w.onmessage({data:w.sent[0]});
  assert.deepEqual(got,[{...pos,s:0,t:'p'},{...vote,t:'w',s:0},hits]);
  link.world(vote);
  assert.equal(w.sent.length,2);
  const here={x:0,z:0,f:0,r:1,c:2};
  link.pos(here);link.pos({...here,c:2.25});assert.equal(w.sent.length,3);
  room();link.pos({...here,c:2.5});assert.equal(w.sent.length,4);
  link.beginFrame();
  link.world({r:1,ev:[['h',1,'界主','光'.repeat(1500)]]});
  assert.equal(link.snapBlocked(),true);
  link.endFrame();
  assert.equal(link.snapBlocked(),false);
});

// 同じ60秒の両端。初期接続とpingは含めず、袋詰め前後のゲーム通信だけを計測。
for(const pattern of ['静止','直進往復','旋回','攻撃','3択中の静止']){
  test('1部屋の送信数と本文バイト数 '+pattern,async t=>{
    const {link,w,room}=await socket(t);
    const locked=pattern.startsWith('3択'),busy=pattern==='攻撃',round=busy||pattern==='旋回';
    const enemy=snap(24);
    let old=0,total=0,data=0;
    const before=p=>{old++;total+=bytes(p)};
    for(let side=0;side<2;side++){
      room();
      const next=createSender(NET);
      for(let i=0;i<3600;i++){
        const c=i/60, straight=pattern==='直進往復';
        const P={moving:straight||round,face:round?c%6.28:straight?(c%4<2?1.57:-1.57):0,
          pos:{x:round?6*Math.cos(c):straight?6-6*Math.abs(c%4-2):0,z:round?6*Math.sin(c):0},
          swing:busy?Math.max(0,1-i%30/12):0};
        link.beginFrame();
        const p=next(P,1/60,c,1);
        if(p){before(JSON.stringify({t:'p',...p}));link.pos(p)}
        const bin=b=>{data++;before(b);link.bin(b)};
        const event=o=>{data++;before(JSON.stringify({t:'w',...o}));link.world(o)};
        if(busy && i%12===0){
          if(side)bin(packHits({run:1,seq:i/12+1,gen:1},[{id:4,dmg:12,kx:1,kz:0}]));
          event({r:1,g:1,ev:side?[['st',4,'psn',.3,1]]:[['b',0,0,0,5,1,2]]});
        }
        if(!side && i%(locked?15:6)===0)bin(enemy);
        link.endFrame();
      }
    }
    const sent=w.sent.length,size=w.sent.reduce((s,p)=>s+bytes(p),0);
    const count=w.sent.flatMap(decode).filter(p=>p.t!=='p').length;
    const percent=(a,b)=>Math.round(1000*(1-b/a))/10;
    console.log(pattern,'送信',old,sent,percent(old,sent)+'%減','本文',total,size,percent(total,size)+'%減');
    assert.equal(count,data);
    assert.ok(sent<old && size<total);
  });
}

// 歩き始めと敵の周期がずれても、急停止やダウンの通知を待たせず同梱できる。
test('異なる歩き始めと描画周期でも敵の定期便に合わせる',()=>{
  for(const fps of [30,60,120]) for(let start=1;start<fps/10;start++) {
    const send=createSender(NET);
    let prior=-1;
    for(let i=0;i<=fps+2;i++){
      const snapshot=i%(fps/10)===0, moving=i>=start&&i<=fps;
      const m=send({pos:{x:Math.max(0,i-start)*6/fps,z:0},face:1.57,moving,down:i===fps+2},1/fps,i/fps,1,snapshot);
      if((snapshot&&moving)||i===start||i>fps)assert.ok(m);
      if(moving&&m){
        if(prior>=0)assert.ok(i-prior<=Math.ceil(fps/NET.hz));
        prior=i;
      }
    }
  }
});

test('相手から届く間だけ往復測定を抑え、無受信になったら次の確認でping',async t=>{
  let clock=0;
  globalThis.location=new URL('http://127.0.0.1:8799/');
  t.after(()=>{delete globalThis.location});
  t.mock.timers.enable({apis:['setInterval','setTimeout']});
  t.mock.method(performance,'now',()=>clock);
  const {link,w}=await socket(t);
  for(let i=0;i<30;i++){
    clock+=2000;
    w.onmessage({data:position({...pos,c:clock/1000})});
    t.mock.timers.tick(2000);
    if(i===0)link.rtt=45;
  }
  assert.equal(w.sent.length,6);
  clock+=2000;t.mock.timers.tick(2000);
  assert.equal(w.sent.length,7);
  assert.ok(w.sent.every(s=>JSON.parse(s).t==='ping'));
});

test('入室時の待機を1回だけ送信。出撃直後の待機解除と未変更の装備は再送しない',async t=>{
  const {link,latest}=await socket(t);
  const look={gear:{weapon:'sword'},body:'white'};
  link.onChange=s=>link.ready(s.on);
  link.onGo=()=>link.ready(false);
  link.join('ABCDE',look);
  const peer=latest();
  peer.onopen();
  const notify=run=>peer.onmessage({data:JSON.stringify({t:'room',code:'ABCDE',you:0,run,
    phase:run?'run':'lobby',seats:[{on:true,run,ready:false,look},{on:true,run,ready:false}]})});
  notify(0);link.look(look);notify(1);
  assert.deepEqual(peer.sent.map(s=>JSON.parse(s).t),['hello','ready']);
  look.gear.weapon='wand';link.look(look);
  look.gear.weapon='sword';link.look(look);
  assert.deepEqual(peer.sent.slice(2).map(s=>JSON.parse(s).look.gear.weapon),['wand','sword']);
});

test('p19 位置便の全HP段階で26バイト、移動とダウンの情報を維持',()=>{
  const filter=positionFilter();
  for(let hp=1;hp<=31;hp++){
    const msg={c:hp/20,r:1,x:1,z:2,f:0,hp};
    assert.ok(filter(msg));
    for(const flags of [0,1,2,5]){
      const b=position({...msg,m:flags&1,d:flags&2,stride:flags&4});
      assert.equal(b.byteLength,26);
      const [got]=decode(b);
      assert.equal(got.hp,hp);
      assert.equal(!!got.m,!!(flags&1));
      assert.equal(!!got.d,!!(flags&2));
      assert.equal(!!got.stride,!!(flags&4));
    }
  }
});

test('p22 同じ便の中だけで番号を復元。連番・負の差・折り返し・間引き・欠落',()=>{
  const make=ids=>packFoes({gen:3,run:7,ev:65535,count:ids.length},
    ids.map((id,i)=>({...foe,id,x:i/3,z:-i/4,flags:i%256,mode:i%7,k:(i%8)/8,hp:i%2?.53:1})));
  for(const [ids,kind] of [
    [[254,255,256,257],7], [[65533,65534,65535],7],
    [[201,73,200,199],6], [[1,5,9,13],6],
    [[65534,65535,1,2],5], [[200,71,199,200],5]
  ]){
    const raw=make(ids),buf=compress(raw);
    assert.equal(new Uint8Array(buf)[0],kind);
    assert.deepEqual(decode(buf),[raw]);
    for(let n=0;n<buf.byteLength;n++)assert.deepEqual(decode(buf.slice(0,n)),[]);
    assert.deepEqual(decode(new Uint8Array([...new Uint8Array(buf),0]).buffer),[]);
  }
  const raw=make(Array.from({length:999},(_,i)=>i+1)), buf=compress(raw);
  assert.deepEqual(decode(buf),[raw]);
  assert.ok(buf.byteLength<raw.byteLength);
  const overflow=new Uint8Array(compress(make([5,6,7])));
  overflow[14]=overflow[15]=255;
  const underflow=new Uint8Array(compress(make([4,2,1])));
  underflow[14]=underflow[15]=0;
  for(const broken of [overflow,underflow]){
    assert.deepEqual(decode(broken.buffer),[]);
    transmit([position(pos),broken.buffer],p=>assert.deepEqual(decode(p),[]));
  }
});

test('緩い旋回の単独便だけを最大1回省き、急な変化・同梱・冒険変更を通す',()=>{
  const at=i=>({c:i*.05,x:i*.3,z:i*i*.006,f:i*.04,vx:6,vz:i*.24,m:1,r:1,hp:6});
  for(const change of [{f:1},{x:1},{vz:2},{hp:5},{w:.2},{m:0},{d:1},{r:2},null]){
    const f=positionFilter();
    assert.ok(f(at(0)));assert.ok(f(at(1)));
    assert.ok(f({...at(2),...change},!change));
  }
  const f=positionFilter();
  for(let i=0;i<18;i++)assert.equal(!!f(at(i)),i===0||i%2===1);
});

test('旋回中の予測誤差と受信側の軌道。30/60/120fps、遅延と揺れあり',()=>{
  for(const fps of [30,60,120]){
    const next=createSender(NET),filter=positionFilter(),track=createTrack(NET),q=[];
    let sent=0,total=0,prior,miss=false,max=0;
    for(let i=0;i<fps*10;i++){
      const t=i/fps, a=Math.min(t,9);
      const p=next({pos:{x:6*Math.cos(a),z:6*Math.sin(a)},moving:t<9,face:a},1/fps,t,1);
      if(p){
        total++;
        const m=filter(p);
        if(m){
          prior=m;sent++;miss=false;
          q.push({m,at:t+.04+(i%7)*.006});
        }else if(p.m){
          assert.ok(!miss);
          const dt=p.c-prior.c;
          assert.ok(Math.hypot(p.x-prior.x-(prior.vx||0)*dt,p.z-prior.z-(prior.vz||0)*dt)<=NET.turnError);
          miss=true;
        }else assert.ok(!prior.m);
      }
      while(q.length&&q[0].at<=t)track.push(q.shift().m,t);
      const v=track.sample(t,1/fps);
      if(t>1)max=Math.max(max,Math.abs(Math.hypot(v.x,v.z)-6));
      if(t>9.9)assert.ok(Math.hypot(v.x-6*Math.cos(9),v.z-6*Math.sin(9))<.02);
    }
    console.log('旋回',fps,sent,total,max);
    assert.ok(max<.04 && sent<total*.8);
  }
});
