// 敵の 見た目の 動き（戦いと 見本で 同じ・指南書 38）：歩き・待機の しぐさ・予備動作・攻撃・もどり・よろめき・たおれ方
// data/foes.js の look：{ fps こまの 速さ, bob はずむ 高さ, fly 浮く 高さ, hop はねる 高さ, sway 左右に かたむく }・atk・quirk・die
// 形は こま 7つ（data/foes.js の foeFrames）を 1つの むれに（同じ 部品は 1つ・ちがう 部品に こまの ビット）
import { rigModel } from './foeRig.js';
import { T, bx } from '../engine/core.js';
import { FOES, foeFrames } from './data/foes.js';
import { DIMS } from './data/dims.js';

export const foePal = (k, dim) => (dim && DIMS[dim] && DIMS[dim].foe[k]) || FOES[k].pal;
const ease = x => 1 - (1 - x) ** 3;

// むれ描き用の 部品（8つめが こまの ビットの 和・ぜんぶの こまに ある 部品は なし）
export function foeParts(d) {
  const fr = foeFrames(d), all = (1 << fr.length) - 1, M = new Map();
  fr.forEach((m, i) => { const seen = {}; for (const b of m) { const k0 = b.slice(0, 7).join(), n = seen[k0] = (seen[k0] || 0) + 1, k = k0 + '#' + n; const o = M.get(k); if (o) o.m |= 1 << i; else M.set(k, { b, m: 1 << i }); } });
  return [...M.values()].map(({ b, m }) => m === all ? b.slice(0, 7) : [...b.slice(0, 7), m]);
}
export const DIE_SEC = d => d.die === 'crumble' ? .7 : .55;

