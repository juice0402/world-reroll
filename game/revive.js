// ペアの ダウンと 蘇生（仕様 6.2）：片方が たおれても、相手が この 冒険に いる 間は 終わらずに 待つ（P.down の まま P.wait）
//   相手が NET.reviveRange の 中に NET.reviveSec 秒 いれば 起きる（専用の ボタンなし・はなれると へる）
//   決めるのは たおれた 本人の 端末（相手の 見えて いる 位置で 数える）＝新しい 便りは なし。相手には 位置の 便りの「たおれて いる」印で 伝わる
//   2人とも たおれた（NET.downGrace 秒）・相手が 冒険を 終えた・「あきらめる」→ いままでどおり 冒険が 終わる（main.js が P.wait で ない ダウンを 見て 終える）
//   相手が 帰還の 門に 入った → いっしょに 帰還（net/settle.js の 終わりの あいさつに「門から」の 印）
//   くずれる 側に いた 人（落ちた・たおれて いた）は、のこった 側の さかいの 近くへ 運ぶ（助けられない 場所に 取りのこさない）
// ソロと 試し斬りは 何も しない。数字は game/data/net.js・ことばは words.js の U（downWait ほか）
import { T } from '../engine/core.js';
import { ctx } from './state.js';
import { NET } from './data/net.js';
import { WORDS } from './data/words.js';
import { link } from './net/link.js';
import { M } from './mate.js';
import { exitSync } from './net/world.js';
import { free, sideOf, sideState, splitX } from './field.js';
import { ring } from './fx3d.js';
import { burst } from './bits.js';
import { sfx } from './sound.js';

const U = WORDS.ui;
let both = 0, gaveUp = false, helpT = 0, el = null, btn = null, armed = 0, shown = '';
export const waiting = () => !!ctx.P.wait;
export function giveUp() { if (ctx.P.wait) gaveUp = true; }
// たおれた しゅんかんに 決める（game/player.js の setDown）：相手が この 冒険に いれば 待つ
ctx.canWait = () => { const seat = ctx.pair && !ctx.practice && link.mate(); return !!seat && seat.run === link.cur(); };
const standing = i => sideState(i) === 'ok' || sideState(i) === 'warn';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < NET.reviveRange;

// のこった 側の、さかいに 近い 立てる 所（なければ 相手の 足もと）
function rescueSpot(P) {
  const to = 1 - P.fell, z0 = Math.max(-20, Math.min(20, P.pos.z));
  if (standing(to)) for (let r = 0; r < 14; r += .5) for (let k = 0; k < (r ? 16 : 1); k++) {
    const a = k * Math.PI / 8, z = z0 + Math.sin(a) * r, x = splitX(z) + (to ? 1.5 : -1.5) + Math.cos(a) * r;
    if (sideOf(x, z) === to && free(x, z, .35)) return [x, z];
  }
  return M.on ? [M.pos.x, M.pos.z] : null;
}
function rescue(P) {
  const p = rescueSpot(P);
  if (!p) return;
  P.pos.set(p[0], 0, p[1]); P.why = 'hp'; P.vy = 0; P.g.rotation.z = 0; P.g.visible = true; P.downT = 1;
  ring(p[0], p[1], .2, 1.8, .5, 0x9fe8ff, .8);
}
function revive(P) {
  P.down = P.wait = false; P.why = ''; P.downT = P.vy = P.reviveT = 0; P.pos.y = 0; P.g.rotation.z = 0; P.g.visible = true;
  P.hp = Math.max(1, P.max * NET.reviveHp); P.iT = NET.reviveWard; P.hurtT = 0; ctx.REP.end = null;
  ring(P.pos.x, P.pos.z, .3, 3.2, .6, 0x9fffd0, .95); burst(P.pos.x, .8, P.pos.z, 0xbfffe0, 18, 4, .13, .6); sfx('rare');
}

