// 空：島の ずっと下を ゆっくり 流れる 雲（箱）。空の 色は main.js の 舞台
import { T, bx } from '../engine/core.js';
import { ctx } from './state.js';

const clouds = [];
export function makeSky(rnd) {
  for (let i = 0; i < 14; i++) {
    const g = new T.Group(), w = 3 + rnd() * 5, d = 2 + rnd() * 3;
    bx(g, w, .9, d, 0, 0, 0, 0xf3f6f8);
    bx(g, w * .6, .7, d * .7, w * .15, .6, -d * .1, 0xffffff);
    bx(g, w * .5, .6, d * .6, -w * .25, .2, d * .2, 0xe6edf2);
    g.position.set((rnd() - .5) * 70, -9 - rnd() * 8, (rnd() - .5) * 90);
    g.userData.v = .3 + rnd() * .5; ctx.scene.add(g); clouds.push(g);
  }
}
export function updSky(dt) {
  for (const g of clouds) { g.position.x += g.userData.v * dt; if (g.position.x > 40) g.position.x = -40; }
}
