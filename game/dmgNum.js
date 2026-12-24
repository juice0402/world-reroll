// ダメージの 数字。DOM は 使わず、3D の 板を 1つの 形に まとめて 1回で 描く（数字が いくつ 出ても 描く 回数は 1回）
//  ・字は コードで 描いた 1枚の 絵（0〜9 . K M）を 切って はる
//  ・動き：敵から ポロっと 横へ とび出して、山なりに 落ちながら 消える（少し かたむく）
//  ・同じ 敵への 数字は 少しの 間 まとめる（足し算）＝終盤に 当たりが ふえても 数字の 数は ふえすぎない
//  ・上限を こえたら、会心で ない 新しい 数字は 出さない
//  ・軽さ：数字ごとに 決まった 場所（わく）を 持つ。字と 色を 書くのは 出た ときと 変わった ときだけ・毎こま 送るのは 位置だけ・何も 出て いない 間は 何も しない
// 出すのは 自分の 攻撃だけ（hitFeel.js から）。設定の「ダメージ数字」で 消せる。数は data/feel.js の num
import { T } from '../engine/core.js';
import { FEEL } from './data/feel.js';
import { TUNE } from './data/tune.js';
import { budget } from './festivalBudget.js';
import { SAVE } from './build.js';
import { ctx } from './state.js';

const N = FEEL.num, GLYPHS = '0123456789.KM', CELL = [44, 64], MAXG = 5, CAP = N.cap[0];
const L = [], free = [];   // L：出て いる 数字（先頭から count こ）・free：あいて いる わく
let count = 0, top = 0, mesh = null, pos, uv, col, flip = 1, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// 字の 絵：上の 段＝白い 字（色は 頂点の 色で つける）・下の 段＝会心の 金の 字（明るい 金 → 深い 金の ぬり・こげ茶の ふち・上に 白い つや）
function atlas() {
  const c = document.createElement('canvas'); c.width = CELL[0] * GLYPHS.length; c.height = CELL[1] * 2;
  const g = c.getContext('2d');
  g.font = '900 54px "Arial Black","Hiragino Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const gold = g.createLinearGradient(0, CELL[1] + 8, 0, CELL[1] * 2 - 6);
  gold.addColorStop(0, '#fff7c4'); gold.addColorStop(.38, '#ffd84a'); gold.addColorStop(.62, '#ffb21e'); gold.addColorStop(1, '#e07a08');
  for (let i = 0; i < GLYPHS.length; i++) {
    const x = CELL[0] * (i + .5), y = CELL[1] * .54, w = CELL[0] - 6;
    g.lineWidth = 9; g.strokeStyle = '#1d1626'; g.strokeText(GLYPHS[i], x, y, w);
    g.fillStyle = '#fff'; g.fillText(GLYPHS[i], x, y, w);
    const y2 = y + CELL[1];
    g.lineWidth = 10; g.strokeStyle = '#3d1c05'; g.strokeText(GLYPHS[i], x, y2, w);
    g.lineWidth = 4; g.strokeStyle = '#fff1a8'; g.strokeText(GLYPHS[i], x, y2, w);   // 内がわの 明るい ふち
    g.fillStyle = gold; g.fillText(GLYPHS[i], x, y2, w);
    g.save(); g.beginPath(); g.rect(x - CELL[0] / 2, CELL[1] + 10, CELL[0], 15); g.clip();   // 上の ほうだけ 白い つや
    g.globalAlpha = .55; g.fillStyle = '#fff'; g.fillText(GLYPHS[i], x, y2, w); g.restore();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}
// 出撃の 前に 作って おく（warm.js：はじめての 数字で シェーダーを 作らない）
export function warmNums() {
  if (mesh || !ctx.stage?.renderer) return;
  const geo = new T.BufferGeometry(), idx = [], Q = CAP * MAXG;
  for (let q = 0; q < Q; q++) idx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3);
  const attr = (name, n) => { const b = new T.Float32BufferAttribute(Q * 4 * n, n); b.setUsage(T.DynamicDrawUsage); geo.setAttribute(name, b); return b.array; };
  pos = attr('position', 3); uv = attr('uv', 2); col = attr('color', 3);
  geo.setIndex(idx); geo.setDrawRange(0, 0);
  for (let i = CAP - 1; i >= 0; i--) free.push(i);
  mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map: atlas(), transparent: true, depthTest: false, depthWrite: false, vertexColors: true, fog: false, toneMapped: false }));
  mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false;
  ctx.scene.add(mesh);
}
// 字と 色を わくに 書く（出た とき・まとめた ときだけ）
function write(n) {
  const v = Math.max(1, Math.round(n.v));   // 5字まで：9999 → 12.3K → 123K → 1.2M
  let s = v < 10000 ? '' + v : v < 99950 ? (v / 1000).toFixed(1) + 'K' : v < 999500 ? Math.round(v / 1000) + 'K' : v < 99.95e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1e6) + 'M';
  if (s.length > MAXG) s = s.slice(0, MAXG - 1) + 'M';
  const q0 = n.i * MAXG, v0 = n.crit ? 0 : .5;   // 会心は 下の 段（金の 字）
  for (let c = 0; c < s.length; c++) {
    const g = GLYPHS.indexOf(s[c]), t = (q0 + c) * 8, p = (q0 + c) * 12, u0 = g / GLYPHS.length, u1 = (g + 1) / GLYPHS.length;
    uv[t] = u0; uv[t + 1] = v0; uv[t + 2] = u1; uv[t + 3] = v0; uv[t + 4] = u1; uv[t + 5] = v0 + .5; uv[t + 6] = u0; uv[t + 7] = v0 + .5;
    for (let k = 0; k < 12; k += 3) { col[p + k] = n.r; col[p + k + 1] = n.g; col[p + k + 2] = n.b; }
  }
  if (s.length < n.len) pos.fill(0, (q0 + s.length) * 12, (q0 + n.len) * 12);   // 字が へった：あまった 板を たたむ
  n.len = s.length;
  const a = mesh.geometry.attributes; a.uv.needsUpdate = a.color.needsUpdate = true;
}
function paint(n, crit, elem) {
  [n.r, n.g, n.b] = crit ? [1, 1, 1] : elem === 'poison' ? [.72, 1, .5] : elem === 'fire' ? [1, .66, .36] : elem === 'ice' ? [.66, .93, 1] : elem === 'thunder' ? [1, .95, .55] : [1, 1, 1];
}
function drop(k) {   // k 番めを 消して わくを 返す
  const n = L[k]; n.on = false;
  pos.fill(0, n.i * MAXG * 12, (n.i * MAXG + n.len) * 12); n.len = 0; free.push(n.i);
  L[k] = L[--count]; L[count] = n;
}

