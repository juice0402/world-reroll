// フィールド：左右 2つの 世界（side 0＝左・1＝右）。地面と かざりの 箱を 片側ごとに InstancedMesh 1つで 描く
// 片側の ようす state：ok（あそべる）→ warn（くずれる 警告・まだ 歩ける）→ fall（落ちる・もう 歩けない）→ gone（ない）→ build（組み上がる）→ ok
// 床の 当たり（歩けるか）は 箱の 動きと べつ（演出の 箱は 落ちても、当たりは state で すぐ 決まる）
import { T, BOX, bounce, makeRnd } from '../engine/core.js';
import { TUNE, THRIFT, ESCAPE } from './data/tune.js';
import { buildSide } from './terrain.js';
import { makeGround, stepGround, dropGround } from './ground.js';
import { ctx } from './state.js';

const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
const C = new T.Color(), WARN = new T.Color(ESCAPE.red), CRACK = new T.Color(ESCAPE.fissure);
const MAT = new T.MeshLambertMaterial({ color: 0xffffff });   // 地面は 画面の 大半：つやの 計算の ない 軽い 材料（熱を へらす）
const NB = 10;   // 箱 1つの 数字：x y z はば 高さ おく 回り 層 列（中心からの 近さ 0〜1） 乱数
export const F = { W: 32, H: 48, hw: 16, res: 3, sides: [null, null], split: new Int16Array(48).fill(16) };

// 左右の さかい：行ごとの 列（ここより 左が 左側）。まっすぐに しない・まん中から TUNE.seam マスまで ずれる・2行は 続く
function makeSplit(seed) {
  const r = makeRnd(seed * 13 + 5), a = Math.max(0, TUNE.seam | 0), sp = new Int16Array(F.H);
  let off = 0;
  for (let z = 0; z < F.H; z++) {
    if (z % 2 === 0 && r() < .6) off += (r() < .5 + off * .12 ? -1 : 1);
    off = Math.max(-a, Math.min(a, off)); sp[z] = F.hw + off;
  }
  return sp;
}

// 片側を 作る（並びは terrain.js）
// warm.js：地面の 箱（動く ときの 形）と 同じ 作りの 小さな 物。フィールドが できる 前に シェーダーだけ 先に 作る
let proxy = null;
export function warmField() {
  if (!proxy) { proxy = new T.InstancedMesh(BOX, MAT, 1); proxy.castShadow = proxy.receiveShadow = true; proxy.setColorAt(0, C); }
  return proxy;
}
function makeSide(i, dim, seed) {
  const { blocked, B, feats } = buildSide(i, dim, seed, F.W, F.H, F.split, F.res);
  const n = B.length / 11, a = new Float32Array(n * NB), col = new Float32Array(n * 3);
  for (let j = 0; j < n; j++) {
    for (let q = 0; q < NB; q++) a[j * NB + q] = B[j * 11 + q];
    C.setHex(B[j * 11 + 10]); if (B[j * 11 + 7] > 0) C.multiplyScalar(.95 + B[j * 11 + 9] * .1);   // 1つずつ ほんの 少し 明るさを ずらす
    col[j * 3] = C.r; col[j * 3 + 1] = C.g; col[j * 3 + 2] = C.b;
  }
  const im = new T.InstancedMesh(BOX, MAT, n);
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  if (n) { im.setColorAt(0, C); im.instanceColor.array.set(col); }
  ctx.scene.add(im);
  const G = makeGround(a, col, n, NB, 1 / F.res, F.W, F.H);   // 止まっている ときの 形（ground.js・組み上がる あいだに 少しずつ 作る）
  return { i, dim, seed, blocked, feats, a, col, n, im, G, st: null, state: 'ok', t: 0, warnSec: 1, shook: false };
}

