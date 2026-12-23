import { updateNames } from './rare.js';
import { mountMarks, hideMarks, updateMarks } from './partyMark.js';
import { returning } from './returning.js';
// 画面の 表示：上に ゲージと 3つの 世界・くずれる 側の 赤み・にげる 向き・方向の ガイド・小さな 体力・めずらしい 素材の 1行・たおれた
// 戦いの 画面を おおわない（数字や ボタンを ふやさない）
import { equipped, placeTitle } from './guideRecord.js';
import { T } from '../engine/core.js';
import { TUNE } from './data/tune.js';
import { DIMS } from './data/dims.js';
import { F, sideState } from './field.js';
import { clearEscape, updEscape } from './escapeGuide.js';
import { portalAt } from './adventure.js';
import { mountSigns, updSigns, signsMoving, clearSigns } from './signs.js';
import { ctx } from './state.js';
import { WORDS, fill } from './data/words.js';
const U = WORDS.ui;

const $ = id => document.getElementById(id);
const v3 = new T.Vector3(), hex = c => '#' + c.toString(16).padStart(6, '0');
let noteT = 0, tipT = 0, cache = {}, hadPortal = false, spTold = false;
const set = (el, k, v) => { if (cache[k] !== v) { cache[k] = v; el.textContent = v; } };

export function mountHud(onAgain) {
  const label = document.createElement('span');
  label.id = 'battleTitle'; label.className = 'guideTitle'; label.hidden = true;
  $('app').appendChild(label);
  mountSigns(); mountMarks();
  const bb = document.createElement('div'); bb.id = 'bossBar'; bb.hidden = true; bb.innerHTML = '<b></b><i><em></em></i>'; $('app').appendChild(bb);   // ボスの 名前と 細い 体力（30〜32）
  const g = $('guide'); for (let i = 0; i < 8; i++) { const s = document.createElement('i'); g.appendChild(s); }
  const pa = document.createElement('div'); pa.id = 'portalArrow'; pa.hidden = true; pa.innerHTML = `<i></i><b>${U.portalGo}</b>`; $('app').appendChild(pa);   // 帰還の 門の 向き（門が 画面の 外の とき）
}
// 下の まん中の 帯（icon：画像の URL があれば 左に）
let lastLoot = '', count = 0;
// 拠点では戦闘の時計が止まる。前の冒険の通知や拾得数を次の出撃・試し斬りに持ち越さない。
export function clearRunNotices() {
  clearSigns(); clearEscape(); hideMarks();
  noteT = tipT = count = 0; lastLoot = ''; hadPortal = false;
  const n = $('note'); n.classList.remove('on'); n.textContent = '';
  const t = $('tip'); t.hidden = true; t.textContent = ''; t.classList.remove('off', 'low');
}
export function note(text, icon, amount = 1) {
  const n = $('note');
  count = icon && noteT > 0 && lastLoot === text ? count + amount : amount;
  lastLoot = icon ? text : '';
  n.textContent = '';
  if (icon) {
    const im = document.createElement('img'); im.src = icon; im.alt = ''; n.appendChild(im);
    text = text.replace('×1', '×' + count);
  }
  n.appendChild(document.createTextNode(text)); n.classList.add('on'); noteT = 2.6;
}

export function tip(text, sec = 6) { const t = $('tip'); t.textContent = text; t.hidden = false; tipT = sec; }

const hidden = (el,off) => { if(el.hidden!==off) el.hidden=off; };
const scr = (x, y, z) => ctx.cam.project(v3.set(x, y, z));

