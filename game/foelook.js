// 敵の 見た目の 動き（戦いと 見本で 同じ）：こま A／B の 切りかえ・はずむ・飛ぶ・はねる・ゆっくり 歩く
// data/foes.js の look：{ fps こまの 速さ, bob はずむ 高さ, fly 浮く 高さ, hop はねる 高さ, sway 左右に かたむく }
import { T, bx } from '../engine/core.js';
import { FOES } from './data/foes.js';
import { DIMS } from './data/dims.js';

export const foePal = (k, dim) => (dim && DIMS[dim] && DIMS[dim].foe[k]) || FOES[k].pal;

// いまの こま（0 か 1）と 体の うごき（y 高さ・sx sy つぶれ・rz かたむき）
export function foeMotion(d, t, moving, mode) {
  const L = d.look || {}, sp = mode === 'dash' ? 2.2 : mode === 'wind' ? 1.6 : moving ? 1 : .45, ph = t * (L.fps || 6) * sp;
  const f = Math.floor(ph) & 1;
  let y = 0, sx = 1, sy = 1, rz = 0; const o = M;
  if (L.fly) y = L.fly + Math.sin(t * 3.2) * .08;
  if (L.hop) { const h = Math.abs(Math.sin(t * 5.5)) * (moving ? 1 : .35); y += h * L.hop; const q = h < .25 ? (.25 - h) * .5 : 0; sx = 1 + q; sy = 1 - q; o.f = h > .3 ? 1 : 0; o.y = y; o.sx = sx; o.sy = sy; o.rz = rz; return o; }
  if (L.bob) y += Math.abs(Math.sin(ph * Math.PI)) * L.bob * (moving ? 1 : .3);
  if (L.sway) rz = Math.sin(ph * Math.PI) * L.sway;
  if (L.squash) { const q = Math.sin(t * 14) * L.squash; sx = 1 + q; sy = 1 - q; }
  if (mode === 'wind') { sx *= 1.08; sy *= .9; }
  o.f = f; o.y = y; o.sx = sx; o.sy = sy; o.rz = rz; return o;   // 毎こま 同じ 入れ物を 使う（敵が 多くても ごみを 出さない）
}
const M = { f: 0, y: 0, sx: 1, sy: 1, rz: 0 };

// 見本用：箱で 組んだ 1体（こま A と B を 切りかえる）
export function foeModel(k) {
  const d = FOES[k], pal = foePal(k), g = new T.Group(), body = new T.Group(); g.add(body);
  const frames = [d.model, d.model2 || d.model].map(m => { const f = new T.Group(); for (const b of m) bx(f, b[0], b[1], b[2], b[3], b[4], b[5], typeof b[6] === 'string' ? pal[b[6]] ?? 0xff00ff : b[6], null, true); body.add(f); return f; });
  const s = Math.min(1.4, 1.15 / (d.size || 1)); g.scale.setScalar(s); g.rotation.y = -.55;
  return {
    g,
    anim(t) {
      const m = foeMotion(d, t, true, d.act === 'charge' && (t % 3) > 2.2 ? 'wind' : 'walk');
      frames[0].visible = m.f === 0; frames[1].visible = m.f === 1;
      body.position.y = m.y; body.scale.set(m.sx, m.sy, m.sx); body.rotation.z = m.rz;
    },
  };
}
