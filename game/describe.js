// 効果の 説明を 表（data/words.js）から 組み立てる（効果の データが 正・文は 手で 書かない）
import { WORDS as W, fill } from './data/words.js';
import { STATS } from './data/stats.js';

const num = v => (Math.round(v * 10) / 10).toString();
const st = s => W.stat[s] || s;

function act(a, ev) {
  const at = a.at === 'target' || (!a.at && (ev === 'hit' || ev === 'kill' || ev === 'status')) ? 'target' : 'self';
  const o = { of: W.of[a.of || 'atk'], pow: a.pow, r: a.r, sec: a.sec };
  if (a.do === 'nova') o.at = at === 'target' ? W.atTarget : '';
  else if (a.do === 'freeze' || a.do === 'poison') o.at = a.r ? fill(W.atArea, { r: a.r }) : at === 'target' ? W.atTargetO : '';
  return fill(W.act[a.do] || a.do, o);
}

// 必殺技の 説明（きっかけ なし）
export const actLine = a => act(a, '');

// 1つの 効果 → 1行
export function line(fx) {
  if (fx.t === 'add') { const u = STATS[fx.s] && STATS[fx.s].u === '%' ? '%' : ''; return fill(W.add, { s: st(fx.s), sign: fx.v < 0 ? '−' : '+', v: num(Math.abs(fx.v)) }) + u; }
  if (fx.t === 'mul') return fill(W.mul, { s: st(fx.s), sign: fx.v < 0 ? '−' : '+', v: num(Math.abs(fx.v)) });
  if (fx.t === 'conv') return fill(W.conv, { from: st(fx.from), to: st(fx.to), v: fx.v });
  if (fx.t === 'vs') return fill(W.vs, { s: st(fx.s), v: fx.v });
  if (fx.t === 'elem') return fill(W.elemFx, { e: W.elem[fx.v] });
  if (fx.t === 'flag') return W.flag[fx.v] || fx.v;
  if (fx.t === 'on') {
    let s = fill(W.ev[fx.ev], { n: fx.every });
    if (fx.need) s = W.need[fx.need] + s;
    if (fx.p) s += ' ' + fill(W.chance, { p: Math.round(fx.p * 100) });
    s += '：' + act(fx.act, fx.ev);
    if (fx.cd) s += '（' + fill(W.cd, { cd: fx.cd }) + '）';
    return s;
  }
  return '';
}
export const lines = list => (list || []).map(line).filter(Boolean);

// ステータスの 見せ方
export function statText(k, v) {
  const u = STATS[k] ? STATS[k].u : '';
  return u === '%' ? Math.round(v) + '%' : u === '.' ? num(v) : Math.round(v).toString();
}
