// 操作中は固定のスティックと舞台の位置を使い回す。タッチの座標変換・
// 方向・デッドゾーン・複数の指の扱いは共通のスティックに任せる。
import { createStick } from '../engine/stick.js';
import { THRIFT } from './data/tune.js';
import { perfLab } from './perfLab.js';

export function motionStick({stage,el,...options}) {
  let area, circle;
  const invalidate=()=>{area=circle=null;};
  stage.addEventListener('pointerdown',invalidate,true);
  window.addEventListener('scroll',invalidate,{passive:true});
  window.visualViewport?.addEventListener('scroll',invalidate,{passive:true});
  const stick=createStick({
    ...options,
    stage:{
      addEventListener:stage.addEventListener.bind(stage),
      setPointerCapture:id=>stage.setPointerCapture(id),
      getBoundingClientRect:()=>area ??= stage.getBoundingClientRect(),
    },
    el:{
      firstElementChild:el.firstElementChild, style:el.style, classList:el.classList,
      getBoundingClientRect:()=>circle ??= el.getBoundingClientRect(),
    },
  });
  return Object.assign(stick,{invalidate});
}

// ?perf=1 の試プレだけ。連続して描いた戦闘のこま間隔を、移動・静止別に計測。
// dt は上限で切られているため使わない。記録は端末のメモリだけ。
// mode '2' は 自動しんだん（perfLab.js）
export function motionMeter(mode) {
  if(mode==='2')return perfLab();
  const el=document.createElement('div');
  el.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 6px);pointer-events:none;white-space:pre;background:#132337d9;color:white;padding:4px 7px;border-radius:6px;font:11px/1.45 monospace;z-index:30';
  document.body.append(el);
  const groups=[[],[]];
  let last,was,next=0,cpu=0;
  function pause() { last=undefined;if(!el.hidden)el.hidden=true; }
  function line(name,samples) {
    if(!samples.length)return name+'  —';
    const ms=samples.slice().sort((a,b)=>a-b);
    const p95=ms[Math.ceil(ms.length*.95)-1];
    return name+'  '+Math.round(1000*ms.length/ms.reduce((a,b)=>a+b,0))+'fps  p95 '+Math.round(p95)+'ms  最大 '+Math.round(ms[ms.length-1])+'ms';
  }
  // work：rAF が 呼ばれてから 描く 指示を 出しおわる までの ms（CPU の 仕事。GPU の 時間は 入らない）
  function frame(now,moving,ratio,work=0) {
    cpu+=(work-cpu)*.05;
    const i=moving?1:0;
    if(last!==undefined && was===i && now>last) {
      const group=groups[i];
      group.push(now-last);
      if(group.length>THRIFT.samples)group.shift();
    }
    was=i; last=now;
    if(!el.hidden && now<next)return;
    next=now+THRIFT.reportMs;
    el.textContent=line('移動',groups[1])+'\n'+line('静止',groups[0])+'  ×'+ratio+'  CPU '+cpu.toFixed(1)+'ms';
    el.hidden=false;
  }
  pause();
  return {pause,frame};
}
