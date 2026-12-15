// 場面（?scene=名前）：遊んで 待たなくても たしかめられる。tools/shot.py が 撮る
// start ふつう／walk スティックを 右上に たおして あるく／choose 3つから えらぶ／danger くずれる 側に いる／fall 落ちる／build 組み上がる／horde 敵 200体／staff 杖／dead たおれた
import { fillGauge, choose } from './roll.js';
import { wave } from './enemies.js';
import { setWeapon, setDown } from './player.js';
import { spawnDrop } from './drops.js';
import { ctx } from './state.js';

export function applyScene(name, step) {
  const P = ctx.P, R = ctx.R;
  const run = (sec) => step(Math.round(sec / .05));
  if (name === 'start') { wave(0, 10); wave(1, 10); run(1.2); }
  else if (name === 'choose') { P.pos.set(3, 0, 5); wave(0, 14); wave(1, 10); run(.8); fillGauge(); run(1.5); choose(1); run(.2); }
  else if (name === 'danger') { P.pos.set(-4, 0, 5); wave(0, 12); wave(1, 8); run(.6); fillGauge(); run(R.warn ? 4.6 : 4.6); }
  else if (name === 'fall') { P.pos.set(3, 0, 5); wave(0, 16); run(.6); fillGauge(); run(.1); choose(2); run(ctx.R.warn - .1 + .55); }
  else if (name === 'build') { P.pos.set(3, 0, 5); wave(0, 6); fillGauge(); run(.1); choose(0); run(ctx.R.warn + 1.8 + .9); }
  else if (name === 'walk') { wave(0, 8); wave(1, 8); ctx.hold.stick.sim(.45, -.89); run(1.4); }
  else if (name === 'horde') { wave(0, 100); wave(1, 100); run(1.5); }
  else if (name === 'staff') { setWeapon('staff'); wave(0, 18); wave(1, 18); run(2); }
  else if (name === 'drops') { for (let i = 0; i < 18; i++) spawnDrop(-1 + (i % 6) * .9 - 2, 3 + (i / 6 | 0) * .9, 'grass', i === 4 ? 'rare' : 'yes'); P.pos.set(4, 0, 8); run(1); }
  else if (name === 'dead') { wave(0, 10); run(.5); setDown('hp'); run(1.5); }
}