// いまの こまと 体の うごき。s：{ t, mv 歩いている, mode walk／wind／hit／rec／dash, k その 動きの すすみ 0〜1, alt 2つめの 攻撃, q しぐさ 1→0, st よろめき 1→0, dead たおれる すすみ 0〜1 }
// 返す：f こま・y 高さ・sx sy つぶれ・rx 前後・rz 左右・ry 回る・oz 前（+）へ ずれる
const M = { f: 0, y: 0, sx: 1, sy: 1, rx: 0, rz: 0, ry: 0, oz: 0 };
export function foeMotion(d, s) {
  const L = d.look || {}, A = (s.alt && d.atk && d.atk.alt) || d.atk || {}, t = s.t, mode = s.mode || 'walk', k = s.k || 0;
  const sp = mode === 'dash' ? 2.2 : s.mv ? 1 : .45, ph = t * (L.fps || 6) * sp;
  let f = Math.floor(ph) & 1, y = 0, sx = 1, sy = 1, rx = 0, rz = 0, ry = 0, oz = 0;
  if (L.fly) y = L.fly + Math.sin(t * 3.2) * .08;
  if (L.hop && (mode === 'walk' || mode === 'rec')) { const h = Math.abs(Math.sin(t * 5.5)) * (s.mv ? 1 : .35); y += h * L.hop; const q = h < .25 ? (.25 - h) * .5 : 0; sx = 1 + q; sy = 1 - q; f = h > .3 ? 1 : 0; }
  else if (L.bob) y += Math.abs(Math.sin(ph * Math.PI)) * L.bob * (s.mv ? 1 : .3);
  if (L.sway) rz = Math.sin(ph * Math.PI) * L.sway;
  if (mode === 'walk' && s.q > 0) {   // 待機の しぐさ
    const u = 1 - s.q;
    if (d.quirk === 'blink') { if (u > .36 && u < .64) f = 4; }
    else if (d.quirk === 'sniff') { f = (t * 9 | 0) & 1 ? 4 : 0; rx = .05; }                  // 鼻を くんくん
    else if (d.quirk === 'click') f = (t * 7 | 0) & 1 ? 4 : 0;                          // はさみを カチカチ
    else if (d.quirk === 'ear') f = u < .25 || (u > .45 && u < .6) ? 4 : 0;             // 耳を ぴくっ（2回）
    else if (d.quirk === 'tilt') rz += Math.sin(u * Math.PI) * .25;                    // 首を かしげる
  }
  const kind = d.act === 'charge' ? 'charge' : d.act === 'shoot' ? 'aim' : A.kind;
  if (mode === 'wind') {
    const e = ease(Math.min(1, k * 1.4)), w = s.alt ? 5 : 2;
    if (d.act === 'cast') { f = 2; rx = -.16 * e; y += .1 * e; }
    else if (kind === 'charge') { f = (t * 8 | 0) & 1 ? 2 : 3; rx = .12; oz = -.06 * e; sx = 1.05; }        // 前足を 踏み鳴らす・頭を 下げる
    else if (kind === 'dive') { oz = -.5 * e; y += .15 * e; rx = -.4 * e; f = (t * 30 | 0) & 1; }       // うしろへ ひく
    else if (kind === 'pinch' || kind === 'sting' || kind === 'bite') { f = w; rx = -.1 * e; sy = 1 + .05 * e; rz += Math.sin(t * 40) * .02 * e; }
    else if (kind === 'pounce') { f = 2; sy = 1 - .2 * e; sx = 1 + .08 * e; oz = -.08 * e; }            // 低く かまえる
    else if (kind === 'leap') { f = 2; sy = 1 - .3 * e; sx = 1 + .15 * e; y = 0; }                    // ちぢむ
    else if (kind === 'slam') { f = 2; rx = -.18 * e; sy = 1 + .05 * e; rz += Math.sin(t * 30) * .015 * e; }   // 腕を ふり上げる
    else if (kind === 'aim') { if (d.poses?.wind) f = 2; sx = 1 + .14 * e; sy = 1 - .1 * e; }                                    // ぷくっ
  } else if (mode === 'hit') {
    const j = Math.sin(Math.min(1, k) * Math.PI);
    if (d.act === 'cast') { f = 3; rx = .2 * (1 - k); }
    else if (kind === 'dive') { rx = .5; y = Math.max(.25, y - .2); f = (t * 30 | 0) & 1; }
    else if (kind === 'pinch' || kind === 'bite') { f = 3; oz = .12 * (1 - k); }
    else if (kind === 'sting') { f = 6; rx = .1; }
    else if (kind === 'pounce') { f = 3; y = j * (A.hop || .3); rx = -.25 + .5 * k; }
    else if (kind === 'leap') { f = 3; y = j * (A.hop || .5); rx = -.2 + .4 * k; sy = 1 + .1 * j; }
    else if (kind === 'slam') { f = 3; rx = .22; sy = k < .3 ? .9 : 1; }
  } else if (mode === 'dash') { rx = .1; }
  else if (mode === 'rear') { const u = ease(Math.min(1, k * 1.6)); f = 2; rx = -.32 * u; y += .12 * u; oz = -.05 * u; }   // 前足を 上げる（輪が 広がりきるまで）
  else if (mode === 'sniff') { const r = 1 - k; f = (t * 9 | 0) & 1 ? 4 : 0; ry += Math.sin(t * 16) * .22 * r; rx = .06; }   // 鼻を ふる（すき）
  else if (mode === 'rec') { const r = 1 - k; rz += Math.sin(t * 18) * .05 * r; if (kind === 'slam') { f = 3; rx = .22 * r; } }
  // よろめき（当たった とき）：ぎゅっと つぶれて ゆれる
  if (s.st > 0) { const h = s.st; sx *= 1 + .15 * h; sy *= 1 - .15 * h; rz += Math.sin(t * 50) * .1 * h; }
  // たおれ方（流血なし・最後は 淡い つぶで 消える〔game/enemies.js〕）
  if (s.dead != null) {
    const u = s.dead, sh = u > .5 ? 1 - (u - .5) / .5 : 1;
    if (d.die === 'pop') { ry = u * 14; y += u * .35; const g = u < .3 ? 1 + u * .6 : sh * 1.18; sx = sy = g; }
    else if (d.die === 'flip') { rz = Math.PI * ease(Math.min(1, u / .35)); y = Math.sin(Math.min(1, u / .35) * Math.PI) * .28 + .12 * Math.min(1, u / .35); f = (t * 16 | 0) & 1; sx = sy = sh; }
    else if (d.die === 'crumble') { f = 3; sy = 1 - .65 * u; sx = 1 + .15 * u; rx = .1 * u; y -= .08 * u; }
    else { const side = (s.seed || 0) > .5 ? 1 : -1; rz = side * 1.55 * ease(Math.min(1, u / .3)); y = Math.sin(Math.min(1, u / .3) * Math.PI) * .2; f = (t * 14 | 0) & 1; sx = sy = sh; }
    if (d.die !== 'crumble') sx = sy = Math.max(.001, sx);
  }
  M.f = f; M.y = y; M.sx = sx; M.sy = sy; M.rx = rx; M.rz = rz; M.ry = ry; M.oz = oz; return M;   // 毎こま 同じ 入れ物（ごみを 出さない）
}

