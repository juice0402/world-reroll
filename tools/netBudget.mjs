// node tools/netBudget.mjs。実際の敵の詰め方と、送信口〜受信口の比較。通信先は使わない。
import assert from 'node:assert/strict';
import { NET } from '../game/data/net.js';
import { packFoes, unpackFoes } from '../game/net/pack.js';
import { compress, receive, transmit, position } from '../game/net/wire.js';
import { chunks } from '../game/net/ledger.js';
globalThis.window = {};
globalThis.addEventListener = () => {};
globalThis.document = { addEventListener };
const FO = await import('../game/net/foes.js');
const { ctx } = await import('../game/state.js');
const { foes } = await import('../game/enemies.js');
function init(n) {
  FO.resetFoes(null);
  ctx.R = {phase:'warn', t:0, warn:7, cands:['grass','sand','gold']};
  foes.length = 0;
  for (let i=0; i<n; i++) foes.push({id:i+1, k:'slime', dim:'grass', hp:100, max:100,
    x:i%17,z:-(i%21)||0,ry:0,mode:'walk',pk:{aggro:true},d:{act:'chase'},drop:0,lv:1,pow:1});
}
const next = (full=false, ev=1) => FO.hostSnap({run:1,gen:0,ev,gauge:ctx.R.t/7},full);
const ids = buf => unpackFoes(buf).list.map(e=>e.id);
for (const n of [0,1,24,100,400,999]) {
  init(n);
  let old=0, now=0;
  const ages=new Map();
  for(let i=0;i<7*NET.idleHz;i++) {
    ctx.R.t=i/NET.idleHz;
    const b=next(!i), packet=compress(b), {h,list}=unpackFoes(b);
    assert.equal(h.count,n);
    assert.equal(h.serial,i+1);
    assert.equal(h.gauge,Math.round(ctx.R.t/7*255)/255);
    if(i<2 || i===7*NET.idleHz-1)assert.equal(list.length,n);
    for(const e of list) ages.set(e.id,i);
    for(const last of ages.values()) assert.ok(i-last<NET.idleEvery);
    const former=packFoes(h,foes.map(e=>({...e,hp:1,mode:0,k:0,flags:1})));
    if(!i)assert.deepEqual(b,former);
    old+=compress(former).byteLength; now+=packet.byteLength;
    const decoded=[];receive(packet,v=>decoded.push(v));
    assert.deepEqual(decoded,[b]);
  }
  assert.ok(now<=old);
  if(n>=24)assert.ok(now<old*.45);
  console.log('7秒、敵',n,'体、本文',old,'→',now,'B');
}
// 動いている間は従来の全行を同じ精度と周期で維持。通し番号の折り返しを含む。
init(100);
ctx.R.phase='hunt';
for(let i=0;i<60*NET.foeHz;i++){
  for(const e of foes){ e.x+=.1; e.ry+=.03; }
  const header={run:1,gen:0,ev:1,gauge:0,serial:i%255+1,ack:0,count:100};
  assert.deepEqual(next(),packFoes(header,foes.map(e=>({...e,hp:1,mode:0,k:0,flags:1}))));
}
console.log('通常戦100体・60秒相当の600便一致');
init(24);next(true);next();
for(const change of [{hp:75},{x:5},{z:7},{ry:2},{frz:1},{mode:'dash',mt:1,mw:2},{mt:.4},{tell:1}]) {
  Object.assign(foes[0],change);
  assert.ok(ids(next()).includes(1));
}
assert.equal(ids(next(true)).length,24);
next();next();
assert.equal(ids(next(false,2)).length,24);
next(false,2);next(false,2);
FO.hostHits({h:{seq:1},list:[]});
const confirmed = unpackFoes(next(false,2));
assert.equal(confirmed.h.ack,1);
assert.equal(confirmed.list.length,24);
ctx.R.phase='escape';
for(let i=0;i<260;i++)assert.equal(ids(next()).length,24);
ctx.R.phase='warn';
assert.equal(ids(next()).length,24);
// 先頭を落としても次の便は独立。再送を1回落としても停止中の消去期限に間に合う。
assert.ok(2*NET.idleEvery/NET.idleHz<NET.foeGone);
const all=new Set();
for(let i=0;i<NET.idleEvery;i++)for(const id of ids(next()))all.add(id);
assert.equal(all.size,24);

let ws;
globalThis.WebSocket=class {
  readyState=1; bufferedAmount=0; sent=[];
  constructor(){ws=this}
  send(p){this.sent.push(p)}
  close(){this.readyState=3}
};
const {link}=await import('../game/net/link.js');
link.join('ABCDE');
const incoming=data=>ws.onmessage({data});
incoming(JSON.stringify({t:'room',code:'ABCDE',you:0,run:1,phase:'run',
  seats:[{run:1,on:true,ready:false},{run:1,on:true,ready:false}]}));
const q=JSON.stringify({t:'w',r:1,g:0,ev:[['q',3,0]]});
for(const n of [1,100,400,999]) {
  init(n);
  const pieces=chunks(FO.allRecs().map(e=>[1,e]),7000,32);
  const expected=pieces.map((a,i)=>({t:'w',r:1,g:0,n:3,sy:{request:3,i,of:pieces.length,
    R:i?null:{label:'復帰'.repeat(150)},kills:[],foes:a.map(e=>e[1]),loot:[]}}));
  link.onWorld=m=>{
    assert.equal(m.ev[0][0],'q');
    for(const {t,...o} of expected)link.world(o);
  };
  for(const bundled of [false,true]){
    ws.sent.length=0;
    if(bundled)transmit([position({x:1,z:0,f:0,c:1,r:1}),q],incoming);
    else incoming(q);
    const got=[];
    for(const p of ws.sent){
      if(typeof p==='string')got.push(JSON.parse(p));
      else {assert.ok(p.byteLength<=NET.batchBytes); receive(p,v=>got.push(v))}
    }
    assert.deepEqual(got,expected);
    if(n>=100)assert.ok(ws.sent.length<expected.length);
    if(!bundled)console.log('復帰',n,'体、送信',expected.length,'→',ws.sent.length);
  }
}
ws.sent.length=0;
link.world({r:1,g:0,ev:[['v','grass',1,1,1]]});
assert.equal(ws.sent.length,1);
link.leave();
