// ダメージの 数字。DOM は 使わず、3D の 板を 1つの 形に まとめて 1回で 描く（数字が いくつ 出ても 描く 回数は 1回）
//  ・字は コードで 描いた 1枚の 絵（0〜9 . K M）を 切って はる
//  ・同じ 敵への 数字は 少しの 間 まとめる（足し算）＝終盤に 当たりが ふえても 数字の 数は ふえすぎない
//  ・上限を こえたら、会心で ない 新しい 数字は 出さない
// 出すのは 自分の 攻撃だけ（hitFeel.js から）。設定の「ダメージ数字」で 消せる。数は data/feel.js の num
import { T } from '../engine/core.js';
import { FEEL } from './data/feel.js';
import { TUNE } from './data/tune.js';
import { budget } from './festivalBudget.js';
import { SAVE } from './build.js';
import { ctx } from './state.js';

const N = FEEL.num, GLYPHS = '0123456789.KM', CELL = [44, 64], MAXG = 5, QUADS = N.cap[0] * MAXG;
const L = [];   // 出て いる 数字（先頭から count こ）
let count = 0, mesh = null, pos, uv, col, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function atlas() {
  const c = document.createElement('canvas'); c.width = CELL[0] * GLYPHS.length; c.height = CELL[1];
  const g = c.getContext('2d');
  g.font = '900 54px "Arial Black","Hiragino Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (let i = 0; i < GLYPHS.length; i++) {
    const x = CELL[0] * (i + .5), y = CELL[1] * .54;
    g.lineWidth = 9; g.strokeStyle = '#1d1626'; g.strokeText(GLYPHS[i], x, y, CELL[0] - 6);
    g.fillStyle = '#fff'; g.fillText(GLYPHS[i], x, y, CELL[0] - 6);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}
// 出撃の 前に 作って おく（warm.js：はじめての 数字で シェーダーを 作らない）
export function warmNums() {
  if (mesh || !ctx.stage?.renderer) return;
  const geo = new T.BufferGeometry(), idx = [];
  for (let q = 0; q < QUADS; q++) idx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3);
  const attr = (name, n) => { const b = new T.Float32BufferAttribute(QUADS * 4 * n, n); b.setUsage(T.DynamicDrawUsage); geo.setAttribute(name, b); return b.array; };
  pos = attr('position', 3); uv = attr('uv', 2); col = attr('color', 3);
  geo.setIndex(idx); geo.setDrawRange(0, 0);
  mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map: atlas(), transparent: true, depthTest: false, depthWrite: false, vertexColors: true, fog: false, toneMapped: false }));
  mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false;
  ctx.scene.add(mesh);
}
function text(n, v) {   // 5字まで：9999 → 12.3K → 123K → 1.2M
  v = Math.max(1, Math.round(v));
  n.s = v < 10000 ? '' + v : v < 99950 ? (v / 1000).toFixed(1) + 'K' : v < 999500 ? Math.round(v / 1000) + 'K' : v < 99.95e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1e6) + 'M';
  if (n.s.length > MAXG) n.s = n.s.slice(0, MAXG - 1) + 'M';
}

// e：当たった 敵・v：ダメージ・crit：会心・hit：ふつうの 当たり（false は 毒や 炎の きざみ＝小さく）
export function addNum(e, v, crit, hit, elem) {
  if (!(v >= .5) || SAVE.opt?.num === 0 || !(TUNE.feelNum > 0) || !ctx.stage?.renderer) return;   // 画面の ない 点検（node）では 出さない
  const old = e.num;
  if (old && old.e === e && old.on && old.t < N.merge + N.pop && (crit || !old.crit)) {   // まとめる
    old.v += v; text(old, old.v); old.t = Math.min(old.t, N.pop * .4); if (crit && !old.crit) { old.crit = true; paint(old, true, elem); }
    return;
  }
  const cap = N.cap[+(ctx.lite || budget.busy)];
  if (count >= cap) {
    if (!crit) return;
    let k = -1; for (let i = 0; i < count; i++) if (!L[i].crit && (k < 0 || L[i].t > L[k].t)) k = i;   // いちばん 古い ふつうの 数字と 入れかえ
    if (k < 0) return;
    L[k].on = false; const n = L[k]; L[k] = L[--count]; L[count] = n;
  }
  warmNums();
  const n = L[count] ??= {}; count++;
  n.e = e; n.on = true; n.v = v; n.t = 0; n.crit = crit; n.k = crit ? N.crit : hit ? 1 : N.small;
  n.x = e.x + (rnd() - .5) * N.spread; n.z = e.z; n.y = e.y + (e.d.boss ? 2.3 : .95 + (e.d.r || .4));
  text(n, v); paint(n, crit, hit ? null : elem); e.num = n;
}
function paint(n, crit, elem) {
  [n.r, n.g, n.b] = crit ? [1, .8, .26] : elem === 'poison' ? [.72, 1, .5] : elem === 'fire' ? [1, .66, .36] : elem === 'ice' ? [.66, .93, 1] : elem === 'thunder' ? [1, .95, .55] : [1, 1, 1];
}

