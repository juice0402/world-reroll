// App Store の スクショの 場面（#shot=名前 → boot.js が ?scene=shot_名前 に 開きなおす・自動の ためしの ときだけ）
// 決まった こま数 進めて 止める＝毎回 同じ 絵。?scene= の しくみに のせる＝セーブを 読まず 書かない（build.js の MEMO）・部屋サーバーに つながない
// battle 群れとの 戦い（ふたり）／choose つぎの 世界を 3つから えらぶ／fall 片側が くずれる／boss ボス（ふたり）／home 拠点／gear 装備
// 撮る 道具：python3 tools/kobo.py --store（iPhone 440x956 と iPad 1032x1376 を ならべる）
import { makeRnd } from '../engine/core.js';
import { ctx } from './state.js';
import { TUNE } from './data/tune.js';
import { BUILDS } from './data/builds.js';
import { BOSSES } from './data/bosses.js';
import { wave, foes, clearFoes } from './enemies.js';
import { fillGauge, choose, initRoll } from './roll.js';
import { applyBuild, SAVE } from './build.js';
import { UI } from './base.js';
import { initField } from './field.js';
import { spawnBoss } from './adventure.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';

export const SHOTS = ['battle', 'choose', 'fall', 'boss', 'home', 'gear'];

// ふたりの 絵の 相手（形だけ・通信は しない）。build＝BUILDS の 名前・body＝体の 色・sw＝ふりぬきの とちゅう（0〜1）
function mate(x, z, face, build, body, sw) {
  const b = BUILDS[build], pg = buildPenguin(true);
  dress(pg, { weapon: b.weapon, armor: b.armor, acc: b.acc.slice() }, body);
  pg.g.position.set(x, 0, z); pg.g.rotation.y = face; ctx.scene.add(pg.g);
  posePenguin(pg, { t: 1.3, dt: .05, sw });
}

export function applyShot(name, step, toBase) {
  Math.random = makeRnd(20261225);   // 場面の 中の 乱数を ここから 同じ ならびに（読みこみの 間の 分は boot.js）
  SAVE.body = 'ao';
  if (toBase) {   // 拠点（home・gear）
    SAVE.mats = { leaf: 86, sand: 64, frost: 41, gleaf: 5, amber: 3 }; applyBuild('amber');
    if (name === 'gear') Object.assign(UI, { slot: 'weapon', pick: null });
    toBase(); return;
  }
  const P = ctx.P, run = sec => step(Math.round(sec / .05)), angry = () => { for (const e of foes) if (e.pk) e.pk.aggro = true; };
  const roll = n => { ctx.R.roll = n; };   // 左上の「ROLL 07」（見た目だけ）
  if (name === 'battle') {
    ctx.useBuild('mage'); P.pos.set(-3, 0, 4); wave(0, 36); wave(1, 24); angry(); run(6.5); P.spT = 0; run(.3);
    mate(P.pos.x + 2.1, P.pos.z + 1.2, 2.5, 'plain', 'pink', .55); roll(7); run(.05);
  } else if (name === 'choose') {
    ctx.useBuild('plain'); P.pos.set(3, 0, 5); wave(0, 14); wave(1, 10); run(.8); roll(4); fillGauge(); run(1.5); choose(1); run(.2);
  } else if (name === 'fall') {
    ctx.useBuild('plain'); P.pos.set(3, 0, 5); wave(0, 16); wave(1, 6); run(.6); roll(5); fillGauge(); run(.1); choose(2); run(ctx.R.warn + TUNE.escapeSec - .1 + .55);
  } else if (name === 'boss') {
    const id = 'bossGolem';
    ctx.useBuild('amber'); clearFoes(); initField('grass', BOSSES[id].dim, 1); initRoll(0, 1, 10);
    P.pos.set(-1.5, 0, 6); Object.assign(ctx.R, { phase: 'boss', pick: id, side: 1, next: 0, gauge: 1 });
    const e = spawnBoss(id, 1); e.x = 2.4; e.z = 5; P.pos.set(0, 0, 7.4); angry(); run(4.6);
    mate(P.pos.x - 1.6, P.pos.z + 1.5, 2.2, 'mage', 'pink', .4); run(.05);
  }
  ctx.paused = true;   // ここで 止める（描くのは つづく）
}
