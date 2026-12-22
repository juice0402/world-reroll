// ?perf=2 の 自動しんだん（重い 原因さがし・ふだんは 動かない）：戦闘で 歩いて いる 間、見た目の 部品を 1つずつ 止めて こまの 速さを くらべる。
// 止めるのは 見た目だけ（計算・当たり・通信・セーブは その まま）。記録は 端末の メモリだけ。数は data/tune.js の THRIFT.labSec・labWarm
import { ctx } from './state.js';
import { THRIFT as V } from './data/tune.js';

// 名前・#app に つける class（CSS で かくす）か、on／off の 関数
const CASES = [
  ['ふつう', ''],
  ['ふちの 光 なし', 'labVig'],
  ['2D の 絵 なし', 'labArt'],
  ['札と 絵 ぜんぶ なし', 'labDom'],
  ['3D を 半分の こまかさ', 'half'],
  ['影 なし', 'shade'],
];
const CSS = '#app.labVig #vig{display:none}'
  + '#app.labArt canvas{display:none!important}#app.labArt #stage canvas{display:block!important}'
  + '#app.labDom>:not(#stage){display:none!important}';

export function perfLab() {
  const app = document.getElementById('app'), el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 44px);pointer-events:none;white-space:pre;background:#132337e6;color:#fff;padding:6px 9px;border-radius:6px;font:13px/1.5 monospace;z-index:30';
  document.head.appendChild(document.createElement('style')).textContent = CSS;
  document.body.append(el);
  const sums = CASES.map(() => ({ n: 0, ms: 0, work: 0, draw: 0 }));
  const r = ctx.stage.renderer, raw = r.render.bind(r);
  let cur = 0, warm = V.labWarm, took = 0, last, ratio = 1, drawMs = 0, rafN = 0, rafT = 0, rafHz = 0, next = 0;
  r.render = (s, c) => { const t = performance.now(); raw(s, c); drawMs += performance.now() - t; };   // 描く 指示に かかった ms
  (function count(now) { rafN++; if (now - rafT >= 1000) { rafHz = Math.round(rafN * 1000 / (now - rafT)); rafN = 0; rafT = now; } requestAnimationFrame(count); })(0);

  function apply(i, on) {
    const k = CASES[i][1];
    if (k === 'half') r.setPixelRatio(on ? Math.max(.5, ratio / 2) : ratio);
    else if (k === 'shade') ctx.stage.sun.castShadow = !on;
    else if (k) app.classList.toggle(k, on);
  }
  function show() {
    const d = r.domElement, rows = CASES.map(([name], i) => {
      const s = sums[i], mark = i === cur ? '▶' : '　';
      if (!s.n) return mark + ' — 　　　' + name;
      const fps = Math.round(1000 * s.n / s.ms), work = s.work / s.n, draw = s.draw / s.n;
      return mark + String(fps).padStart(3) + 'fps　計算 ' + (work - draw).toFixed(1) + '＋描く ' + draw.toFixed(1) + 'ms　' + name;
    });
    el.textContent = '自動しんだん（歩いて いる 間だけ はかる）\n画面 ' + innerWidth + '×' + innerHeight + ' ×' + (devicePixelRatio || 1)
      + '　3D ' + d.width + '×' + d.height + '（×' + ratio + '）　rAF ' + rafHz + '/秒\n' + rows.join('\n');
  }
  function pause() { last = undefined; drawMs = 0; }
  function frame(now, moving, paceRatio, work = 0) {
    if (paceRatio !== ratio) { ratio = paceRatio; if (CASES[cur][1] === 'half') apply(cur, true); }
    const ms = last === undefined || !moving ? -1 : now - last, draw = drawMs;
    last = moving ? now : undefined; drawMs = 0;
    if (ms > 0 && ms < 1000) {
      if (warm > 0) warm -= ms / 1000;
      else {
        const s = sums[cur]; s.n++; s.ms += ms; s.work += work; s.draw += draw; took += ms / 1000;
        if (took >= V.labSec) { apply(cur, false); cur = (cur + 1) % CASES.length; apply(cur, true); warm = V.labWarm; took = 0; next = 0; }
      }
    }
    if (now >= next) { next = now + V.reportMs; show(); }
  }
  show();
  return { pause, frame };
}
