// 現在の絶対ロールで決める。開始位置との差は救済枠の判定だけに使う。
import { DIFFICULTY as D } from './data/tune.js';

export const interval = D.step;
export function unlocked(value) {
  return Number.isSafeInteger(value) && value > 0 ? value - value % interval : 0;
}
export function allowed(n, limit) {
  return n >= 0 && n === unlocked(n) && n <= unlocked(limit);
}

// 小さい敵ほど序盤の底上げを大きくする。元の倍率が追いついた敵は従来のHPのまま。
export function packHp(hp, scale) {
  const { flat, base, growth } = D.packHp;
  const floor = Math.round(flat + hp * (base + growth * (scale - 1)));
  return Math.max(hp * scale, floor);
}

export function difficulty(roll) {
  const t = Math.max(0,roll) / interval, last = D.tiers.length - 1;
  const i = Math.min(Math.floor(t),last), a = D.tiers[i], b = D.tiers[i+1];
  const f = t - i;
  const [hp,attack,materials,rare,unique,xp,guest] = a.map((v,k) => {
    if (b) return v + (b[k]-v)*f;
    const next = k < D.growth.length ? v * D.growth[k] ** f : v + D.extra[k-D.growth.length]*f;
    return Math.min(D.limits[k],next);
  });
  return { hp, attack, materials, rare, unique, xp, guest };
}