export function updHud(dt) {
  const R = ctx.R, P = ctx.P, {w,h} = ctx.cam.v;
  // ゲージ
  set($('rollN'), 'roll', 'ROLL ' + String(R.roll).padStart(2, '0'));   // いまの ロール（30〜32 の HUD）
  // 先端はバー幅に対する移動率。ゲージが変わらない間はスタイルも更新しない。
  const amount=R.gauge.toFixed(3);
  if(cache.amount!==amount){
    cache.amount=amount;
    $('gFill').style.transform='scaleX('+amount+')';
    $('gDot').style.transform='translateX('+(R.gauge*100).toFixed(1)+'%)';
  }
  $('gauge').classList.toggle('full', R.phase !== 'hunt');
  let bag = 0; for (const k in ctx.bag) bag += ctx.bag[k];
  set($('bagN'), 'bag', fill(U.bag, { n: bag }));
  // ボス・中ボス：上に 名前と 細い 体力
  // ボスが いれば ボスを 先に・3択の あいだは たたむ（カードと かさねない）
  const live = o => o.hp > 0 && !o.fall, big = ctx.bigs && (ctx.bigs.find(o => live(o) && o.big.boss) || ctx.bigs.find(live)), bb = $('bossBar');
  hidden(bb,!big || R.phase === 'warn'); if (big) { set(bb.querySelector('b'), 'bossN', big.d.name); bb.querySelector('em').style.transform = `scaleX(${Math.max(0, big.hp / big.max).toFixed(3)})`; bb.classList.toggle('reso', !!big.big.reso); }
  // 3つの 世界：ロープで つるした 札（signs.js）
  updSigns(dt,w,h);
  updateNames(R.phase==='warn');
  const hb = $('hpb'), [hx, hy] = scr(P.pos.x, 1.75, P.pos.z);
  hidden(hb,P.down || P.hp >= P.max - .01);
  const onDoom = updEscape(dt,w,h,hx,hy,scr);
  if (!hb.hidden) { hb.style.transform = `translate(${hx.toFixed(0)}px,${(hy - 6).toFixed(0)}px)`; hb.firstChild.style.transform = `scaleX(${(P.hp / P.max).toFixed(3)})`; hb.classList.toggle('low', P.hp < P.max * .3); }
  const title=$('battleTitle');
  if(ctx.practice) placeTitle(title,equipped(),hx,hy-13,P.down || onDoom);
  else hidden(title,true);   // 冒険の 間は 出さない（12/17 しょーくん「戦闘中は 見えないから 無くして」）。試し斬りと ホームの 札だけ
  guide(w, h, P); $('stick').classList.toggle('off', P.down || R.phase === 'warn');
  // めずらしい 素材の 1行・はじめの ヒント
  if (noteT > 0 && (noteT -= dt) <= 0) $('note').classList.remove('on');
  if (!returning() && !spTold && P.spT <= 0 && !P.down && R.phase === 'hunt') { spTold = true; tip(U.tipSp, 3); }   // はじめて 必殺技が 使える とき 1回
  if (tipT > 0) { if (P.moving && tipT > 2 && !spTold) tipT = 2; if ((tipT -= dt) <= 0) $('tip').hidden = true; }
  $('tip').classList.toggle('off', R.phase === 'warn');   // 3択の カードと かさねない
  $('tip').classList.toggle('low', !bb.hidden);   // ボスの 名前と 体力が 出ている ときは その 下へ
  updateMarks(w,h,scr,R.phase==='warn',returning());
  portalArrow(w, h, P);
  // たおれた あとは 冒険の あとの 画面（main.js の endRun）
}