function setM(s, j, dy, rx, rz, k, dx = 0, dz = 0) {
  const a = s.a, o = j * NB;
  // 正面を向いた箱は拡縮と平行移動だけ。静止・組み上がり中の三角関数を省く。
  if (!rx && !rz && !a[o + 6]) {
    M.makeScale(a[o + 3] * k, a[o + 4] * k, a[o + 5] * k);
    M.setPosition(a[o] + dx, a[o + 1] + dy, a[o + 2] + dz);
    s.im.setMatrixAt(j, M); return;
  }
  E.set(rx, a[o + 6], rz); Q.setFromEuler(E); P.set(a[o] + dx, a[o + 1] + dy, a[o + 2] + dz); S.set(a[o + 3] * k, a[o + 4] * k, a[o + 5] * k);
  M.compose(P, Q, S); s.im.setMatrixAt(j, M);
}
function rest(s) { for (let j = 0; j < s.n; j++) setM(s, j, 0, 0, 0, 1); s.im.instanceMatrix.needsUpdate = true; }
function paint(s) { s.im.instanceColor.array.set(s.col); s.im.instanceColor.needsUpdate = true; }
function drop(s) { if (!s) return; ctx.scene.remove(s.im); s.im.dispose(); dropGround(s.st); }
// 止まっている ときは まとめた 形（かくれる 面なし・帯ごと）・動く ときは 1つずつ 動く InstancedMesh
function finishGround(s, ms) {
  const g = stepGround(s.G, ms);
  if (!g) return;
  s.G = null;   // 隣接検索用の表は完成後に不要。崩落時は im と a を使う。
  s.st = g; g.visible = false; ctx.scene.add(g);
}
function still(s, on) {
  if (on && !s.st) finishGround(s, Infinity);
  if (s.st) s.st.visible = on; s.im.visible = !on;
}

// 帰還・訓練終了時に、左右の地形と途中まで組んだ作業領域を手放す。
export function clearField() {
  for (let i = 0; i < F.sides.length; i++) {
    drop(F.sides[i]); F.sides[i] = null;
  }
}

// 両側を 作りなおす（はじめ・もう一度）
// lazy：出撃の ときは 箱の まま 見せて、まとめた 形は こまを またいで 作る（出撃を 押した しゅんかんの 止まりを へらす）
export function initField(dimL, dimR, seed = 1, lazy = false) {
  clearField();
  F.W = TUNE.fieldW; F.H = TUNE.fieldH; F.hw = F.W / 2; F.split = makeSplit(seed);
  F.res = Math.max(1, (ctx.lite ? Math.min(2, TUNE.res) : TUNE.res) | 0);   // エフェクト軽減の ときは こまかさ 2（冒険の はじめに 決めて、とちゅうの 作りかえも 同じ）
  F.sides = [makeSide(0, dimL, seed * 7 + 1), makeSide(1, dimR, seed * 7 + 2)];
  for (const s of F.sides) { rest(s); if (lazy) s.lazy = true; else still(s, true); }
}

// 地表の箱ごとに亀裂が届く順番を一度だけ記録する。戦闘・投票の乱数は進めない。
// マスをまたいで枝分かれさせ、曲がった境界や島の外はその側に実在する箱だけで切る。
function fissures(s) {
  const r = F.res, w = F.W*r, h = F.H*r, pitch = ESCAPE.pitch*r;
  const grid = new Uint8Array(w*h), rnd = makeRnd(s.seed), order = new Uint8Array(s.n);
  function branch(x,z,dx,dz,len,delay) {
    for (let p=0; p<len && x>=0 && z>=0 && x<w && z<h; p++) {
      const index = x+z*w, start = 1+Math.floor(254*(delay+(1-delay)*p/len));
      if (!grid[index] || grid[index]>start) grid[index]=start;
      if (rnd()<.63) x+=dx; else z+=dz;
      if (rnd()<.19) dz=-dz;
    }
  }
  for (let z=0; z<h; z+=pitch) for (let x=0; x<w; x+=pitch) {
    const a=Math.floor(x+pitch*rnd()), b=Math.floor(z+pitch*rnd()), d=rnd()<.5?1:-1;
    branch(a,b,1,d,pitch,0);
    branch(a,b,-1,-d,pitch*.7,0);
    branch(a,b,-1,d,pitch*.55,.4);
  }
  for (let j=0; j<s.n; j++) {
    const o=j*NB;
    if (s.a[o+7]!==1) continue;
    const x=Math.floor(s.a[o]*r+w/2), z=Math.floor(s.a[o+2]*r+h/2);
    order[j]=grid[x+z*w];
  }
  return order;
}

function paintWarning(s,k) {
  s.cracks ??= fissures(s);
  const cracks = s.cracks;
  const reach = 255*(ESCAPE.initial+(1-ESCAPE.initial)*k), tint = ESCAPE.tint+k*ESCAPE.deepen;
  for (let j=0; j<s.n; j++) {
    if (s.a[j*NB+7]!==1) continue;
    C.setRGB(s.col[j*3],s.col[j*3+1],s.col[j*3+2]).lerp(WARN,tint);
    // 草原・砂漠でも黄土色に寄らないよう緑を抑え、雪の明暗は残す。
    C.g *= .52; C.b *= .57;
    if (cracks[j] && cracks[j]<=reach) C.lerp(CRACK,.65+.25*k);
    s.im.setColorAt(j,C);
  }
  s.im.instanceColor.needsUpdate = true;
}

