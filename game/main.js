// WORLD REROLL（仮）：つなぐ・1こまの 動き・画面合わせ・拠点 ⇔ 出撃（ctx.mode：'base' 拠点／'battle' 戦い）
import { clearNums } from './dmgNum.js';
import { budget,assess,resetBudget } from './festivalBudget.js';
import { clearFestival, festivalKill, updFestival } from './festival.js';
import { drawFestival } from './festivalView.js';
import { T, createStage, makeRnd } from '../engine/core.js';
import { createVoxBatch } from '../engine/voxbatch.js';
import { createWalkView } from './walkView.js';
import { pixelCap, createShadowTurn, createBaseTurn } from './thrift.js';
import { createCamera } from '../engine/camera.js';
import { createPace } from '../engine/pace.js';
import { mountSession } from './iosSession.js'; import { mountBrowser } from './browser.js';
import { createHold } from '../engine/hold.js';
import { motionStick, motionMeter } from './motionFrame.js';
import { mountTunePanel, isDev, sceneName } from '../engine/tunepanel.js';
import { TUNE, TUNE_UI, THRIFT, CLARITY as C, PRACTICE, GESTURE } from './data/tune.js';
import { rareLoot, clearRare } from './rare.js';
import { clearImpact, updateImpact, holdPicture } from './impact.js';
import { startDiary,visit,trophy,bindDiary } from './results.js';
import { initField, clearField, updField, F, free, sideDim } from './field.js';
import { recorded, beginGuideRun, finishGuideRun, loadGuide, recordFoe, resetGuide } from './guideRecord.js';
import { mountGuide, guideFrame } from './guide.js';
import { makeSky, updSky } from './sky.js';
import { makeBits, updBits, clearBits, bitCount } from './bits.js';
import { makePlayer, updPlayer, resetPlayer, applyLook, setDown } from './player.js';
import { mountPair } from './pairPage.js'; import { NET } from './data/net.js';
import { resumeWorld, exitSync } from './net/world.js';
import { updMate, endMate, mateOf, openWorld } from './mate.js'; import { link } from './net/link.js';
import { updRevive, waiting, clearRevive } from './revive.js';
import { makeFoes, updFoes, drawFoes, clearFoes, wave, foeCount, foes, hitFoe, spawnFoe } from './enemies.js';
import { makeDrops, updDrops, drawDrops, clearDrops, spawnDrop, drops, dropCount } from './drops.js';
import { makeCombat, updCombat, clearCombat, special } from './combat.js';
import { initRoll, updRoll, addKill, fillGauge } from './roll.js';
import { clearAdventure, updAdventure, onBigKill, portalAt } from './adventure.js';
import { rescueSlots, RESCUE } from './data/bosses.js';
import { mountHud, updHud, clearRunNotices, note, tip, devInfo } from './hud.js';
import { makeFx3d, updFx3d, clearFx3d, ring } from './fx3d.js';
import { makeFx16, updFx16, clearFx16 } from './fx16.js';
import { DIMS } from './data/dims.js';
import { BUILD_IDS } from './data/builds.js';
import { GEAR_IDS } from './data/gear.js';
import { CUSTOM_IDS, SKILL_IDS, SPECIAL_IDS } from './data/kit.js';
import { WORDS, fill } from './data/words.js';
import { soundOpt, sfx, flushKills } from './sound.js';
import { firstVisit, loadSave, save, calc, applyBuild, SAVE, pointsAll, expFor } from './build.js';
import { initProc, updProc, onKilled, dot , burnDot } from './proc.js';
import { makeSummons, updSummons, clearSummons } from './summon.js';
import { motionLevel, pauseMotion, gateOpen } from './uiMotion.js';
import { mountBase, showBase, hideBase, render as renderBase, summarize, stageInfo, arm2, cancelRescuePrompt } from './base.js';
import { setPage } from './basepages.js';
import { makeBase3d } from './base3d.js';
import { makeGrass, updGrass, clearGrass } from './grass.js';
import { mountOrb, drawOrb } from './orb.js';
import { iconURL, updLiveIcons } from './icons.js';
import { updAtelier, forgeShow } from './atelier.js';
import { warmRun } from './warm.js'; import { clearSeamBloom } from './seamBloom.js';
import { makeSeam, updSeam } from './seam.js';
import { mountPractice, openPractice, closePractice, updatePractice, drawPractice } from './practice.js';
import { KING } from './data/legend.js';
import { ctx } from './state.js';
const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search), stageEl = $('stage'), fixedScene = qs.has('scene');
if (qs.has('res')) TUNE.res = +qs.get('res');   // 確かめ用（?res=2 など）
const stage = createStage(stageEl, { sea: 0x9cc6e0, sky: 0xdde8f3, ground: 0x8c8068, hemi: 1.05, sun: 2.7, sunColor: 0xffe8c8, antialias: qs.get('aa') !== '0' });   // ?aa=0＝ふちの なめらかさ なしで 起動（重さを くらべる）
stage.seaMesh.visible = false;
// 光：日なたは あたたかく・かげは 青みに（コントラスト）・遠くは 空の 色に うすく とける（もや）
stage.scene.fog = new T.Fog(0xb4d4e8, 60, 120);
{ // 空は 上が こく 下が うすい グラデーション
  const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256);
  l.addColorStop(0, '#6fa3cf'); l.addColorStop(.55, '#a8cde5'); l.addColorStop(1, '#dce9f0'); g.fillStyle = l; g.fillRect(0, 0, 2, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; stage.scene.background = t;
}
const fwd = new T.Vector3();
let pDrawn = false;   // 一時停止中に 1回 描いたか
stage.renderer.debug.checkShaderErrors = isDev;   // ふだんは シェーダーの 記録を 読まない（はじめて 描く ときの つまりを へらす）
const cam = createCamera(stage.cam), vox = createVoxBatch(stage.scene);
const walkView = createWalkView(stage, cam);
Object.assign(ctx, { stage, scene: stage.scene, cam, stageEl, rnd: makeRnd(fixedScene ? 7 : (Date.now() % 100000) + 1), shake: 0 });
// 初回選択・ホームを先に表示。戦闘用の模型とエフェクトは表示後に分けて準備する。
// すぐ出撃／訓練に入った場合も、残りだけを同じ順番で同期的に作る。
const prep = [
  () => makeSky(ctx.rnd), makeBits, makeFoes, makeDrops, makeCombat, makePlayer,
  makeFx3d, makeFx16, makeSummons, makeGrass, makeSeam, () => fixedScene || warmRun(stage),   // さいごに シェーダーを 先に 作る（warm.js）
];
let prepared = 0;
function prepareBattle() {
  while (prepared < prep.length) prep[prepared++]();
}
function warmBattle() {
  if (prepared === prep.length) return;
  prep[prepared++]();
  if (prepared < prep.length) scheduleWarm();
}
function scheduleWarm() {
  if (window.requestIdleCallback) window.requestIdleCallback(warmBattle);
  else requestAnimationFrame(warmBattle);
}
if (fixedScene || isDev) prepareBattle();
loadSave(); loadGuide(SAVE); ctx.B = calc(); if (ctx.P) applyLook(); ctx.mode = 'base';
const base3d = makeBase3d();
let gal;
const v3 = new T.Vector3(), focus = new T.Vector3();
// あるく：下の まん中に 固定の スティック（TUNE.stick 1）か、長押し（0・キャラ → 指の 向き）
const charAt = () => cam.project(v3.set(ctx.P.pos.x, .5, ctx.P.pos.z)), tapChar = () => { if (!ctx.paused) special(); };   // 止めて いる 間は 受けない
const playable = () => ctx.mode === 'battle' && !ctx.paused && ctx.R?.phase !== 'warn';
const stick = motionStick({ stage: stageEl, el: $('stick'), charAt, onTapChar: tapChar, dirs: () => TUNE.dirs, dead: () => TUNE.dead, on: () => !!TUNE.stick && playable() });
const hold = createHold({ stage: stageEl, charAt, onTapChar: tapChar, dirs: () => TUNE.dirs, dead: () => TUNE.dead, on: () => !TUNE.stick && playable() });
ctx.hold = { vec: () => (TUNE.stick ? stick : hold).vec(), clear: () => { stick.clear(); hold.clear(); }, stick };
mountOrb($('stick'));
// たおした：ゲージ・落とし物・必殺技の 待ちを ちぢめる（必殺技から 始まった 分は ちぢめない・1回の 待ちで 待ちの TUNE.spCutMax まで）
ctx.onKill = (e, src, meta) => {
  if (ctx.practice) return;
  if (e.big?.boss) ctx.P.cheerUntil=ctx.t+GESTURE.victory;
  if (e.big?.reso && !ctx.R.kingReady) {
    ctx.R.kingReady = true;
    note('次のボス選択に星喰いの王が出現！');
  }
  ring(e.x, e.z, .25, 1.15, .3, 0xffffff, .55); addKill();
  // 倒した数は成績用の整数のまま。経験値は個体が湧いた時点の難易度で加点
  ctx.bonus += e.level.xp - 1;
  spawnDrop(e.x, e.z, e.dim, null, e.level);
  if (e.d.rareRank) rareLoot(e);
  if (e.big) onBigKill(e);   // ボス・中ボス：固有の 素材と 加点（game/adventure.js）
  if (e.d.loot) for (let k = 0; k < e.d.loot; k++) spawnDrop(e.x, e.z, e.dim, k ? 'drop' : 'rare', e.level);   // 宝箱
  const P = ctx.P; if (src !== 'sp' && src !== 'mate' && P.spT > 0 && P.spCut > 0) { const c = Math.min(TUNE.spPerKill, P.spCut, P.spT); P.spT -= c; P.spCut -= c; }
  festivalKill(e);
  trophy(e);
  if (e.k===KING && !recorded('foes',KING)) note('鍛冶屋に伝説の武器が並んだ！');
  recordFoe(e.k);
  if (src !== 'mate') onKilled(e, meta);   // mate＝ペアの 相手が たおした（素材と 経験は 2人とも・自分の「たおした」効果は 出さない）
};
ctx.onDot = dot; ctx.onBurn = burnDot;
const U = WORDS.ui;
ctx.onRare = (it, amount) => {
  ctx.P.lootUntil=ctx.t+GESTURE.smile;
  note(fill(U.rare, { n: WORDS.name[it.id] || it.name }), iconURL(it.id || 'gem', it.c), amount);
};
// ねらいの 切りかえ（近くの 敵 ⇔ ボス優先）
ctx.tgt = 'near';
const tgtShow = () => { const b = $('tgtBtn'); b.classList.toggle('boss', ctx.tgt === 'boss'); b.querySelector('b').textContent = ctx.tgt === 'boss' ? U.boss : U.nearT; };
$('tgtBtn').addEventListener('click', () => { ctx.tgt = ctx.tgt === 'boss' ? 'near' : 'boss'; tgtShow(); note(ctx.tgt === 'boss' ? U.tgtBoss : U.tgtNear); });
tgtShow();
// 出撃（もう一度）：ビルドを 計算して 体に うつす
let runN = 0, runDone = false;
function startRun(start = 0, training = 0, pair = null) {   // pair＝{ seed, seat }：ペアの 部屋から 届いた 出撃（その 1回だけに 使う）
  if (SAVE.pend && !fixedScene) { goBase('res'); return false; }   // 救済を えらぶ 前は 出撃しない（前の 素材を 消さない）
  prepareBattle();
  clearRunNotices();
  const depart = ctx.mode === 'base' && !$('base').hidden;
  if (ctx.practice) closePractice();
  if (!training) runN++;
  runDone = !!training; clearAdventure(); clearFoes(); clearDrops(); clearBits(); clearCombat(); clearFx3d(); clearFx16(); clearSummons(); clearGrass();
  clearFestival();
  resetBudget();
  if (!training) beginGuideRun();
  ctx.B = calc(); applyLook(); ctx.mode = 'battle'; hideBase(); $('app').classList.remove('inbase');
  const seed = training ? PRACTICE.seed : fixedScene ? 1 : pair ? pair.seed : 1 + Math.floor(Math.random() * 99991);   // この 冒険の シード（ペアでは ホストの シードを 2人で つかう）
  ctx.pair = !training && !!pair; ctx.pairSeat = pair ? pair.seat : 0; openWorld(); clearRevive();
  clearImpact();
  if (training) initField('home', 'home', seed, !fixedScene); else initField('grass', 'desert', seed, !fixedScene);   // 撮影の 場面は すぐ 作る
  initRoll(0, seed, start || 0);
  if (!training) startDiary(ctx.R.roll,sideDim(0),sideDim(1));
  resetPlayer(...safeStart(-1.5 + (ctx.pair && ctx.pairSeat ? NET.startGap : 0), 6)); initProc(); ctx.resultRoom = ctx.pair ? link.s.code : ''; ctx.bag = {}; ctx.kills = 0; ctx.hold.clear();
  layout(); if (!fixedScene) warmRun(stage);   // はじめて 出る 物の シェーダーを 先に 作る（warm.js）
  if (training) { openPractice(training); return; }
  if (depart) gateOpen();
  if (!fixedScene) { wave(0, 8); wave(1, 8); if (runN === 1) tip(TUNE.stick ? U.tipStick : U.tipHold, 7); }
}
// 出発点が 岩に かかる 地形では、近くの 歩ける 所へ（うずまきに 外へ さがす）
function safeStart(x, z) {
  for (let r = 0; r < 8; r += .5) for (let k = 0, n = r ? Math.round(r * 8) : 1; k < n; k++) {
    const a = k / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (free(px, pz, .34) && free(px + .6, pz, .34) && free(px, pz - .6, .34)) return [px, pz];
  }
  return [x, z];
}
const target = () => focus.set(ctx.P.pos.x, 0, ctx.P.pos.z - TUNE.camLead);
let landscape, stickRadius;
function layout() {
  pDrawn = false; const w = stageEl.clientWidth, h = stageEl.clientHeight; if (!w || !h) return;
  if (landscape !== undefined && landscape !== (w > h)) interrupt(true);
  landscape = w > h;
  stage.renderer.setSize(w, h, false);
  const top = $('hud').getBoundingClientRect().bottom;
  cam.setAngles(0, TUNE.camEl); cam.setView(w, h, Math.min(top, 80), 0);
  cam.zoomTiles(TUNE.viewTiles, 8);
  // 北端でも札と頭上の体力が重ならない位置で止める。警告開始で視点を動かさない。
  const margin = Math.min(TUNE.northMax, cam.v.ah * TUNE.northMargin);
  const north = margin / (cam.s * Math.sin(TUNE.camEl * Math.PI / 180));
  cam.setBounds(-F.W / 2 - 1.5, F.W / 2 + 1.5, -F.H / 2 - 1.5 - north, F.H / 2 + 40);
  walkView.fit();
  if (ctx.P) { cam.follow(target(), 1); walkView.align(); drawDrops(stage.cam); }
  const compact = h < 540;
  stickRadius = compact ? Math.min(TUNE.stickR, Math.round(h*.15)) : TUNE.stickR;
  const bottom = compact ? Math.min(TUNE.stickY, 18) : TUNE.stickY;
  const sk = $('stick'); sk.hidden = !TUNE.stick; sk.classList.toggle('noorb', !TUNE.stickOrb); sk.classList.toggle('noaura', !TUNE.stickAura); sk.style.setProperty('--r', stickRadius + 'px'); sk.style.setProperty('--y', bottom + 'px');
  stick.invalidate();
  $('app').style.setProperty('--sb', (TUNE.stick ? bottom + stickRadius * 2 - 10 : 22) + 'px');   // お知らせと ヒントは スティックの 上
}
// 戦いの おわり（仕様書 6.3）：帰還ポータル（ok）なら 素材を ぜんぶ 持ちかえる。たおれた・とちゅうで 終えた（lost）ときは
// 今回 じっさいに すすんだ ロール数で 救済枠（data/bosses.js の rescueSlots）→ 冒険の あとの 画面で えらぶ（SAVE.pend）。拠点に ある 物は へらさない
// スキルポイント：たおした 数＋ボスと 中ボスの 加点（どちらの おわりでも）
function finishRun(kind = 'lost') {
  if (runDone) return; runDone = true; clearRevive(); endMate();
  const ok = kind === 'ok', R = ctx.R, went = R.roll - R.start, slots = ok ? 0 : rescueSlots(went), bag = Object.assign({}, ctx.bag);
  let got = 0; if (ok) for (const k in bag) { SAVE.mats[k] = (SAVE.mats[k] || 0) + bag[k]; got += bag[k]; }
  finishGuideRun(bag, ok, went);
  SAVE.pend = !ok && slots > 0 && Object.keys(bag).length ? { bag, slots } : null;
  const p0 = pointsAll(); SAVE.exp += Math.round(ctx.kills + (ctx.bonus || 0));
  SAVE.last = summarize(ctx.REP, { roll: R.roll, got, bag: ok ? bag : {}, lost: ok ? {} : bag, pts: pointsAll() - p0, ok, slots, went });
  bindDiary(SAVE.last,ctx.REP); save();
}
ctx.onReturn = () => exitSync.start(() => { finishRun('ok'); goBase('res'); }, true);   // 帰還ポータルに 入った
ctx.onBossDown = roll => {
  const fresh = roll > (SAVE.unlock || 0);
  if (fresh) { SAVE.unlock = roll; save(); }
  note(fresh ? fill(U.rollOpen, { n: roll }) : U.bossDown);
};   // 開始難易度の 解放
// 冒険の おわり（たおれた・一時停止から 終了）→ 冒険の あとの 画面
function exitPractice() { goBase('gear'); }
function endRun() { if (ctx.practice) return exitPractice(); finishRun(); goBase('res'); }
function goBase(p) {
  clearRare();
  clearImpact();
  if (ctx.practice) closePractice(); else if (ctx.mode === 'battle') finishRun();
  clearFestival();
  if (ctx.mode === 'battle') {
    clearRunNotices(); clearGrass(); clearSeamBloom(); clearField(); clearFoes();   // 敵の 記録と 形も 次の 出撃まで 持たない
    // 次の戦闘まで前の地形の描画リストを残さない。
    stage.renderer.renderLists.dispose();
  }
  setPause(false); ctx.mode = 'base'; $('app').classList.add('inbase'); $('app').classList.remove('ingal'); $('gal').hidden = true; ctx.hold.clear(); showBase(p);
}
// 見本の ページ（ペンギンの ポーズ・敵・武器）
function openGal(p) {
  if (ctx.mode !== 'base') goBase('home');
  ctx.mode = 'gal'; hideBase(); $('app').classList.add('inbase', 'ingal'); $('gal').hidden = false; gal.open(p);
}
$('gal').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.g) gal.open(b.dataset.g); else goBase('home'); });
// 調整パネルから ビルドを かえた：戦いの とちゅうなら その場で 体に うつす
function rebuild() {
  if (ctx.mode !== 'battle') { renderBase(); return; }
  ctx.B = calc(); applyLook(); initProc(); ctx.P.spT = Math.min(ctx.P.spT, ctx.B.spCd);
}

