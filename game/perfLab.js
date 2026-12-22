// ?perf=2 の 自動しんだん（重い 原因さがし・ふだんは 動かない）：戦闘で 歩いて いる 間、3D の 描き方を 短い 区間ごとに 切りかえて こまの 速さを くらべる。
// 場面の ぶれを ならす ため、1つの 止め方を 短く（THRIFT.labSec 秒）はかって 何まわりも くり返す。まわるたびに 順番を ずらして 逆に する。
// 変えるのは 見た目だけ（計算・当たり・通信・セーブは その まま）。記録は 端末の メモリだけ。時間は 実時間（rAF の 時刻の 差）。表を 書くのは 1まわりごと
import { ctx } from './state.js';
import { THRIFT as V } from './data/tune.js';

// 名前・変え方の しるし（下の apply）
const CASES = [
  ['ふつう', ''],
  ['3D ×0.85', 'r.85'],
  ['3D ×0.75', 'r.75'],
  ['3D ×0.5', 'r.5'],
  ['影の 絵 半分', 'map'],
  ['影 2こまに 1回', 'skip'],
  ['影 なし', 'shade'],
  ['札と 絵 ぜんぶ なし', 'dom'],
  ['3D を 描かない', 'still'],
];
const CSS = '#app.labdom>:not(#stage){display:none!important}';

export function perfLab() {
  const app = document.getElementById('app'), el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 44px);pointer-events:none;white-space:pre;background:#132337e6;color:#fff;padding:6px 9px;border-radius:6px;font:12px/1.5 monospace;z-index:30';
  document.head.appendChild(document.createElement('style')).textContent = CSS;
  document.body.append(el);
  const sums = CASES.map(() => ({ wins: [], gaps: [] })), all = { n: 0, lag: 0, work: 0, draw: 0, raf: 0, ms: 0 };
  const r = ctx.stage.renderer, raw = r.render.bind(r), sun = ctx.stage.sun, size0 = sun.shadow.mapSize.x, aa = r.getContext().getContextAttributes().antialias;
  let round = 0, at = 0, cur = 0, warm = V.labWarm, took = 0, winN = 0, last, ratio = 1, still = false, skip = false, odd = false, drawMs = 0, rafN = 0, lag = 0;
  r.render = (s, c) => {   // 描く 指示に かかった ms・影を 1回おきに する ときは ここで 止める
    if (still) return;
    if (skip && (odd = !odd)) r.shadowMap.needsUpdate = false;
    const t = performance.now(); raw(s, c); drawMs += performance.now() - t;
  };
  // ゲームの こまより 先に 走る（main.js の はじめの rAF より 前に たのむ）＝rAF の 時刻から 呼ばれる までの 待ちが わかる
  (function count(now) { if (now) { rafN++; lag = performance.now() - now; } requestAnimationFrame(count); })(0);

  // 1まわりの 順番：まわるたびに 3つ ずらして、奇数の まわりは 逆から（前の 止め方の 影響と 場面の かたよりを ならす）
  const order = n => { const a = CASES.map((_, i) => (i + n * 3) % CASES.length); return n % 2 ? a.reverse() : a; };
  function apply(i, on) {
    const k = CASES[i][1];
    if (k[0] === 'r') r.setPixelRatio(on ? Math.max(.4, ratio * +k.slice(1)) : ratio);
    else if (k === 'map') { const n = on ? size0 / 2 : size0; sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    else if (k === 'skip') skip = on;
    else if (k === 'shade') sun.castShadow = !on;
    else if (k === 'still') still = on;
    else if (k) app.classList.toggle('lab' + k, on);
  }
  const mid = (a, q = .5) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; };
  function show() {
    const d = r.domElement, rows = CASES.map(([name], i) => {
      const s = sums[i];
      if (!s.wins.length) return '   —　' + name;
      return String(Math.round(mid(s.wins))).padStart(4) + 'fps（' + Math.round(Math.min(...s.wins)) + '〜' + Math.round(Math.max(...s.wins)) + '）　こまの 間 中央 ' + Math.round(mid(s.gaps)) + '・p95 ' + Math.round(mid(s.gaps, .95)) + 'ms｜' + name;
    });
    const n = Math.max(1, all.n);
    el.textContent = '自動しんだん：歩きつづけてね　' + round + ' まわり おわった（' + V.labRounds + ' まわりで じゅうぶん・とちゅうで 絵が 止まるのは わざと）\n画面 ' + innerWidth + '×' + innerHeight + ' ×' + (devicePixelRatio || 1)
      + '　3D ' + Math.round(d.clientWidth * ratio) + '×' + Math.round(d.clientHeight * ratio) + '（×' + ratio + '）　ふちの なめらかさ ' + (aa ? 'あり' : 'なし') + '　影の 絵 ' + size0
      + '\nrAF ' + Math.round(all.raf * 1000 / Math.max(1, all.ms)) + '/秒　1こま：待ち ' + (all.lag / n).toFixed(1) + '＋計算 ' + ((all.work - all.lag - all.draw) / n).toFixed(1) + '＋描く 指示 ' + (all.draw / n).toFixed(1) + 'ms\n'
      + '中央の fps（区間ごとの 低い〜高い）\n' + rows.join('\n');
  }
  function pause() { last = undefined; drawMs = rafN = 0; }
  function frame(now, moving, paceRatio, work = 0) {
    if (paceRatio !== ratio) { ratio = paceRatio; if (CASES[cur][1][0] === 'r') apply(cur, true); }
    const ms = last === undefined || !moving ? -1 : now - last, draw = drawMs, raf = rafN;
    last = moving ? now : undefined; drawMs = rafN = 0;
    if (ms <= 0 || ms > 1000) return;
    if (warm > 0) { warm -= ms / 1000; return; }
    const s = sums[cur];
    s.gaps.push(ms); took += ms / 1000; winN++;
    all.n++; all.ms += ms; all.raf += raf; all.lag += lag; all.work += work; all.draw += draw;
    if (took < V.labSec) return;
    s.wins.push(winN / took); apply(cur, false);   // 区間 おわり：この 区間の fps を のこして 次へ
    if (++at >= CASES.length) { at = 0; round++; show(); }
    cur = order(round)[at]; apply(cur, true); warm = V.labWarm; took = winN = 0;
  }
  show();
  return { pause, frame };
}
