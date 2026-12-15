// WORLD REROLL（仮）：つなぐ・1こまの 動き・画面合わせ
import { T, createStage, makeRnd } from '../engine/core.js';
import { createVoxBatch } from '../engine/voxbatch.js';
import { createCamera } from '../engine/camera.js';
import { createPace } from '../engine/pace.js';
import { createHold } from '../engine/hold.js';
import { createStick } from '../engine/stick.js';
import { mountTunePanel, isDev, sceneName } from '../engine/tunepanel.js';
import { TUNE, TUNE_UI } from './data/tune.js';
import { initField, updField, F } from './field.js';
import { makeSky, updSky } from './sky.js';
import { makeBits, updBits, clearBits, bitCount } from './bits.js';
import { makePlayer, updPlayer, resetPlayer, setWeapon, setDown } from './player.js';
import { makeFoes, updFoes, clearFoes, wave, foeCount, foes } from './enemies.js';
import { makeDrops, updDrops, clearDrops, spawnDrop, dropCount } from './drops.js';
import { makeCombat, updCombat, clearCombat, special } from './combat.js';
import { initRoll, updRoll, addKill, fillGauge } from './roll.js';
import { mountHud, updHud, note, tip, devInfo } from './hud.js';
import { applyScene } from './scenes.js';
import { makeFx3d, updFx3d, clearFx3d, ring } from './fx3d.js';
import { DIMS } from './data/dims.js';
import { ctx } from './state.js';

const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search), stageEl = $('stage'), fixedScene = qs.has('scene');
if (qs.has('res')) TUNE.res = +qs.get('res');   // 確かめ用（?res=2 など）
const stage = createStage(stageEl, { sea: 0x9cc6e0, sky: 0xdde8f3, ground: 0x8c8068, hemi: 1.05, sun: 2.7, sunColor: 0xffe8c8 });
stage.seaMesh.visible = false; stage.shadowBox(24);
// 光：日なたは あたたかく・かげは 青みに（コントラスト）・遠くは 空の 色に うすく とける（もや）
stage.scene.fog = new T.Fog(0xb4d4e8, 60, 120);
{ // 空は 上が こく 下が うすい グラデーション
  const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256);
  l.addColorStop(0, '#6fa3cf'); l.addColorStop(.55, '#a8cde5'); l.addColorStop(1, '#dce9f0'); g.fillStyle = l; g.fillRect(0, 0, 2, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; stage.scene.background = t;
}
const fwd = new T.Vector3();
const cam = createCamera(stage.cam), vox = createVoxBatch(stage.scene);
Object.assign(ctx, { stage, scene: stage.scene, cam, stageEl, rnd: makeRnd(fixedScene ? 7 : (Date.now() % 100000) + 1), shake: 0 });

makeSky(ctx.rnd); makeBits(); makeFoes(); makeDrops(); makeCombat(); makePlayer(); makeFx3d();
const v3 = new T.Vector3(), focus = new T.Vector3();
// あるく：下の まん中に 固定の スティック（TUNE.stick 1）か、長押し（0・キャラ → 指の 向き）
const charAt = () => cam.project(v3.set(ctx.P.pos.x, .5, ctx.P.pos.z)), tapChar = () => special();
const stick = createStick({ stage: stageEl, el: $('stick'), charAt, onTapChar: tapChar, dirs: () => TUNE.dirs, dead: () => TUNE.dead, on: () => !!TUNE.stick });
const hold = createHold({ stage: stageEl, charAt, onTapChar: tapChar, dirs: () => TUNE.dirs, dead: () => TUNE.dead, on: () => !TUNE.stick });
ctx.hold = { vec: () => (TUNE.stick ? stick : hold).vec(), clear: () => { stick.clear(); hold.clear(); }, stick };
ctx.onKill = (e, src) => { ring(e.x, e.z, .25, 1.15, .3, 0xffffff, .55); addKill(); spawnDrop(e.x, e.z, e.dim); if (src !== 'sp') ctx.P.spT = Math.max(0, ctx.P.spT - TUNE.spPerKill); };
ctx.onRare = it => note(`${it.name} ×1 獲得`);

// はじめから（もう一度）
let runN = 0;
function newRun() {
  runN++; clearFoes(); clearDrops(); clearBits(); clearCombat(); clearFx3d();
  const seed = fixedScene ? 1 : 1 + Math.floor(Math.random() * 99991);   // この 冒険の シード（ペアでは ホストの シードを 2人で つかう）
  initField('grass', 'desert', seed);
  initRoll(0, seed); resetPlayer(-1.5, 6); ctx.bag = {}; ctx.kills = 0; ctx.hold.clear();
  layout(); cam.follow(target(), 1);
}
const target = () => focus.set(ctx.P.pos.x, 0, ctx.P.pos.z - TUNE.camLead);