mountBrowser(layout); mountGuide();
mountPractice(n=>startRun(0,n),exitPractice);
mountHud(startRun); mountPair(startRun);
mountBase({ greet:()=>base3d.greet(), practice:()=>startRun(0,1), onGo: startRun, react: () => base3d.react(), turn: () => base3d.turn(), onOpt: applyOpt, onPauseBack: () => pauseView('menu') });
// 設定（音・スティックの 玉）を うつす
function applyOpt(soft) {
  const o = SAVE.opt || {}; soundOpt(o); TUNE.orbA = o.oa ?? .55; ctx.lite = !!o.lite; motionLevel(ctx.lite);
  if (o.num === 0) { clearNums(); pDrawn = false; }
  if (ctx.mode === 'battle') applyLook(); if (!soft && !$('pause').hidden && pv === 'set') pauseView('set');
}
applyOpt();
// 一時停止（右上の ボタン・アプリが 裏に 回ったら 自動で）：戦闘に戻る／設定／冒険を終了（もう一度 押して 確定）
let pv = 'menu'; const QA = { q: 0 };
// 冒険を 終える 前に：今回 すすんだ 数と、いまの 救済枠・次の 枠まで（data/bosses.js の RESCUE）
function quitNote() {
  const R = ctx.R, n = R ? Math.max(0, R.roll - R.start) : 0, k = rescueSlots(n), nx = RESCUE.find(([r]) => r > n);
  return [fill(U.quitWent, { n }), fill(k ? U.quitNow : U.quitNow0, { k }), nx ? fill(U.quitNext, { m: nx[0] - n, k: nx[1] }) : '', U.quitAll].filter(Boolean).join('<br>');
}
function pauseView(v) {
  const entering = $('pause').hidden || pv !== v || v === 'menu';
  pv = v; QA.q = 0; const box = $('pbox');
  box.innerHTML = v === 'set' ? `<b class="pt">${U.menuSet}</b>${setPage(true)}`
    : `<b class="pt">${U.pause}</b><button type="button" class="gold" id="pGo">${U.resume2}</button><button type="button" class="glass" id="pSet">${U.menuSet}</button><button type="button" class="glass quit" id="pQuit">${U.quitT}</button><small id="pNote">${quitNote()}</small>`;
  if (ctx.practice && v === 'menu') { $('pQuit').textContent='装備に戻る'; $('pNote').textContent='試し斬りでは素材・経験値は増えません'; }
  if (entering) pauseMotion(box);
}
function setPause(on) {
  if (exitSync.active()) return;
  on = !!on && ctx.mode === 'battle' && !ctx.P.down; ctx.paused = on; pDrawn = false; $('pause').hidden = !on; $('pauseBtn').classList.toggle('on', on); if (on) { ctx.hold.clear(); pauseView('menu'); }
}
$('pauseBtn').addEventListener('click', () => { sfx('tap'); setPause(true); });
$('pause').addEventListener('click', e => {
  pDrawn = false;
  const id = e.target.closest('button') && e.target.closest('button').id;
  if (id === 'pGo' && !suspended()) { sfx('tap'); resumeWorld(); setPause(false); }
  else if (id === 'pSet') { sfx('tap'); pauseView('set'); }
  // 終える 確認：前の 押下から 少し あけた 2度目で 決める（連打では 決まらない・base.js の arm2）
  else if (id === 'pQuit') { if (ctx.practice) return exitPractice(); const r = arm2(QA, 'q'); if (r === 'go') endRun(); else if (r === 'arm') { sfx('warn'); const b = $('pQuit'); b.textContent = U.quitAsk; b.classList.add('arm'); } }
});
function interrupt(transient = false) {
  ctx.hold.clear();
  if (fixedScene) return;
  if (ctx.mode === 'base') cancelRescuePrompt();
  if (ctx.mode !== 'battle' || ctx.P.down) return;
  if (transient && ctx.pair && !ctx.paused && !document.hidden) return;
  if (!ctx.paused) setPause(true);
  else if (QA.q) pauseView('menu');
}
const suspended = mountSession({ interrupt, layout, canvas: stage.renderer.domElement,
  clear: () => ctx.hold.clear(), gap: () => TUNE.mashGap * 1000 });