// 上に 出ている 物（ROLL と ゲージ・ボスの 名前・3択の カードと 説明・ヒント）の いちばん 下（矢印は この 下に 出す）
const UP = ['hud', 'bossBar', 'signs', 'tip'];
function topEdge() {
  let b = 0;
  for (const id of UP) {
    const el = $(id); if (el.hidden || (id === 'signs' && !el.classList.contains('on')) || (id === 'tip' && el.classList.contains('off'))) continue;
    b = Math.max(b, el.getBoundingClientRect().bottom);
    if (id === 'signs') for (const c of el.querySelectorAll('.sign:not(.out)')) b = Math.max(b, c.getBoundingClientRect().bottom);   // えらんで 大きく なった 札も
  }
  return b;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 帰還の 門：できた ときに 1行・画面の 外なら はしに 金の 矢印と「帰還」（札が 落ちて はずむ あいだは 出さない）
// 置ける はんい（左右の はしから m・上の 表示の 下〜下から 70）の ふちで、キャラから 門へ 向かう 線が まじわる 所。
// キャラが はんいの 外（横の 画面で 札の うら など）なら 中へ よせてから。すぐ はみ出す ときは 門に いちばん 近い ふちの 所
function portalArrow(w, h, P) {
  const p = portalAt(), el = $('portalArrow');
  if (p && !hadPortal) note(ctx.pair ? P.down ? '味方が金の輪に入ると 一緒に帰還' : 'どちらかが金の輪に入ると ふたりで帰還' : U.portalIn); hadPortal = !!p;
  if (!p || P.down || ctx.R.phase === 'warn' || ctx.R.phase === 'escape' || signsMoving()) { hidden(el,true); return; }
  const m = 30, bot = h - m - 40, top = Math.min(topEdge() + 24, bot), [x, y] = scr(p[0], .3, p[1]);
  if (x > m && x < w - m && y > top && y < bot) { hidden(el,true); return; }
  const [px, py] = scr(P.pos.x, .5, P.pos.z), cx = clamp(px, m, w - m), cy = clamp(py, top, bot), a = Math.atan2(y - cy, x - cx), dx = Math.cos(a), dy = Math.sin(a);
  let t = 1e9; if (dx > 1e-4) t = Math.min(t, (w - m - cx) / dx); if (dx < -1e-4) t = Math.min(t, (m - cx) / dx); if (dy > 1e-4) t = Math.min(t, (bot - cy) / dy); if (dy < -1e-4) t = Math.min(t, (top - cy) / dy);
  let ax = cx + dx * t, ay = cy + dy * t; if (!(t > 8)) { ax = clamp(x, m, w - m); ay = clamp(y, top, bot); }
  hidden(el,false); el.style.transform = `translate(${ax.toFixed(0)}px,${ay.toFixed(0)}px)`; el.firstChild.style.transform = `rotate(${(Math.atan2(y - ay, x - ax) * 180 / Math.PI).toFixed(1)}deg)`;
}

// 方向の ガイド：キャラから 線を のばして、画面の はしと まじわる 所に 小さな 矢印
// 8方向（TUNE.dirs 8）のときは 8つ（おしている 向きが こい）・360度の ときは おしている 向きに 1つだけ
function guide(w, h, P) {
  const g = $('guide'), eight = TUNE.dirs === 8, on = TUNE.guide && !TUNE.stick && !P.down && (eight || P.moving);
  hidden(g,!on || ctx.R.phase === 'warn' || ctx.R.phase === 'escape'); if (g.hidden) return;
  const [cx, cy] = scr(P.pos.x, .5, P.pos.z), top = $('hud').getBoundingClientRect().bottom + 10, m = 18, bot = h - m;
  for (let i = 0; i < 8; i++) {
    const el0 = g.children[i]; el0.hidden = !eight && i > 0; if (el0.hidden) continue;
    const a = eight ? i * Math.PI / 4 : P.dirA, dx = Math.cos(a), dy = Math.sin(a);
    let t = 1e9;
    if (dx > 0) t = Math.min(t, (w - m - cx) / dx); if (dx < 0) t = Math.min(t, (m - cx) / dx);
    if (dy > 0) t = Math.min(t, (bot - cy) / dy); if (dy < 0) t = Math.min(t, (top - cy) / dy);
    const el = g.children[i], x = cx + dx * t, y = cy + dy * t;
    el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) rotate(${(a * 180 / Math.PI).toFixed(1)}deg)`;
    el.classList.toggle('on', eight ? P.dirI === i : true);
  }
}

// 確かめ用（?dev=1）：こまの 速さと 数
export function devInfo(fps, n) { const d = $('devInfo'); d.hidden = false; d.textContent = `${fps}fps シード${ctx.R.base} 敵${n.foes} 落${n.drops} 粒${n.bits} 左${sideState(0)} 右${sideState(1)} ${F.W}x${F.H}`; }
