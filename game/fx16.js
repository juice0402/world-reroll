// 戦いの エフェクト（設定画 16：色だけで なく 形と 向きでも 分ける・粒は 少なめ）
// ・無属性：白い 細い 三日月の 弧（ふちが うすい 水色）＋ 細かい 四角の かけら
// ・炎：橙の 弧＋火の粉・燃える 敵（小さな 炎が ゆれる）・こげた 地面（いまは こはくの 大剣と 大爆発。炎の 属性が 入ったら それにも）
// ・回復：足もとに 緑の 二重の 輪・十字と 葉が 上る
// ・バリア：水色の 六角の ドーム＋足もとの ひし形の 輪（player.js が 見せる）
// ・毒の もや：毒の 敵の 足もとに 緑の もや
import { T } from '../engine/core.js';
import { tex, decals } from './fx3d.js';
import { bit } from './bits.js';
import { foes } from './enemies.js';
import { ctx } from './state.js';

const G = .13;
// 弧（右が 前）：内が 白・外の ふちが 色・両はしは 細く
const arcTex = (edge) => tex(g => {
  g.translate(64, 64);
  for (let k = 0; k <= 40; k++) {
    const u = k / 40, a = -1.35 + 2.7 * u, w = Math.sin(Math.PI * u) ** .7, r = 50;
    g.strokeStyle = edge; g.lineWidth = 1 + 9 * w; g.globalAlpha = .55 * w; g.beginPath(); g.arc(0, 0, r, a, a + .08); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = .6 + 4 * w; g.globalAlpha = .4 + .6 * w; g.beginPath(); g.arc(0, 0, r - 1, a, a + .08); g.stroke();
  }
});
const blob = (stops) => tex(g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, s] of stops) r.addColorStop(o, s); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const TX = {
  arc: () => arcTex('#9fdcff'),
  fire: () => arcTex('#ff7a1a'),
  flame: () => tex(g => {   // ゆれる 炎（下が 太い しずく）
    const l = g.createLinearGradient(0, 120, 0, 10); l.addColorStop(0, 'rgba(255,240,170,1)'); l.addColorStop(.35, 'rgba(255,170,50,.95)'); l.addColorStop(1, 'rgba(255,90,20,0)');
    g.fillStyle = l; g.beginPath(); g.moveTo(64, 6); g.quadraticCurveTo(108, 70, 92, 104); g.quadraticCurveTo(64, 128, 36, 104); g.quadraticCurveTo(20, 70, 64, 6); g.fill();
  }),
  scorch: () => tex(g => {   // こげ跡（ふちが ぎざぎざ）
    g.translate(64, 64); g.fillStyle = 'rgba(0,0,0,.9)'; g.beginPath();
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, r = 40 + (k * 37 % 17); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  }),
  ring2: () => tex(g => {   // 二重の 輪
    g.translate(64, 64); g.strokeStyle = '#ffffff';
    g.lineWidth = 7; g.globalAlpha = 1; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.stroke();
    g.lineWidth = 4; g.globalAlpha = .75; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke();
  }),
  cross: () => tex(g => {   // 緑の 十字（白い ふち）
    g.translate(64, 64); g.fillStyle = '#ffffff'; g.fillRect(-16, -44, 32, 88); g.fillRect(-44, -16, 88, 32);
    g.fillStyle = '#b8ffb0'; g.fillRect(-10, -38, 20, 76); g.fillRect(-38, -10, 76, 20);
  }),
  mist: () => blob([[0, 'rgba(255,255,255,.9)'], [.5, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]),
};

let ARC, FIR, FLM, SCO, RG2, CRS, MST;
const fx = [], marks = [];
export function makeFx16() {
  ARC = decals(TX.arc(), 24, true, true); FIR = decals(TX.fire(), 24, true, true);
  FLM = decals(TX.flame(), 160, true, false); SCO = decals(TX.scorch(), 24, false, true, .55);
  RG2 = decals(TX.ring2(), 12, true, true); CRS = decals(TX.cross(), 24, true, false); MST = decals(TX.mist(), 120, true, true);
}
export function clearFx16() { fx.length = 0; marks.length = 0; }

// 切った あとの 弧（kind：'none' 白／'fire' 橙）。かけらも 出す
export function arcFx(x, z, aim, reach, half, kind = 'none') {
  fx.push({ k: kind === 'fire' ? 'fire' : 'arc', x, z, aim, r0: reach * 1.5, r1: reach * 2.2, life: .2, t: 0 });
  const n = kind === 'fire' ? 6 : 5;
  for (let i = 0; i < n; i++) {
    const a = aim - half * .8 + half * 1.6 * Math.random(), r = reach * (.75 + Math.random() * .3), sx = Math.sin(a), sz = Math.cos(a);
    if (kind === 'fire') bit(x + sx * r, .5, z + sz * r, sx * 1.5, 1.6 + Math.random() * 1.5, sz * 1.5, i % 2 ? 0xffb03a : 0xffe08a, .1, .45, -2);   // 火の粉は 上へ
    else bit(x + sx * r, .55, z + sz * r, sx * 2.4, .6, sz * 2.4, i % 2 ? 0xcfeeff : 0xffffff, .08, .25, 0);         // 細かい 四角の かけら
  }
}
// 燃える（見た目：sec 秒 炎が ゆれる）・こげ跡
export const burnFx = (e, sec = 1.6) => { e.burn = Math.max(e.burn || 0, sec); };
export const scorch = (x, z, r) => { marks.push({ x, z, r, t: 0, life: 3.5 }); if (marks.length > 20) marks.shift(); };
// 回復：足もとに 緑の 二重の 輪・十字と 葉が 上る（big：必殺技の ヒール）
let healCd = 0;
export function healFx(x, z, big) {
  if (!big && healCd > 0) return; healCd = .7;
  fx.push({ k: 'heal', x, z, r0: .3, r1: big ? 1.9 : 1.2, life: big ? .8 : .55, t: 0 });
  if (big) fx.push({ k: 'heal', x, z, r0: .2, r1: 1.2, life: .65, t: -.15 });
  for (let i = 0; i < (big ? 5 : 2); i++) fx.push({ k: 'cross', x: x + (Math.random() - .5) * .9, z: z + (Math.random() - .5) * .6, life: .9, t: -i * .12, s: .2 + Math.random() * .12 });
  for (let i = 0; i < (big ? 8 : 3); i++) { const a = Math.random() * 6.3; bit(x + Math.cos(a) * .5, .2, z + Math.sin(a) * .5, Math.cos(a) * .3, 1.4 + Math.random(), Math.sin(a) * .3, i % 2 ? 0x8fd36a : 0x6fbf4e, .1, .8, -.5); }
}

export function updFx16(dt) {
  healCd -= dt;
  ARC.begin(); FIR.begin(); RG2.begin(); CRS.begin();
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; if (f.t < 0) continue; const k = f.t / f.life;
    if (k >= 1) { fx[i] = fx[fx.length - 1]; fx.pop(); continue; }
    if (f.k === 'arc' || f.k === 'fire') { const r = f.r0 + (f.r1 - f.r0) * (1 - (1 - k) ** 2); (f.k === 'fire' ? FIR : ARC).put(f.x, .5, f.z, f.aim - Math.PI / 2, r, r, f.k === 'fire' ? 0xffb050 : 0xffffff, 1 - k); }
    else if (f.k === 'heal') { const r = f.r0 + (f.r1 - f.r0) * (1 - (1 - k) ** 2); RG2.put(f.x, G + .03, f.z, ctx.t, r * 2, r * 2, 0x7be07a, 1 - k * k); }
    else if (f.k === 'cross') { const s = f.s * (k < .2 ? k / .2 : 1); CRS.put(f.x, .5 + k * 1.3, f.z, 0, s, s, 0x8fe87a, k < .7 ? 1 : (1 - k) / .3); }
  }
  ARC.end(); FIR.end(); RG2.end(); CRS.end();
  // 燃える 敵の 炎・毒の もや
  FLM.begin(); MST.begin();
  for (const e of foes) {
    if (e.burn > 0) {
      e.burn -= dt; const s = e.d.r * 1.3;
      for (let j = 0; j < 2; j++) { const w = Math.sin(ctx.t * 13 + j * 2 + e.t) * .12; FLM.put(e.x + (j ? .14 : -.12) * s, .35 + s * .5, e.z + .05, 0, s * (.7 + w), s * (1.1 - w), 0xffffff, Math.min(1, e.burn * 2)); }
      if (Math.random() < dt * 6) bit(e.x, .6, e.z, (Math.random() - .5), 2, (Math.random() - .5), 0xffb03a, .07, .5, -2);
    }
    if (e.psn > 0 && !e.fall) MST.put(e.x, G + .02, e.z, 0, e.d.r * 3.2, e.d.r * 3.2, 0x7fc24a, .35 + .1 * Math.sin(ctx.t * 4 + e.t));
  }
  FLM.end(); MST.end();
  SCO.begin();
  for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; m.t += dt; if (m.t > m.life) { marks.splice(i, 1); continue; } const s = m.r * 2 * (m.t > m.life - 1 ? m.life - m.t : 1); SCO.put(m.x, G + .01, m.z, m.x * 3, s, s); }
  SCO.end();
}

