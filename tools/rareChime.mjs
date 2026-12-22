// node tools/rareChime.mjs。仮の時計で登場音の間隔、設定変更、通信復帰を検査。
import assert from 'node:assert/strict';
globalThis.window={};
globalThis.addEventListener=()=>{};
globalThis.document={addEventListener,hidden:false};
const {audio,soundOpt}=await import('../game/sound.js');
const {reveal,clearShow}=await import('../game/rareShow.js');
const {BGM}=await import('../game/data/bgm.js');
let now=0,job,volume,enabled=true,accept=true;
const played=[];
globalThis.performance={now:()=>now};
globalThis.setTimeout=(fn,delay)=>job={fn,time:now+delay};
globalThis.clearTimeout=()=>{job=null};
Object.assign(audio,{
  tone(key,n){if(accept)played.push([now,n.f]);return accept;},
  setVol(m,s){volume=[m,s];},
  isOn:()=>enabled,setOn:v=>enabled=v,
  music:()=>assert.fail('通常曲の変更'),warm:()=>assert.fail('追加読み込み')
});
function advance(duration){
  const end=now+duration;
  while(job && job.time<=end){now=job.time;job.fn();}
  now=end;
}
const foe=(lv,k='lantern')=>({lv,k,d:{rareRank:3}});
soundOpt({bgm:.7,se:.6});
reveal(foe(5));
assert.ok(volume[0]<.7*BGM.gain);
advance(650);reveal(foe(5));reveal(foe(6));
soundOpt({bgm:.3,se:.4});
advance(3000);
assert.deepEqual(volume,[.3*BGM.gain,.4]);
assert.equal(played.length,8);
assert.ok(played[7][0]>=2030 && played[7][0]<2040);
reveal(foe(5));assert.equal(played.length,8);
clearShow();reveal(foe(5));assert.equal(played.length,9);
reveal({big:{boss:true},d:{}});
assert.equal(job,null);assert.equal(volume[0],.3*BGM.gain);
clearShow();
soundOpt({se:0});reveal(foe(7));assert.equal(played.length,9);
soundOpt({snd:0});reveal(foe(8));assert.equal(played.length,9);
soundOpt({bgm:.9});accept=false;reveal(foe(9));assert.equal(volume[0],.9*BGM.gain);
accept=true;reveal(foe(10));now+=1550;job.fn();
assert.equal(played.length,11);
clearShow();assert.equal(job,null);assert.equal(volume[0],.9*BGM.gain);
console.log('希少種8音・音量復帰・重複抑止・ボス優先・無音・遅延・終了 OK');