const fb = f => () => ctx.mode === 'battle' && ctx.R ? f() : note('出撃中だけ');   // 戦いの 調整は 出撃中だけ
mountTunePanel({
  btn: $('tuneBtn'), tune: TUNE, rows: TUNE_UI, label: 'WORLD REROLL の調整', toast: s => note(s), onChange: layout,
  actions: [
    ['ゲージ 満タン', fb(fillGauge)], ['敵+50', fb(() => { wave(0, 25); wave(1, 25); })], ['敵+100', fb(() => { wave(0, 50); wave(1, 50); })],
    ['敵を 300 まで', fb(() => { const n = Math.max(0, 300 - foeCount()); wave(0, n >> 1); wave(1, n - (n >> 1)); })],
    ...BUILD_IDS.map(b => ['ビルド ' + b, () => { applyBuild(b); rebuild(); note('ビルド ' + b); }]),
    ['全部 解放', () => { for (const id of [...GEAR_IDS, ...CUSTOM_IDS, ...SKILL_IDS, ...SPECIAL_IDS]) SAVE.own[id] = 1; save(); rebuild(); }],
    ['素材 +50', () => { const A = {}; for (const k in DIMS) { const D = DIMS[k]; A[D.drop.id] = 50; A[D.rare.id] = 3; } for (const m in A) SAVE.mats[m] = (SAVE.mats[m] || 0) + A[m]; save(); rebuild(); }],   // 同じ 素材は 1回だけ
    ['ポイント たっぷり', () => { SAVE.exp = Math.max(SAVE.exp, expFor(TUNE.spMax)); save(); rebuild(); }],
    ['セーブを 消す', () => { try { localStorage.removeItem('world-reroll.save.v1'); resetGuide(); } catch (_) { } location.reload(); }],
    [WORDS.ui.home, () => goBase('home')], ['見本（ポーズ・敵・武器）', () => openGal('pose')], ['必殺技 すぐ', fb(() => { ctx.P.spT = 0; })],
    ['めずらしい 素材', fb(() => spawnDrop(ctx.P.pos.x + 1.5, ctx.P.pos.z, ctx.R.side === 0 ? 'grass' : 'desert', 'rare'))],
    ['たおれる', fb(() => setDown('hp'))], ['作りなおす', startRun],
  ],
});