// 毎こま（game/main.js の tick・3択で 止まって いる 間は 呼ばれない＝蘇生も 止まる）
export function updRevive(dt) {
  const P = ctx.P;
  if (!ctx.pair || ctx.practice) { P.wait = false; return draw(null); }
  const mateDown = M.on && M.down;
  if (!P.down) {
    P.wait = gaveUp = false; P.reviveT = both = 0; P.fell = -1;
    // 助ける 側：見た目の 進みだけ（決めるのは 相手の 端末）
    helpT = mateDown ? Math.max(0, Math.min(NET.reviveSec, helpT + (near(P.pos, M.pos) ? dt : -dt * NET.reviveDrain))) : 0;
    return draw(mateDown ? { x: M.pos.x, z: M.pos.z, k: helpT / NET.reviveSec, text: helpT > 0 ? U.reviving : U.mateDown } : null);
  }
  // 相手が 帰還の 門に 入った：たおれて 待つ 人も いっしょに 帰還（12/22 しょーくん「帰還した 場合は、一緒に 帰還が いい」）
  if (P.wait && exitSync.mateHome()) { P.wait = false; ctx.REP.end = null; draw(null); return ctx.onReturn(); }
  both = mateDown ? both + dt : 0;
  const hope = ctx.canWait() && !gaveUp && both < NET.downGrace;   // canWait：相手が この 冒険に いる（点検は ここを 差しかえて「たおれたら すぐ 終える」場面を 作る）
  if (!hope) { P.wait = false; return draw(null); }
  P.wait = true; if (P.why === 'fall' && !(P.fell >= 0)) P.fell = sideOf(P.pos.x, P.pos.z);
  // 足もとの 床が くずれた（たおれて いた 側が 落ちる）→ いっしょに 落ちて、のこった 側へ
  if (P.why !== 'fall' && !standing(sideOf(P.pos.x, P.pos.z))) { P.fell = sideOf(P.pos.x, P.pos.z); P.why = 'fall'; P.vy = 0; }
  if (P.why === 'fall') { if (P.pos.y < -8) rescue(P); P.reviveT = 0; return draw({ x: P.pos.x, z: P.pos.z, k: 0, text: U.downWait, mine: true }); }
  const helped = M.on && !M.down && near(P.pos, M.pos);
  P.reviveT = Math.max(0, P.reviveT + (helped ? dt : -dt * NET.reviveDrain));
  if (P.reviveT >= NET.reviveSec) { revive(P); return draw(null); }
  draw({ x: P.pos.x, z: P.pos.z, k: P.reviveT / NET.reviveSec, text: P.reviveT > 0 ? U.reviving : U.downWait, mine: true });
}

// 画面の 札：たおれた 人の 上に 進みの 輪と ひとこと（画面の 外なら ふちに よせる）
// たおれた 本人には 画面の 下に「あきらめる」（まちがえて 押さない ように 2回・3秒 たつと もどる）
function mount() {
  el = document.createElement('div'); el.id = 'revive'; el.hidden = true; el.innerHTML = '<i></i><b></b>';
  btn = document.createElement('button'); btn.id = 'giveUp'; btn.type = 'button'; btn.hidden = true; btn.textContent = U.giveUp;
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (performance.now() < armed) return giveUp();
    armed = performance.now() + 3000; btn.textContent = U.giveUp2;
  });
  for (const k of ['pointerdown', 'touchstart']) btn.addEventListener(k, e => e.stopPropagation());
  ctx.stageEl.parentNode.append(el, btn);
}
function draw(v) {
  if (typeof document === 'undefined' || !ctx.stageEl) return;
  if (btn && btn.hidden === !!(v && v.mine)) { btn.hidden = !(v && v.mine); armed = 0; btn.textContent = U.giveUp; }
  if (btn && armed && performance.now() >= armed) { armed = 0; btn.textContent = U.giveUp; }
  if (!v) { if (el && !el.hidden) el.hidden = true; return; }
  if (!el) { mount(); btn.hidden = !v.mine; }
  const w = ctx.stageEl.clientWidth, h = ctx.stageEl.clientHeight, [sx, sy] = ctx.cam.project(point.set(v.x, 1.9, v.z));
  const x = Math.max(56, Math.min(w - 56, sx)), y = Math.max(96, Math.min(h - 150, sy));
  el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
  el.style.setProperty('--k', Math.round(Math.max(0, Math.min(1, v.k)) * 360) + 'deg');
  const key = v.text + (v.mine ? '!' : '');
  if (key !== shown) { shown = key; el.children[1].textContent = v.text; el.classList.toggle('mine', !!v.mine); }
  el.hidden = false;
}
const point = new T.Vector3();
