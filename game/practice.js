// 同じ地形・同じ初期位置で、装備を持ち替えて比べる。時計は最初の命中から。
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
  ctx.practice = { count, targets, elapsed:0, wait:0 };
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
  if ((s.wait-=dt)>0) return;
  s.wait=P.step;
  const total=Object.values(ctx.REP.dmg).reduce((a,b)=>a+b,0);
  panel().querySelector('output').textContent =
    '合計 '+Math.round(total)+'　毎秒 '+Math.round(total/Math.max(1,s.elapsed))+'　'+s.elapsed.toFixed(1)+'秒';
}