function tick(dt) {
  if (exitSync.waiting(dt)) return;
  if ((!ctx.P.down || waiting()) && !ctx.practice) {   // waiting：ペアで たおれて 相手を 待つ 間も 世界は 進む（game/revive.js）
    const previous=ctx.R.roll;
    updRoll(dt);
    // 3択中も投票・再接続・引き継ぎと札の時計は進める。通常ポーズとは別。
    if (ctx.R.phase === 'warn') {
      if (ctx.fest) clearFestival();
      updMate(dt);
      if (ctx.R.redraw) { drawFoes(); ctx.R.redraw = pDrawn = false; }
      updHud(dt); return;
    }
    if (previous!==ctx.R.roll) visit(ctx.R.roll,sideDim(ctx.R.side));
  }
  assess(dt,foes,drops,bitCount(),pace.level());
  ctx.t += dt;
  updField(dt); updPlayer(dt); updMate(dt); updRevive(dt); if (ctx.mode !== 'battle' || exitSync.active()) return; updProc(dt); updFoes(dt); updCombat(dt); updSummons(dt); updGrass(dt); updSeam(); updDrops(dt); updFx3d(dt); updFx16(dt); updBits(dt); updSky(dt);
  if (ctx.practice) updatePractice(dt); else updAdventure(dt);
  if (ctx.mode !== 'battle' || exitSync.active()) return;
  if (!ctx.practice) updFestival(dt);
  flushKills();
  if (ctx.P.down && !waiting() && !runDone && ctx.P.downT > 1.8) return exitSync.start(endRun);
  walkView.follow(target(), dt);
  if (ctx.lite) ctx.shake = 0;   // エフェクト軽減（設定）：画面の ゆれ なし
  if (ctx.shake > 0) { ctx.shake = Math.max(0, ctx.shake - dt); const k = ctx.shake * .6 * (budget.busy ? C.shake : 1); walkView.align((Math.random() - .5) * k, (Math.random() - .5) * k); }
  else walkView.align();
  drawDrops(stage.cam);
  // もやは 見ている 所の 少し 奥から（カメラは 動かず 映す 範囲だけ ずれるので、見ている 所の 深さに 合わせる）
  stage.hemi.intensity = 1.05 * TUNE.expo; stage.sun.intensity = 2.7 * TUNE.expo;
  fwd.copy(stage.cam.position).negate().normalize(); const d0 = focus.dot(fwd) - stage.cam.position.dot(fwd), fg = stage.scene.fog;
  fg.near = d0 + 4 / Math.max(.05, TUNE.haze); fg.far = d0 + 4 / Math.max(.05, TUNE.haze) + 46 / Math.max(.05, TUNE.haze);
  updHud(dt);
  if (ctx.practice) drawPractice(dt);
  drawFestival();
  if (ctx.mode === 'battle') updateImpact(dt);
}