// 見本用：箱で 組んだ 1体（こま 7つを 切りかえる）。cyc：歩く → しぐさ → 予備動作 → 攻撃 → もどる を くりかえす
// fixed：'wind'／'hit'／'wind2'／'hit2'／'quirk'／'dead' で その 形に 止める（予備動作の 見本）
export function foeModel(k, fixed = '') {
  if (FOES[k].boss) return rigModel(k, FOES[k], fixed);
  const d = FOES[k], pal = foePal(k), g = new T.Group(), body = new T.Group(); body.rotation.order = 'YXZ'; g.add(body);
  const frames = foeFrames(d).map(m => { const f = new T.Group(); for (const b of m) bx(f, b[0], b[1], b[2], b[3], b[4], b[5], typeof b[6] === 'string' ? pal[b[6]] ?? 0xff00ff : b[6], null, true); body.add(f); return f; });
  const s = Math.min(1.4, 1.15 / (d.size || 1)); g.scale.setScalar(s); g.rotation.y = -.55;
  const atk = d.act === 'cast' || !!d.atk || d.act === 'charge' || d.act === 'shoot', wind = d.windup ? d.windup : d.atk ? d.atk.wind : .4, alt2 = !!(d.atk && d.atk.alt);
  return {
    g,
    anim(t) {
      let st = { t, mv: true, mode: 'walk', k: 0, alt: false, q: 0, st: 0, dead: null };
      if (fixed) {
        const a = fixed.endsWith('2'), m = fixed.replace('2', '');
        if (m === 'dead') st = { t, mode: 'walk', dead: .3 };
        else if (m === 'quirk') st = { t, mode: 'walk', q: .5 };
        else st = { t, mode: m === 'hit' && d.act === 'charge' ? 'dash' : m, k: m === 'wind' ? .9 : .4, alt: a };
      } else {
        const C = 1.6 + 1 + wind + .4 + .5 + (alt2 ? wind + .9 : 0), u = t % C;
        const seg = [['walk', 1.6], ['q', 1], ['wind', wind], ['hit', .4], ['rec', .5]].concat(alt2 ? [['wind2', wind], ['hit2', .4], ['rec', .5]] : []);
        let a = 0; for (const [m, len] of seg) { if (u < a + len) { const kk = (u - a) / len, al = m.endsWith('2'), mm = m.replace('2', '');
          st = mm === 'q' ? { t, mode: 'walk', q: 1 - kk } : { t, mv: mm === 'walk', mode: atk ? (mm === 'hit' && d.act === 'charge' ? 'dash' : mm) : 'walk', k: kk, alt: al }; break; } a += len; }
      }
      const m = foeMotion(d, st);
      frames.forEach((f, i) => { f.visible = i === m.f; });
      body.position.set(0, m.y, m.oz); body.scale.set(m.sx, m.sy, m.sx); body.rotation.set(m.rx, m.ry, m.rz);
    },
  };
}