function layout() {
  const w = stageEl.clientWidth, h = stageEl.clientHeight; stage.renderer.setSize(w, h, false);
  const top = $('hud').getBoundingClientRect().bottom;
  cam.setAngles(0, TUNE.camEl); cam.setView(w, h, Math.min(top, 80), 0);
  cam.setBounds(-F.W / 2 - 1.5, F.W / 2 + 1.5, -F.H / 2 - 1.5, F.H / 2 + 3);
  cam.zoomTiles(TUNE.viewTiles, 8); if (ctx.P) cam.follow(target(), 1);
  const sk = $('stick'); sk.hidden = !TUNE.stick; sk.classList.toggle('ring', !!TUNE.stickShow); sk.style.setProperty('--r', TUNE.stickR + 'px'); sk.style.setProperty('--y', TUNE.stickY + 'px');
  $('app').style.setProperty('--sb', (TUNE.stick ? TUNE.stickY + TUNE.stickR * 2 - 10 : 22) + 'px');   // お知らせと ヒントは スティックの 上
}

mountHud(newRun);
mountTunePanel({
  btn: $('tuneBtn'), tune: TUNE, rows: TUNE_UI, label: 'WORLD REROLL の調整', toast: s => note(s), onChange: layout,
  actions: [
    ['ゲージ 満タン', fillGauge], ['敵+50', () => { wave(0, 25); wave(1, 25); }], ['敵+100', () => { wave(0, 50); wave(1, 50); }],
    ['敵を 300 まで', () => { const n = Math.max(0, 300 - foeCount()); wave(0, n >> 1); wave(1, n - (n >> 1)); }],
    ['剣 ⇔ 杖', () => setWeapon(ctx.P.weapon === 'sword' ? 'staff' : 'sword')], ['必殺技 すぐ', () => { ctx.P.spT = 0; }],
    ['めずらしい 素材', () => spawnDrop(ctx.P.pos.x + 1.5, ctx.P.pos.z, ctx.R.side === 0 ? 'grass' : 'desert', 'rare')],
    ['たおれる', () => setDown('hp')], ['作りなおす', newRun],
  ],
});

// 1こま
function tick(dt) {
  ctx.t += dt;
  if (!ctx.P.down) updRoll(dt);
  updField(dt); updPlayer(dt); updFoes(dt); updCombat(dt); updDrops(dt); updFx3d(dt); updBits(dt); updSky(dt);
  cam.follow(target(), Math.min(1, dt * TUNE.camK));
  if (ctx.shake > 0) { ctx.shake = Math.max(0, ctx.shake - dt); const k = ctx.shake * .6; cam.frust(cam.cx + (Math.random() - .5) * k, cam.cy + (Math.random() - .5) * k); }
  const f = ctx.P.pos;   // 影は 主人公の まわり
  stage.sun.position.set(f.x - 7, 16, f.z + 9); stage.sun.target.position.set(f.x, 0, f.z);
  // もやは 見ている 所の 少し 奥から（カメラは 動かず 映す 範囲だけ ずれるので、見ている 所の 深さに 合わせる）
  stage.hemi.intensity = 1.05 * TUNE.expo; stage.sun.intensity = 2.7 * TUNE.expo;
  fwd.copy(stage.cam.position).negate().normalize(); const d0 = focus.clone().sub(stage.cam.position).dot(fwd), fg = stage.scene.fog;
  fg.near = d0 + 4 / Math.max(.05, TUNE.haze); fg.far = d0 + 4 / Math.max(.05, TUNE.haze) + 46 / Math.max(.05, TUNE.haze);
  updHud(dt);
}

const pace = createPace(stage.renderer, { adapt: !fixedScene });
let errN = 0, fpsN = 0, fpsT = 0, fps = 60;
// ctx.paused：確かめ用（止めて 撮る・描くのは つづける）
function frame(now) {
  requestAnimationFrame(frame);
  const dt = pace.step(now); if (dt < 0) return;
  try { if (!ctx.paused) tick(dt); errN = 0; } catch (e) { if (!errN) console.error(e); if (++errN > 120) location.reload(); }
  vox.sync(); stage.renderer.render(stage.scene, stage.cam);
  if (isDev) { fpsN++; fpsT += dt; if (fpsT >= .5) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; devInfo(fps, { foes: foeCount(), drops: dropCount(), bits: bitCount() }); } }
}

new ResizeObserver(layout).observe(stageEl);
newRun();
if (fixedScene) applyScene(sceneName, n => { for (let i = 0; i < n; i++) tick(.05); });
else { wave(0, 8); wave(1, 8); tip(TUNE.stick ? '下の まん中を おして あるく ・ ペンギンを タップで 必殺技' : '画面を 長おしで あるく ・ ペンギンを タップで 必殺技', 7); }
$('loading').hidden = true; window.__boot = performance.now();
if (isDev) { window.__ctx = ctx; window.__step = (n, dt = .05) => { for (let i = 0; i < n; i++) tick(dt); }; window.__vox = vox; window.__pace = pace; window.__dims = DIMS; ctx.foesList = foes; window.__special = special; window.__wave = wave; window.__tune = TUNE; window.__newRun = newRun; }
requestAnimationFrame(frame);