const pace = createPace(stage.renderer, { adapt: !fixedScene, max: fixedScene ? 2 : () => pixelCap(innerWidth, innerHeight), slowFps: THRIFT.slowFps, steps: THRIFT.steps }), shadowTurn = createShadowTurn(stage.renderer, fixedScene), baseTurn = createBaseTurn(fixedScene);
const meter = /^[12]$/.test(qs.get('perf')) ? motionMeter(qs.get('perf')) : null;   // はかる 札は ?perf=1・自動しんだんは ?perf=2 の ときだけ
let errN = 0, fpsN = 0, fpsT = 0, fps = 60;
// ctx.paused：確かめ用（止めて 撮る・描くのは つづける）
function frame(now) {
  requestAnimationFrame(frame);
  if (suspended()) { meter?.pause(); return; }
  if (meter && (ctx.mode !== 'battle' || ctx.paused || ctx.R.phase === 'warn')) meter.pause();
  const level = pace.level();
  const dt = pace.step(now); if (level !== pace.level()) pDrawn = false;
  if (dt < 0 || guideFrame(dt)) return;
  if (ctx.mode === 'gal') { const w = stageEl.clientWidth, h = stageEl.clientHeight; gal.view(w, h, 56, 70); gal.upd(dt); shadowTurn('gal'); stage.renderer.render(gal.scene, gal.cam); return; }
  if (ctx.mode === 'base') {   // 拠点：見本の ペンギンだけ 描く（止まって 見て いる 間は 毎秒 30回＝thrift.js の createBaseTurn）
    const w = stageEl.clientWidth, h = stageEl.clientHeight, v = stageInfo(), bd = baseTurn(dt, v.mode + '|' + v.pose + '|' + v.cy, v.pose === 'reward' || forgeShow());
    base3d.bg(w, h, v.blur); base3d.view(w, h, v.cy, v.hh, v.cw, v.mode); if (bd < 0) return; base3d.upd(bd, v.gear, v.pose); shadowTurn('base' + v.mode); stage.renderer.render(base3d.scene, base3d.cam); updLiveIcons(bd); updAtelier(bd); return;
  }
  if (ctx.paused && !fixedScene) { if (pDrawn) return; pDrawn = true; }   // 止めて いる 間は 1回 描いたら 休む（電池と 熱）
  // スティックの位置を読むのはHUD更新前。
  if (TUNE.stick && TUNE.stickOrb && ctx.R.phase !== 'warn') drawOrb(dt, stick.state(), stickRadius * TUNE.orbK, TUNE.orbA);
  const held = holdPicture();
  try { if (!ctx.paused) tick(dt); errN = 0; } catch (e) { if (!errN) console.error(e); if (++errN > 120) location.reload(); }
  if (ctx.mode !== 'battle') return;
  // 投票中の3Dは初回・同期位置の確定・レイアウトや解像度の変更時だけ描き直す。
  if (!ctx.paused) { const voting = ctx.R.phase === 'warn' && !ctx.P.down; if (voting && pDrawn) return; pDrawn = voting; }
  if (!ctx.paused && !pDrawn && !ctx.P.moving && held && holdPicture()) return;
  vox.sync(); shadowTurn('battle', ctx.paused || ctx.P.moving); stage.renderer.render(stage.scene, stage.cam);   // 歩いて いる 間は 影を 毎こま（自分の 影が おくれて ちらつかない ように）
  if (meter && !ctx.paused) meter.frame(now, ctx.P.moving, pace.ratio(), performance.now() - now);
  if (isDev) { fpsN++; if (!fpsT) { fpsT = now; fpsN = 0; } else if (now - fpsT >= 500) { fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; devInfo(fps, { foes: foeCount(), drops: dropCount(), bits: bitCount() }); } }   // 実時間で 数える（dt は 0.05秒で 切られるので、20こまより 下が 見えなかった）
}

