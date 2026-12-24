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

// 拠点（ホーム・お店・装備）は、止まって 見て いる 間は V.baseFps こま/秒だけ 描く（12/24：何も して いなくても 毎秒 60回 描いて いた＝熱と 電池）。
// 画面を さわった・場面や 姿が 変わった あと V.baseBusy 秒と、宝箱の 演出（reward）の 間は 毎こま 描く。?scene= の 撮影は いつも 毎こま。V.baseFps を 0 に すると 前と 同じ
// 返す 数：描く こまなら たまった 秒・とばす こまなら -1
export function createBaseTurn(always) {
  let acc = 0, was = '', busy = 0;
  addEventListener('pointerdown', () => { busy = V.baseBusy; }, { passive: true, capture: true });
  return (dt, key, full) => {
    if (key !== was) { was = key; busy = V.baseBusy; }
    acc += dt; busy -= dt;
    if (!always && !full && V.baseFps > 0 && busy <= 0 && acc < 1 / V.baseFps - .004) return -1;
    const d = Math.min(.05, acc); acc = 0; return d;
  };
}
