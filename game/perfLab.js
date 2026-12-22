// ?perf=2 の 自動しんだん（重い 原因さがし・ふだんは 動かない）：戦闘で 歩いて いる 間、見た目の 部品を 1つずつ 止めて こまの 速さを くらべる。
// 止めるのは 見た目だけ（計算・当たり・通信・セーブは その まま）。記録は 端末の メモリだけ。数は data/tune.js の THRIFT.labSec・labWarm
// 時間は ぜんぶ 実時間（rAF の 時刻の 差）。表を 書きかえるのは 止め方を 切りかえる ときだけ（はかって いる 間は DOM を さわらない）
import { ctx } from './state.js';
import { THRIFT as V } from './data/tune.js';

// 名前・止め方の しるし（下の apply）
const CASES = [
  ['ふつう', ''],
  ['ふちの 光 なし', 'vig'],
  ['札と スティック なし', 'hud'],
  ['2D の 絵を かくす', 'art'],
  ['2D の 絵を 描かない', 'ink'],
  ['札と 絵 ぜんぶ なし', 'dom'],
  ['3D を 半分の こまかさ', 'half'],
  ['影 なし', 'shade'],
  ['3D を 描かない', 'still'],
  ['3D を 描かない＋札と 絵 なし', 'still dom'],
  ['ふつう（さいご）', ''],
];
const CSS = '#app.labvig #vig{display:none}'
  + '#app.labhud>:not(#stage):not(#vig):not(canvas){display:none!important}'
  + '#app.labart canvas{display:none!important}#app.labart #stage canvas{display:block!important}'
  + '#app.labdom>:not(#stage){display:none!important}';
const INK = ['clearRect', 'fillRect', 'strokeRect', 'fill', 'stroke', 'drawImage', 'fillText', 'strokeText'];   // 2D の 絵で 点を ぬる 命令

export function perfLab() {
  const app = document.getElementById('app'), el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 44px);pointer-events:none;white-space:pre;background:#132337e6;color:#fff;padding:6px 9px;border-radius:6px;font:12px/1.5 monospace;z-index:30';
  document.head.appendChild(document.createElement('style')).textContent = CSS;
  document.body.append(el);
  const sums = CASES.map(() => ({ gaps: [], ms: 0, raf: 0, drew: 0, lag: 0, work: 0, draw: 0 }));
  const r = ctx.stage.renderer, raw = r.render.bind(r), P2 = CanvasRenderingContext2D.prototype, kept = {};
  let cur = 0, warm = V.labWarm, took = 0, last, ratio = 1, still = false, drawMs = 0, drew = 0, rafN = 0, lag = 0;
  r.render = (s, c) => { if (still) return; const t = performance.now(); raw(s, c); drawMs += performance.now() - t; drew++; };   // 描く 指示に かかった ms と 回数
  // ゲームの こまより 先に 走る（main.js の はじめの rAF より 前に たのむ）＝rAF の 時刻から 呼ばれる までの 待ちが わかる
  (function count(now) { if (now) { rafN++; lag = performance.now() - now; } requestAnimationFrame(count); })(0);

  function apply(i, on) {
    for (const k of CASES[i][1].split(' ')) {
      if (k === 'half') r.setPixelRatio(on ? Math.max(.5, ratio / 2) : ratio);
      else if (k === 'shade') ctx.stage.sun.castShadow = !on;
      else if (k === 'still') still = on;
      else if (k === 'ink') for (const f of INK) { if (on) { kept[f] = P2[f]; P2[f] = () => {}; } else if (kept[f]) P2[f] = kept[f]; }
      else if (k) app.classList.toggle('lab' + k, on);
    }
  }
  const at = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))];
  function show() {
    const d = r.domElement, rows = CASES.map(([name], i) => {
      const s = sums[i], n = s.gaps.length, mark = i === cur ? '▶' : '　';
      if (!n) return mark + '  — 　' + name;
      const a = s.gaps.slice().sort((x, y) => x - y), sec = s.ms / 1000, js = (s.work - s.lag) / n, draw = s.draw / n;
      return mark + String(Math.round(n / sec)).padStart(3) + 'fps　中央 ' + Math.round(at(a, .5)) + '・p95 ' + Math.round(at(a, .95)) + '・最大 ' + Math.round(a[n - 1])
        + 'ms｜rAF ' + Math.round(s.raf / sec) + '・描いた ' + Math.round(s.drew / sec) + '/秒｜待ち ' + (s.lag / n).toFixed(1) + '＋計算 ' + (js - draw).toFixed(1) + '＋描く ' + draw.toFixed(1) + 'ms｜' + name;
    });
    el.textContent = '自動しんだん：歩きつづけてね（▶ が ひとまわりで おわり・とちゅうで 絵が 止まるのは わざと）\n画面 ' + innerWidth + '×' + innerHeight + ' ×' + (devicePixelRatio || 1)
      + '　3D ' + d.width + '×' + d.height + '（×' + ratio + '）\n' + rows.join('\n');
  }
  function pause() { last = undefined; drawMs = drew = rafN = 0; }
  function frame(now, moving, paceRatio, work = 0) {
    if (paceRatio !== ratio) { ratio = paceRatio; if (CASES[cur][1] === 'half') apply(cur, true); else show(); }
    const ms = last === undefined || !moving ? -1 : now - last, draw = drawMs, n = drew, raf = rafN;
    last = moving ? now : undefined; drawMs = drew = rafN = 0;
    if (ms <= 0 || ms > 1000) return;
    if (warm > 0) { warm -= ms / 1000; return; }
    const s = sums[cur];
    s.gaps.push(ms); s.ms += ms; s.raf += raf; s.drew += n; s.lag += lag; s.work += work; s.draw += draw;
    took += ms / 1000;
    if (took >= V.labSec) { apply(cur, false); cur = (cur + 1) % CASES.length; apply(cur, true); warm = V.labWarm; took = 0; show(); }
  }
  show();
  return { pause, frame };
}