// 毎こま：カメラに 正面を 向けて、のぼりながら 消える
export function updNums(dt) {
  if (!mesh) return;
  if (!count) { if (mesh.visible) { mesh.visible = false; mesh.geometry.setDrawRange(0, 0); } return; }
  const m = ctx.cam.cam.matrixWorld.elements, rx = m[0], ry = m[1], rz = m[2], ux = m[4], uy = m[5], uz = m[6];
  let q = 0;
  for (let i = count - 1; i >= 0; i--) {
    const n = L[i]; n.t += dt;
    if (n.t >= N.life) { n.on = false; L[i] = L[--count]; L[count] = n; }
  }
  for (let i = 0; i < count && q < QUADS; i++) {
    const n = L[i], u = n.t / N.life, lift = N.rise * (1 - (1 - u) * (1 - u));
    const h = N.size * TUNE.feelNum * n.k * (1 + .55 * Math.max(0, 1 - n.t / N.pop)) * Math.min(1, (N.life - n.t) / .14), w = h * CELL[0] / CELL[1], adv = w * .72;
    const s = n.s, x0 = n.x + ux * lift - rx * adv * (s.length - 1) / 2, y0 = n.y + uy * lift - ry * adv * (s.length - 1) / 2, z0 = n.z + uz * lift - rz * adv * (s.length - 1) / 2;
    for (let c = 0; c < s.length && q < QUADS; c++, q++) {
      const g = GLYPHS.indexOf(s[c]), cx = x0 + rx * adv * c, cy = y0 + ry * adv * c, cz = z0 + rz * adv * c, p = q * 12, t = q * 8, hw = w / 2, hh = h / 2;
      pos[p] = cx - rx * hw - ux * hh; pos[p + 1] = cy - ry * hw - uy * hh; pos[p + 2] = cz - rz * hw - uz * hh;
      pos[p + 3] = cx + rx * hw - ux * hh; pos[p + 4] = cy + ry * hw - uy * hh; pos[p + 5] = cz + rz * hw - uz * hh;
      pos[p + 6] = cx + rx * hw + ux * hh; pos[p + 7] = cy + ry * hw + uy * hh; pos[p + 8] = cz + rz * hw + uz * hh;
      pos[p + 9] = cx - rx * hw + ux * hh; pos[p + 10] = cy - ry * hw + uy * hh; pos[p + 11] = cz - rz * hw + uz * hh;
      const u0 = g / GLYPHS.length, u1 = (g + 1) / GLYPHS.length;
      uv[t] = u0; uv[t + 1] = 0; uv[t + 2] = u1; uv[t + 3] = 0; uv[t + 4] = u1; uv[t + 5] = 1; uv[t + 6] = u0; uv[t + 7] = 1;
      for (let k = 0; k < 12; k += 3) { col[p + k] = n.r; col[p + k + 1] = n.g; col[p + k + 2] = n.b; }
    }
  }
  const geo = mesh.geometry;
  geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = geo.attributes.color.needsUpdate = true;
  geo.setDrawRange(0, q * 6); mesh.visible = q > 0;
}
export function clearNums() { for (let i = 0; i < count; i++) L[i].on = false; count = 0; if (mesh) { mesh.visible = false; mesh.geometry.setDrawRange(0, 0); } }
export const numCount = () => count;