// 3択中は戦闘の時計も床の当たりも変えない。静止画を描く最初の1回だけ着色。
export function previewSide(i) {
  for (const s of F.sides) {
    if (!s || s.state!=='ok') continue;
    const show = s.i===i;
    if (Boolean(s.preview)===show) continue;
    s.preview=show;
    if (s.preview) { still(s,false); paintWarning(s,0); }
    else { paint(s); still(s,!!s.st); }
  }
}

// ロール（roll.js から）
export function warnSide(i, sec) {
  const s = F.sides[i];
  s.state = 'warn'; s.t = 0; s.warnSec = sec; s.lazy = false;
  s.paintFrame = s.preview ? 0 : -1; s.preview = false; still(s, false);
}
export function collapseSide(i) { const s = F.sides[i]; s.state = 'fall'; s.t = 0; }
export function rebuildSide(i, dim, seed) {
  drop(F.sides[i]); const s = makeSide(i, dim, seed); s.state = 'build'; s.t = 0; F.sides[i] = s; animate(s, 0);
}

// 再接続時に計算側で完成している床はすぐ歩ける形に戻す。
// 3択中は updField が止まる。見逃した組み上げを再生せず、軽い地面への変換だけ後へ回す。
export function restoreSide(i, dim, seed) {
  let s = F.sides[i];
  if (!s || s.dim !== dim || s.seed !== seed) {
    drop(s); s = F.sides[i] = makeSide(i, dim, seed);
  }
  s.state = 'ok'; s.t = 0; s.shook = false; s.preview = false; s.lazy = !s.st;
  rest(s); paint(s); still(s, !!s.st);
}

// 毎こま：亀裂の進行・落ちる・組み上がる
export function updField(dt) {
  // 左右で同じ時間枠を使う。先に完成した側から軽い地面へ切り替える。
  let built=false;
  for (const s of F.sides) if (s) {
    if(s.lazy && s.state==='ok') {
      s.t+=dt;
      if(!built) {
        built=true;
        finishGround(s,THRIFT.groundMs);
        if(s.st) { s.lazy=false; still(s,true); }
      }
      continue;
    }
    s.t += dt; animate(s, dt);
    if (!s.st && s.state === 'build') finishGround(s, 3);   // 1こま 3ms まで
  }
}
function animate(s, dt) {
  const a = s.a, n = s.n;
  if (s.state === 'warn') {
    const left = Math.max(0, s.warnSec - s.t), k = 1 - left / s.warnSec;
    const frame = Math.floor(Math.min(s.t,s.warnSec)*ESCAPE.paintHz);
    if (frame!==s.paintFrame) { paintWarning(s,k); s.paintFrame=frame; }
    if (left < 3) {   // のこり 3秒：ブロックが 1つずつ ガタガタ ゆれはじめる（だんだん 強く）
      const g = (1 - left / 3) ** 1.5;
      for (let j = 0; j < n; j++) {
        const r9 = a[j * NB + 9], on = r9 < .35 + g;   // ゆれる ブロックが だんだん ふえる
        if (!on) { setM(s, j, 0, 0, 0, 1); continue; }
        setM(s, j, Math.max(0, Math.sin(s.t * (38 + r9 * 30) + r9 * 40)) * .09 * g, Math.sin(s.t * 29 + r9 * 17) * .07 * g, Math.sin(s.t * 33 + r9 * 23) * .07 * g, 1);
      }
      s.im.instanceMatrix.needsUpdate = true; s.shook = true;
    }
  } else if (s.state === 'fall') {
    // バラバラ：まず ガタガタ → 外の 方から ばらばらの 順に 1つずつ 落ちる（はじけて 回りながら）
    const T0 = TUNE.fallSec * .7;
    for (let j = 0; j < n; j++) {
      const o = j * NB, r9 = a[o + 9], r2 = (r9 * 7.31 + .17) % 1, r3 = (r9 * 13.7 + .61) % 1, r4 = (r9 * 29.3 + .43) % 1;
      const d = (r2 * .6 + (1 - a[o + 8]) * .4) * T0 + (a[o + 7] === 2 ? 0 : .04), t = s.t - d;
      if (t <= 0) { const sh = Math.min(1, s.t / .25); setM(s, j, Math.max(0, Math.sin(s.t * 52 + r9 * 40)) * .1 * sh, Math.sin(s.t * 31 + r9 * 9) * .08 * sh, Math.sin(s.t * 27 + r3 * 9) * .08 * sh, 1); continue; }
      const vy = (r3 - .3) * 2.6, dy = vy * t - 11 * t * t, spin = (r4 - .5) * 7 * t;
      setM(s, j, dy, spin, spin * .8, dy < -7 ? Math.max(0, 1 + (dy + 7) / 7) : 1, (r3 - .5) * 1.8 * t, (r4 - .5) * 1.8 * t);
    }
    s.im.instanceMatrix.needsUpdate = true;
    if (s.t > TUNE.fallSec * .7 + 1.3) { s.state = 'gone'; s.im.visible = false; }
  } else if (s.state === 'build') {
    const span = Math.max(.3, TUNE.buildSec - .45);
    for (let j = 0; j < n; j++) {
      const o = j * NB, d = ((a[o + 7] === 0 ? 0 : a[o + 7] === 1 ? .3 : .62) + (1 - a[o + 8]) * .25 + a[o + 9] * .13) * span, t = (s.t - d) / .45;
      // 待機中は初回だけ、着地後は最初の1回だけ行列を更新。
      if (t <= 0) { if (s.t === 0) setM(s, j, 0, 0, 0, 0); }
      else if (t < 1) setM(s, j, (1 - bounce(t)) * 5, 0, 0, 1);
      else if (s.t - dt < d + .45) setM(s, j, 0, 0, 0, 1);
    }
    s.im.instanceMatrix.needsUpdate = true;
    // 写しは組み上がっても、計算側の完成通知か引き継ぎまで通行を待つ。
    if (!ctx.puppet && s.t > TUNE.buildSec) { s.state = 'ok'; rest(s); still(s, true); }
  } else if (s.state === 'ok' && !(s.st && s.st.visible)) { s.shook = false; rest(s); paint(s); still(s, true); }   // 警告が とちゅうで おわった
  else if (s.shook) { s.shook = false; rest(s); paint(s); }
}