// e：当たった 敵・v：ダメージ・crit：会心・hit：ふつうの 当たり（false は 毒や 炎の きざみ＝小さく）
export function addNum(e, v, crit, hit, elem) {
  if (!(v >= .5) || SAVE.opt?.num === 0 || !(TUNE.feelNum > 0) || !ctx.stage?.renderer) return;   // 画面の ない 点検（node）では 出さない
  const old = e.num;
  if (old && old.e === e && old.on && old.t < N.merge + N.pop && (crit || !old.crit)) {   // まとめる：数字を 足して、もう一度 ぽんと ふくらむ
    old.v += v; old.pt = 0; if (crit && !old.crit) { old.crit = true; old.k = N.crit; paint(old, true, elem); }
    write(old); return;
  }
  warmNums();
  if (count >= N.cap[+(ctx.lite || budget.busy)] || !free.length) {
    if (!crit) return;
    let k = -1; for (let i = 0; i < count; i++) if (!L[i].crit && (k < 0 || L[i].t > L[k].t)) k = i;   // いちばん 古い ふつうの 数字と 入れかえ
    if (k < 0) return;
    drop(k);
  }
  const n = L[count] ??= {}; count++;
  n.i = free.pop(); n.len = 0; if (n.i >= top) top = n.i + 1;
  n.e = e; n.on = true; n.v = v; n.t = n.pt = 0; n.crit = crit; n.k = crit ? N.crit : hit ? 1 : N.small;
  n.x = e.x; n.z = e.z; n.y = e.y + (e.d.boss ? 2.1 : .8 + (e.d.r || .4));
  // とび出す 向き：左右を かわりばんこに（かさなりにくい）・速さは 少し ばらつかせる
  flip = -flip; n.vx = flip * (N.side[0] + rnd() * (N.side[1] - N.side[0])); n.vy = N.jump[0] + rnd() * (N.jump[1] - N.jump[0]);
  paint(n, crit, hit ? null : elem); write(n); e.num = n;
}

