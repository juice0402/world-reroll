import { beginLesson } from './tutorial.js';
import { returning } from './returning.js';
// ロール：撃破ゲージ → 3択（戦闘停止）→ くずれる 側の 警告（退避）→ 落ちる → 組み上がる → 新しい 波
// R.phase：hunt → warn → escape → fall → build → hunt
//   10ロールめ（roll が 9 → 10 に なる ロール）は ボスを 3つから えらぶ → build の あと boss（ゲージは とまる・ボスを たおすと すすむ）
//   ボスを たおすと すぐ 次の 3択（帰還の地が かならず 1つ・R.post）。帰還の地には 帰還ポータル（game/adventure.js）
// 安全：警告は いつも 3秒 以上（ゲージが 急に たまっても、えらぶ・にげる 時間を のこす）
// ロール番号：R.roll は 組み上がった 回数（開始難易度の ぶんから）。ボスの ロールも 1つ・ボスの あとの 3択は 次の ふつうの ロール（二重に 数えない）
import { interval } from './difficulty.js';
import { rarePick } from './data/rare.js';
import { spawnRare } from './rare.js';
import { F, walkCell, sideDim } from './field.js';
import { TUNE, RARE, LEGEND, FEST } from './data/tune.js';
import { DIMS, DIM_IDS, ADV_IDS, TREASURE_IDS, CHOICE_W } from './data/dims.js';
import { KING } from './data/legend.js';
import { BOSSES, BOSS_IDS } from './data/bosses.js';
import { warnSide, collapseSide, rebuildSide, restoreSide, sideState, sideOf } from './field.js';
import { clearFoes, fallSide, wave } from './enemies.js';
import { fallDrops } from './drops.js';
import { fallChips } from './bits.js';
import { setDown } from './player.js';
import { clearAdventure, spawnBoss, checkReso, placePortal, bossAlive, spawnChests } from './adventure.js';
import { sfx } from './sound.js';
import { dust } from './fx3d.js';
import { ctx } from './state.js';