// 当たり
// どちら側か（さかいは 行ごとに ちがう）
const owner = (ix, iz) => ix < F.split[Math.max(0, Math.min(F.H - 1, iz))] ? 0 : 1;
export const sideOf = (x, z) => owner(Math.floor(x + F.W / 2), Math.floor(z + F.H / 2));
export const splitX = z => F.split[Math.max(0, Math.min(F.H - 1, Math.floor(z + F.H / 2)))] - F.W / 2;   // その 行の さかいの x
export function walkCell(ix, iz) {
  if (ix < 0 || iz < 0 || ix >= F.W || iz >= F.H) return false;
  const s = F.sides[owner(ix, iz)];
  if (!s || (s.state !== 'ok' && s.state !== 'warn')) return false;
  return !s.blocked[iz * F.W + ix];
}
export const cellOf = (x, z) => [Math.floor(x + F.W / 2), Math.floor(z + F.H / 2)];
export function walkAt(x, z) { const [ix, iz] = cellOf(x, z); return walkCell(ix, iz); }
// 弾が 通れるか（地面と 池の 上）
export function flyAt(x, z) {
  const [ix, iz] = cellOf(x, z); if (ix < 0 || iz < 0 || ix >= F.W || iz >= F.H) return false;
  const s = F.sides[owner(ix, iz)]; if (!s || (s.state !== 'ok' && s.state !== 'warn')) return false;
  const b = s.blocked[iz * F.W + ix]; return b === 0 || b === 3;
}
// 半径 r の 体が x,z に いられるか（4すみを 見る）
export function free(x, z, r) { return walkAt(x - r, z - r) && walkAt(x + r, z - r) && walkAt(x - r, z + r) && walkAt(x + r, z + r); }
export const sideState = i => F.sides[i] ? F.sides[i].state : 'gone';
export const sideDim = i => F.sides[i] && F.sides[i].dim;
ctx.dimOf = sideDim;   // 曲（game/bgm.js）が いまの 左右の 世界を 見る 口

// 片側の あいた マスを 1つ（cond(x,z) が true の 所）
export function randomSpot(i, rnd, cond) {
  for (let k = 0; k < 50; k++) {
    const ix = (i === 0 ? 0 : F.hw - TUNE.seam) + (rnd() * (F.hw + TUNE.seam) | 0), iz = rnd() * F.H | 0;
    if (owner(ix, iz) !== i || !walkCell(ix, iz)) continue;
    const x = ix - F.W / 2 + .5, z = iz - F.H / 2 + .5;
    if (!cond || cond(x, z)) return [x, z];
  }
  return null;
}