// 毎こま：カメラに 正面を 向けて、山なりに とぶ。送るのは 位置だけ
export function updNums(dt) {
  if (!count) { if (mesh?.visible) { mesh.visible = false; mesh.geometry.setDrawRange(0, 0); top = 0; } return; }
  const m = ctx.cam.cam.matrixWorld.elements, RX = m[0], RY = m[1], RZ = m[2], UX = m[4], UY = m[5], UZ = m[6], size = N.size * TUNE.feelNum, ar = CELL[0] / CELL[1];
  for (let i = count - 1; i >= 0; i--) {
    const n = L[i]; n.t += dt; n.pt += dt;
    if (n.t >= N.life) { drop(i); continue; }
    const t = n.t, sx = n.vx * t * (1 - .35 * t / N.life), sy = n.vy * t - .5 * N.grav * t * t;   // 横へ とびながら 山なりに 落ちる
    // ぽん：小さく 出て 大きく なり、すぐ もとの 大きさへ。さいごは ちぢんで 消える
    const p = n.pt / N.pop, pop = p < 1 ? .55 + .85 * Math.sin(p * 2.2) : 1 + .12 * Math.max(0, 1 - (n.pt - N.pop) / .1);
    const h = size * n.k * pop * Math.min(1, (N.life - t) / N.fade), hw = h * ar / 2, hh = h / 2, adv = h * ar * .72;
    // かたむき：とぶ 向きへ 少し ころがる
    const a = -N.spin * n.vx * Math.min(t, .5), ca = Math.cos(a), sa = Math.sin(a);
    const rx = RX * ca + UX * sa, ry = RY * ca + UY * sa, rz = RZ * ca + UZ * sa, ux = UX * ca - RX * sa, uy = UY * ca - RY * sa, uz = UZ * ca - RZ * sa;
    const half = adv * (n.len - 1) / 2;
    let cx = n.x + RX * sx + UX * sy - rx * half, cy = n.y + RY * sx + UY * sy - ry * half, cz = n.z + RZ * sx + UZ * sy - rz * half;
    for (let c = 0, o = n.i * MAXG * 12; c < n.len; c++, o += 12, cx += rx * adv, cy += ry * adv, cz += rz * adv) {
      const ax = rx * hw, ay = ry * hw, az = rz * hw, bx = ux * hh, by = uy * hh, bz = uz * hh;
      pos[o] = cx - ax - bx; pos[o + 1] = cy - ay - by; pos[o + 2] = cz - az - bz;
      pos[o + 3] = cx + ax - bx; pos[o + 4] = cy + ay - by; pos[o + 5] = cz + az - bz;
      pos[o + 6] = cx + ax + bx; pos[o + 7] = cy + ay + by; pos[o + 8] = cz + az + bz;
      pos[o + 9] = cx - ax + bx; pos[o + 10] = cy - ay + by; pos[o + 11] = cz - az + bz;
    }
  }
  const geo = mesh.geometry, at = geo.attributes.position;
  at.clearUpdateRanges(); at.addUpdateRange(0, top * MAXG * 12); at.needsUpdate = true;   // 使って いる わくの ぶんだけ 送る（消えた 数字の 板を たたんだ ぶんも ここで）
  geo.setDrawRange(0, top * MAXG * 6); mesh.visible = true;
}
export function clearNums() { while (count) drop(count - 1); top = 0; if (mesh) { mesh.visible = false; mesh.geometry.setDrawRange(0, 0); } }
export const numCount = () => count;