new ResizeObserver(layout).observe(stageEl);
ctx.useBuild = b => { applyBuild(b); startRun(); };
const BASE_SCENES = { home: 'home', base: 'gear', tree: 'tree', sheet: 'gear', stats: 'gear', go: 'go', set: 'set', chg: 'chg', det: 'det', cus: 'cus', diff: 'diff', res: 'res', smith: 'shop', scholar: 'shop', jeweler: 'shop', master: 'shop', shot_home: 'home', shot_gear: 'gear' };
// 普通の起動では見本・撮影用のモジュールを取りに行かない。
async function boot() {
  let gallery, scenes;
  if (fixedScene || isDev) {
    [gallery, scenes] = await Promise.all([import('./gallery.js'), fixedScene && import('./scenes.js')]);
    gal = ctx.gal = gallery.makeGallery(stage.scene.background);
  }
  if (fixedScene && gallery.GAL_PAGES.includes(sceneName)) openGal(sceneName);
  else if (fixedScene && BASE_SCENES[sceneName]) scenes.applyScene(sceneName, null, () => goBase(BASE_SCENES[sceneName]));
  else if (fixedScene) { startRun(); scenes.applyScene(sceneName, n => { for (let i = 0; i < n; i++) tick(.05); }); }
  else if (firstVisit && !qs.has('dev')) goBase('starter');   // 開発用の通常検査は従来どおりホームから
  else goBase(SAVE.pend ? 'res' : 'home');   // 救済を えらぶ とちゅうで 閉じた ときは その 画面から
  $('loading').hidden = true; window.__boot = performance.now();
  if (isDev) { window.__ctx = ctx; window.__endRun = endRun; window.__link = link; window.__mate = mateOf; window.__base3d = base3d; window.__step = (n, dt = .05) => { for (let i = 0; i < n; i++) tick(dt); }; window.__vox = vox; window.__pace = pace; window.__dims = DIMS; ctx.foesList = foes; window.__special = special; window.__wave = wave; window.__hit = hitFoe; window.__drops = drops; window.__foe = spawnFoe; window.__sides = i => sideDim(i) + ':' + F.sides[i].seed; window.__tune = TUNE; window.__newRun = startRun; window.__goBase = goBase; window.__SAVE = SAVE; window.__applyBuild = applyBuild; ctx.portalAt = portalAt; }
  requestAnimationFrame(frame);
  if (prepared < prep.length) requestAnimationFrame(scheduleWarm);
}
boot();
