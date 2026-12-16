import { CLARITY as C } from './data/tune.js';
import { ctx } from './state.js';

// 密度と端末の描画負荷は別々に判定。閾値付近で毎こま切り替わらないようにする。
export const budget={busy:false,load:0,hold:0,orbs:0,trails:0,waves:0,warnings:0};
export function assess(dt,foes,drops,bits,level) {
  const p=ctx.P.pos;
  let count=0;
  for(const list of [foes,drops,ctx.fest?.ground||[]]) for (const o of list) {
    if(o.fall || o.hp<=0 || (o.x-p.x)**2+(o.z-p.z)**2>C.near**2) continue;
    count+=list===foes?1:.6;
  }
  budget.load=count+bits/8+(ctx.fest?.flights.length||0);
  if (ctx.lite || level>0 || budget.load>=C.crowded) budget.hold=C.hold;
  else if (budget.load<C.calm) budget.hold=Math.max(0,budget.hold-dt);
  budget.busy=budget.hold>0;
}
export function resetBudget() {
  budget.busy=false;budget.load=budget.hold=budget.orbs=budget.trails=budget.waves=budget.warnings=0;
}
