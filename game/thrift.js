// 熱と 電池の 節約（12/17・iPad mini が 戦闘で 熱く なった）：GPU の 仕事を、見た目を ほぼ 変えずに へらす
import { THRIFT as V } from './data/tune.js';

// 画の こまかさの 上限：描く 点の 数を V.pixels までに する（大きい 画面の タブレットだけ 下がる・スマホは 今まで どおり 2）
export function pixelCap(w, h, dpr = window.devicePixelRatio || 1) {
  const most = Math.min(dpr, 2), area = Math.max(1, w * h);
  return Math.max(1, Math.min(most, Math.round(Math.sqrt(V.pixels / area) * 100) / 100));
}

// 影の 絵は V.shadowEvery こまに 1回だけ 撮りなおす（影は 世界に はりつくので、撮らない こまも ずれない）。
// 場面が 変わった こま・止めて 1回だけ 描く こま・撮影の 場面は いつも 撮る
export function createShadowTurn(renderer, always) {
  renderer.shadowMap.autoUpdate = false;
  let n = 0, was = null;
  return (key, force) => {
    const fresh = always || force || key !== was || n % V.shadowEvery === 0;
    was = key; n++;
    renderer.shadowMap.needsUpdate = fresh;
  };
}
