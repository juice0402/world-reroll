// 同じ地形・同じ初期位置で、装備を持ち替えて比べる。数字は藁人形ごとに再利用。
import { T } from '../engine/core.js';
import { ctx } from './state.js';
import { spawnFoe } from './enemies.js';
import { free } from './field.js';
import { PRACTICE as P } from './data/tune.js';

const panel = () => document.getElementById('training');
export function mountPractice(restart, exit) {
  panel().addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b || !ctx.practice || ctx.paused) return;
    if (b.dataset.test === 'exit') exit();
    else restart(b.dataset.test === 'group' ? (ctx.practice.count === 1 ? 3 : 1) : ctx.practice.count);
  });
}
export function closePractice() {
  panel().querySelector('.strawHits').replaceChildren();
  ctx.practice = null;
  document.getElementById('app').classList.remove('practicing');
  panel().hidden = true;
}
export function openPractice(count) {
  const {x,z} = ctx.P.pos;
  const offsets = count === 1 ? [0] : [0,-1,1];
  const dz = [-P.distance,P.distance].find(d => offsets.every(a => free(x+a,z+d,P.radius)));
  const targets = offsets.map(dx=>{
    const e = spawnFoe('straw','home',x+dx,z+(dz ?? -P.distance),null,0,true);
    e.drop = e.y = 0; e.ry = dz>0 ? Math.PI : 0;
    return e;
  });
  const layer=panel().querySelector('.strawHits');
  const rows=new Map(targets.map(e=>[e,Array.from({length:P.floats},()=>{
    const label=document.createElement('b');
    label.hidden=true;
    layer.append(label);
    return {label,age:P.duration};
  })]));
  function hit(e,amount,crit) {
    const row=rows.get(e);
    if (!row || amount<=0) return;
    const slot=row.pop();
    row.unshift(slot);
    slot.age=0;
    slot.label.textContent=amount<.5?'<1':String(Math.round(amount));
    slot.scale=Math.min(1,P.digits/slot.label.textContent.length);
    slot.label.className=crit?'critical':'';
  }
  ctx.practice = { count, targets, elapsed:0, rows, hit };
  ctx.R.phase='practice';
  ctx.P.spT=0;
  document.getElementById('app').classList.add('practicing');
  const box=panel();
  box.hidden=false;
  box.querySelector('[data-test=group]').textContent=count===1?'3体にする':'1体にする';
  updatePractice(0);
}
export function updatePractice(dt) {
  const s=ctx.practice;
  // ノックバックや引き寄せのある構成も同じ位置で計測する。
  for (const e of s.targets) {
    e.x=e.wx; e.z=e.wz; e.kx=e.kz=0;
    e.hp=e.max;
  }
  if (s.elapsed || Object.keys(ctx.REP.dmg).length) s.elapsed+=dt;
}

// カメラ追従後に投影。連打でも新しい数字を下に置き、隣の人形と区別する。
const point=new T.Vector3();
export function drawPractice(dt) {
  const {w,h}=ctx.cam.v;
  const middle=ctx.practice.targets[0];
  const [cx]=ctx.cam.project(point.set(middle.wx,middle.d.size+P.above,middle.wz));
  for (const [e,row] of ctx.practice.rows) {
    const [x,y]=ctx.cam.project(point.set(e.wx,e.d.size+P.above,e.wz));
    // 小さい画面では両端の数字を少し外へ。的の位置や攻撃範囲は動かさない。
    const dx=e.wx-middle.wx;
    const left=dx && Math.abs(x-cx)<P.column ? cx+dx*P.column : x;
    let bottom=y;
    for (const slot of row) {
      const label=slot.label, t=slot.age/P.duration;
      if (t>=1) { label.hidden=true; continue; }
      slot.age+=dt;
      const top=Math.min(bottom,y-(ctx.lite?0:P.rise*t));
      bottom=top-P.gap;
      label.hidden=x<0 || x>w || top<0 || top>h;
      label.style.opacity=Math.min(1,(1-t)*3);
      label.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px) translate(-50%,-100%) scaleX('+slot.scale+')';
    }
  }
}