// 半球（three.js を 小さく したので 自分で 作る）
function hemi(r, nu, nv) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, th = u * Math.PI * 2, ph = v * Math.PI / 2;
    pos.push(Math.cos(th) * Math.cos(ph) * r, Math.sin(ph) * r, Math.sin(th) * Math.cos(ph) * r); uv.push(u, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// バリア：水色の 六角の ドーム＋足もとの ひし形の 輪（主人公の 子）
export function makeBarrier(parent) {
  const hexT = tex(g => {
    g.fillStyle = 'rgba(120,210,255,.10)'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(200,240,255,.95)'; g.lineWidth = 2.2;
    const R = 13, H = R * Math.sqrt(3);
    for (let row = -1; row < 7; row++) for (let col = -1; col < 6; col++) {
      const cx = col * R * 3 + (row % 2 ? R * 1.5 : 0), cy = row * H / 2; g.beginPath();
      for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.stroke();
    }
  });
  hexT.wrapS = hexT.wrapT = T.RepeatWrapping; hexT.repeat.set(4, 2);
  const dome = new T.Mesh(hemi(.95, 20, 8),
    new T.MeshBasicMaterial({ map: hexT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: .7, color: 0x8fdcff }));
  const dia = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: tex(g => {
    g.translate(64, 64); g.rotate(Math.PI / 4); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(-38, -38, 76, 76); g.lineWidth = 2.5; g.strokeRect(-30, -30, 60, 60);
    g.fillStyle = '#ffffff'; for (const [x, y] of [[-38, -38], [38, -38], [38, 38], [-38, 38]]) g.fillRect(x - 5, y - 5, 10, 10);
  }), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0x8fdcff }));
  dia.rotation.x = -Math.PI / 2; dia.position.y = .16;
  const g = new T.Group(); g.add(dome); g.add(dia); g.visible = false; parent.add(g);
  return {
    g,
    set(k, t) { g.visible = k > 0; if (!g.visible) return; dome.material.opacity = .35 + .45 * k + .08 * Math.sin(t * 5); dome.rotation.y = t * .4; dia.rotation.z = -t * .8; dia.material.opacity = .45 + .4 * k; },
  };
}
