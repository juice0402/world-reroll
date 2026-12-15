// ロール：撃破ゲージ → 上に 3つの 世界（えらぶ）＋ くずれる 側の 警告 → 落ちる → 組み上がる → 新しい 波。左右 かわりばんこ
// R.phase：hunt（ゲージを ためる）→ warn（警告・えらぶ）→ fall（落ちる）→ build（組み上がる）→ hunt
// 安全：警告は いつも 3秒 以上（ゲージが 急に たまっても、えらぶ・にげる 時間を のこす）
import { TUNE } from './data/tune.js';
import { DIM_IDS } from './data/dims.js';
import { warnSide, collapseSide, rebuildSide, sideState, sideOf } from './field.js';
import { fallSide, wave } from './enemies.js';
import { fallDrops } from './drops.js';
import { setDown } from './player.js';
import { sfx } from './sound.js';
import { dust } from './fx3d.js';
import { ctx } from './state.js';

// base：この 冒険の シード（作りかわる 世界の シードは base から 順に・同じ base なら 同じ 島が 同じ 順に 出る）
export function initRoll(first = 0, base = 1) {
  ctx.R = { roll: 0, gauge: 0, phase: 'hunt', next: first, side: first, t: 0, warn: TUNE.warnSec, cands: [], pick: null, base, seed: base * 1000 + 100, beep: 0 };
}
export function addKill() { const R = ctx.R; if (R.phase === 'hunt') R.gauge += TUNE.perKill / 100; }
export function fillGauge() { const R = ctx.R; if (R.phase === 'hunt') R.gauge = 1; }
export function choose(i) {
  const R = ctx.R; if (R.phase !== 'warn' || !R.cands[i]) return;
  R.pick = R.cands[i]; sfx('pickCard');
}

function startWarn() {
  const R = ctx.R, list = DIM_IDS.slice();
  for (let i = list.length - 1; i > 0; i--) { const j = ctx.rnd() * (i + 1) | 0; [list[i], list[j]] = [list[j], list[i]]; }
  Object.assign(R, { phase: 'warn', t: 0, side: R.next, warn: Math.max(3, TUNE.warnSec), cands: list.slice(0, 3), pick: null, beep: 0, gauge: 1 });
  warnSide(R.side, R.warn); sfx('warn');
}
function collapse() {
  const R = ctx.R, P = ctx.P;
  if (!R.pick) R.pick = R.cands[ctx.rnd() * R.cands.length | 0];
  collapseSide(R.side); fallSide(R.side); fallDrops(R.side);
  if (!P.down && sideOf(P.pos.x, P.pos.z) === R.side) setDown('fall');
  Object.assign(R, { phase: 'fall', t: 0 }); ctx.shake = .45; sfx('rumble'); dust(R.side, 70);
}

export function updRoll(dt) {
  const R = ctx.R; R.t += dt;
  if (R.phase === 'hunt') { R.gauge = Math.min(1, R.gauge + dt / TUNE.gaugeSec); if (R.gauge >= 1) startWarn(); }
  else if (R.phase === 'warn') {
    const left = R.warn - R.t;
    if (left <= 3 && Math.ceil(left) !== R.beep) { R.beep = Math.ceil(left); sfx('warn'); }
    if (left <= 0) collapse();
  } else if (R.phase === 'fall') {
    if (R.t < 1.5 && (R.crack = (R.crack || 0) - dt) <= 0) { R.crack = .05 + Math.random() * .09; sfx('crack'); }   // バラバラ
    if (sideState(R.side) === 'gone') { R.seed++; rebuildSide(R.side, R.pick, R.seed); Object.assign(R, { phase: 'build', t: 0 }); sfx('build'); }
  } else if (R.phase === 'build') {
    if (sideState(R.side) === 'ok') {
      wave(R.side, TUNE.waveBurst); dust(R.side, 36);
      Object.assign(R, { phase: 'hunt', t: 0, roll: R.roll + 1, gauge: 0, next: 1 - R.side, cands: [], pick: null });
    }
  }
}
// 警告の のこり 秒（0〜1）
export const warnLeft = () => { const R = ctx.R; return R.phase === 'warn' ? Math.max(0, 1 - R.t / R.warn) : 0; };