// base：この 冒険の シード（作りかわる 世界の シードは base から 順に・同じ base なら 同じ 島が 同じ 順に 出る）・start：開始難易度の ロール
export function initRoll(first = 0, base = 1, start = 0) {
  ctx.R = { roll: start, start, gauge: 0, phase: 'hunt', next: first, side: first, t: 0, warn: TUNE.warnSec, cands: [], pick: null, base, seed: base * 1000 + 100, beep: 0, post: false, resoOn: false, bossKills: 0 };
  beginLesson(ctx.R);
}
export function addKill() { const R = ctx.R; if (R.phase === 'hunt' && !returning()) R.gauge = Math.min(1, R.gauge + TUNE.perKill * FEST.instant / 100); }
export function fillGauge() { const R = ctx.R; if (R.phase === 'hunt' && !returning()) R.gauge = 1; }
export function choose(i) {
  const R = ctx.R; if (R.phase !== 'warn' || !R.cands[i]) return;
  if (R.lesson?.choice) {
    R.lesson.choice=false;
    if (!R.lesson.special) delete R.lesson;
  }
  R.pick = R.cands[i]; sfx('pickCard'); ctx.onPick && ctx.onPick(R.pick);   // ペア：えらんだ 札を 相手へ
}
// 1まいごとに 種類（ふつう・有利・お宝）を 重みで えらぶ（すすんだ ロールで 有利と お宝が 少し ふえる・同じ 世界は 2まい 出さない）
function pickWorlds(n, taken = []) {
  const R = ctx.R, w = CHOICE_W.find(r => R.roll + 1 <= r[0]) || CHOICE_W[CHOICE_W.length - 1], out = [];
  for (let k = 0; k < n; k++) {
    const v = ctx.rnd() * (w[1] + w[2] + w[3]), pool = v < w[1] ? DIM_IDS : v < w[1] + w[2] ? ADV_IDS : TREASURE_IDS;
    const free = pool.filter(id => !out.includes(id) && !taken.includes(id)), list = free.length ? free : DIM_IDS.filter(id => !out.includes(id));
    out.push(list[ctx.rnd() * list.length | 0]);
  }
  if (R.roll+1>=RARE.first && sideDim(1-R.next)!=='garden' && ctx.rnd()<RARE.garden)
    out[Math.floor(ctx.rnd()*n)]='garden';
  return out;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ctx.rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function startWarn() {
  const R = ctx.R;
  const cands = R.post ? shuffle(['home', ...pickWorlds(2)])   // ボスの あと：帰還の地は かならず
    : (R.roll + 1) % interval === 0 ? shuffle(BOSS_IDS.slice()).slice(0, 3)   // 10ロールめ：ボスを えらぶ
      : pickWorlds(3);
  if (!R.post && BOSSES[cands[0]] && (R.kingReady || (R.roll+1)%LEGEND.period===0)) {
    cands[cands.length-1] = KING;
    R.kingReady = false;
  }
  const rares = {};
  for (const id of cands) rares[id] = rarePick(id,sideDim(1-R.next),R.roll+1,ctx.rnd);
  openWarn(R.next, Math.max(3, TUNE.warnSec), cands, rares); ctx.onRoll && ctx.onRoll('warn');
}
// 札を開く前の押しっぱなしやタップを、投票後に持ち越さない。
export function openWarn(side, warn, cands, rares, t = 0) {
  Object.assign(ctx.R, { phase: 'warn', t, side, warn, cands, rares, pick: null, mate: null, beep: 0, gauge: 1, bossDown: false });
  ctx.hold.clear(); ctx.P.moving = false;
}
// 札を確定してから退避を開始。決定した札は引き継ぎ後も抽選し直さない。
export function startEscape(pick, warn = Math.max(3, TUNE.escapeSec)) {
  const R = ctx.R;
  if (pick) R.pick = pick;
  else if (R.mate && R.mate !== R.pick && (!R.pick || ctx.rnd() < .5)) R.pick = R.mate;
  if (!R.pick) R.pick = R.cands[ctx.rnd() * R.cands.length | 0];
  Object.assign(R, { phase: 'escape', t: 0, warn, mate: null, beep: 0 });
  if (returning()) { clearFoes(); clearAdventure(); }
  warnSide(R.side, warn); ctx.onRoll?.('escape');
}
export function collapse(pick, falling) {
  const R = ctx.R, P = ctx.P;
  if (pick) R.pick = pick;
  collapseSide(R.side); fallSide(R.side, falling); fallDrops(R.side); fallChips(R.side);
  if (!P.down && sideOf(P.pos.x, P.pos.z) === R.side) {
    if (!returning()) setDown('fall');
    else landSafe(P, R.side);
  }
  Object.assign(R, { phase: 'fall', t: 0 }); ctx.shake = .45; sfx('rumble'); dust(R.side, 70); ctx.onRoll && ctx.onRoll('fall');
}

// 帰還確定後は崩落で失敗させない。残る側の最寄りの歩けるマスへ。
function landSafe(P, side) {
  let best=Infinity, x=P.pos.x, z=P.pos.z;
  for(let j=0;j<F.H;j++) for(let i=0;i<F.W;i++){
    if(!walkCell(i,j)) continue;
    const u=i+.5-F.W/2, v=j+.5-F.H/2, d=(P.pos.x-u)**2+(P.pos.z-v)**2;
    if(d<best && sideOf(u,v)!==side){ best=d; x=u; z=v; }
  }
  P.pos.set(x,0,z);
}

function startBuild() {
  const R = ctx.R;
  R.seed++;
  rebuildSide(R.side, BOSSES[R.pick]?.dim || R.pick, R.seed);
  Object.assign(R, { phase: 'build', t: 0 }); sfx('build');
  ctx.onRoll?.('build');
}

// 端末の速度差で次のロールを先取りしない。遅い側も計算側の合図で同じ床を完成させる。
// 完成後の訪問記録・帰還の門・共鳴は、両端とも次の updRoll を通す。
export function syncBuild(kind, seed) {
  const R = ctx.R;
  if (kind === 'rb' && R.phase === 'fall' && R.seed + 1 === seed) startBuild();
  else if (kind === 'rn' && R.phase === 'build' && R.seed === seed) {
    restoreSide(R.side, BOSSES[R.pick]?.dim || R.pick, seed);
  } else return false;
  return true;
}

export function updRoll(dt) {
  const R = ctx.R, G = ctx.puppet;
  if (R.lesson) {
    if (R.lesson.waves) {
      if (!ctx.hold.vec().m) return;
      const waves=R.lesson.waves;
      R.lesson.waves=null;
      for (const [side,n] of waves) wave(side,n);
    }
    if (R.phase==='warn' && R.lesson.choice) return;
  }
  R.t += dt;   // G：ペアの 写しの 側。ゲージ・3択・くずれ・組み上げ・完成は進行役の知らせで進める
  if (R.phase === 'hunt') { if (G || returning()) return; R.gauge = Math.min(1, R.gauge + dt / TUNE.gaugeSec); if (R.gauge >= 1) startWarn(); }
  else if (R.phase === 'boss') {   // ボスを たおすまで すすまない（時間では ロールしない）
    if (G) return;
    // たおした しらせ（R.bossDown・game/adventure.js の onBigKill）で すすむ。出せなかった・いなくなった ボスは 出しなおす（いないのを たおした ことに しない）
    if (R.bossDown) { R.bossDown = false; R.post = true; R.bossKills++; startWarn(); }
    else if (!bossAlive() && BOSSES[R.pick]) spawnBoss(R.pick, R.side);
  } else if (R.phase === 'warn') {
    if (R.t >= R.warn && !G) startEscape();
  } else if (R.phase === 'escape') {
    const left = R.warn - R.t;
    if (left <= 3 && Math.ceil(left) !== R.beep) { R.beep = Math.ceil(left); sfx('warn'); }
    if (left <= 0 && !G) collapse();
  } else if (R.phase === 'fall') {
    if (R.t < 1.5 && (R.crack = (R.crack || 0) - dt) <= 0) { R.crack = .05 + Math.random() * .09; sfx('crack'); }   // バラバラ
    if (!G && sideState(R.side) === 'gone') startBuild();
  } else if (R.phase === 'build') {
    if (sideState(R.side) === 'ok') {
      const boss = BOSSES[R.pick]; R.roll++;   // 新しい 側の 敵・ボス・宝箱は 新しい ロールの 強さで
      if (boss) spawnBoss(R.pick, R.side);
      else if (R.pick === 'home') placePortal(R.side);
      else { const D = DIMS[R.pick] || {}; wave(R.side, Math.round(TUNE.waveBurst * (D.burst || 1))); if (R.rares?.[R.pick]) spawnRare(R.rares[R.pick], R.side); if (D.chests) spawnChests(R.side, D.chests); }
      dust(R.side, 36);
      Object.assign(R, { phase: boss ? 'boss' : 'hunt', t: 0, gauge: boss ? 1 : 0, next: 1 - R.side, cands: [], post: false, pick: boss || returning() ? R.pick : null });
      if (!returning()) checkReso(R.side);
      ctx.onRoll?.('ready');
    }
  }
}
// 警告の のこり 秒（0〜1）
export const warnLeft = () => { const R = ctx.R; return R.phase === 'escape' ? Math.max(0, 1 - R.t / R.warn) : 0; };
