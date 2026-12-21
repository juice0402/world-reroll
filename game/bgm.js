// 曲（BGM）：場面を 見て 流す 曲を 決める。曲の 表は data/bgm.js・鳴らすのは engine/audio.js の music
// ・起動で 読まない。いま 要る 曲だけ 取り、読めてから 切りかえる（読めなければ 前の 曲を つづける）
// ・持つのは「いまの 曲＋次に 来そうな 1曲」だけ（2分の 曲は 広げると 約 40MB）。ほかは 鳴りやんだら 手放す
// ・フィールドは ボスまでの 10ロールごとに 曲が かわる（順番は 冒険の シードで まぜる＝ペアの 2人は 同じ 曲）
// ・界主の 3択から 組み上がりまでは 静かに して、界主が 出たら 専用の 曲
import { ctx } from './state.js';
import { SAVE } from './build.js';
import { BOSSES } from './data/bosses.js';
import { interval } from './difficulty.js';
import { BGM, BGM_FILES } from './data/bgm.js';
import { sweepStore } from './bgmStore.js';

// シードで まぜた 順番（同じ シードなら 同じ 順）
export function order(ids, seed) {
  const a = ids.slice(); let s = (seed >>> 0) || 1;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// ロール roll の フィールドの 曲（seed＝冒険の シード）
export function fieldOf(roll, seed) {
  const seg = Math.floor(roll / interval), k = BGM.field.reduce((m, f, i) => (roll >= f.from ? i : m), 0), ids = BGM.field[k].ids;
  return order(ids, seed + k * 7919)[seg % ids.length];
}
// 界主 id の 曲
export function bossOf(id) {
  if (BGM.boss[id]) return BGM.boss[id];
  const all = Object.keys(BOSSES), i = Math.max(0, all.indexOf(id));
  return BGM.bossAny[i % BGM.bossAny.length];
}
// 拠点の ページ p（shop＝ひらいて いる お店）の 曲。lost＝前の 冒険が 冒険終了
export function baseOf(p, shop, lost) {
  const kind = BGM.pages[p] || 'other';
  if (kind === 'home') return lost ? BGM.home.yu : BGM.home.asa;
  if (kind === 'pair') return 'pair';
  if (kind === 'shop') return BGM.shops[shop] || BGM.shops.smith;
  return BGM.other;
}
// 戦いの 曲：{ name（null＝静かに）, fade, next（先に 読んで おく 曲）}
export function battleOf(R, practice) {
  if (practice || !R) return { name: BGM.practice, fade: BGM.fade.base, next: null };
  const F = BGM.fade, field = fieldOf(R.roll, R.base);
  if (R.phase === 'boss') return { name: bossOf(R.pick), fade: F.boss, next: fieldOf(R.roll + 1, R.base) };
  const choosing = !R.post && R.phase === 'warn' && R.cands && BOSSES[R.cands[0]];
  const coming = !R.post && BOSSES[R.pick] && (R.phase === 'escape' || R.phase === 'fall' || R.phase === 'build');
  if (choosing || coming) return { name: null, fade: F.hush, next: coming ? bossOf(R.pick) : null };
  return { name: field, fade: F.field, next: null };
}
function scene() {
  if (ctx.mode === 'battle') return battleOf(ctx.R, ctx.practice);
  const b = document.getElementById('base'), lost = !!(SAVE.last && SAVE.last.ok === false);
  if (ctx.mode !== 'gal' && (!b || b.hidden || !b.dataset.p)) return null;   // 拠点の ページが まだ 決まって いない（起動の とちゅう）：曲を えらばない
  return { name: baseOf(ctx.mode === 'gal' ? '' : b.dataset.p, b && b.dataset.shop, lost), fade: BGM.fade.base, next: null };
}

let A = null, asked, blockUntil = 0;
function go(name, fade) {
  asked = name;
  if (!name || !A.live()) { A.music(name, fade); return; }   // 静かに する・まだ 鳴らせない（最初の タッチで エンジンが 読んで 鳴らす）
  A.warm(name).then(b => {
    if (asked !== name) return;
    if (b) A.music(name, fade);
    else { A.drop(name); asked = undefined; blockUntil = performance.now() + BGM.retry * 1000; }   // 読めなかった：前の 曲の まま・少し あとで もう一度
  });
}
function tick() {
  if (!ctx.mode || performance.now() < blockUntil) return;
  const s = scene();
  if (!s || !(s.name === null || BGM_FILES[s.name])) return;
  if (s.name !== asked) go(s.name, s.fade);
  if (!A.live()) return;
  if (s.next && BGM_FILES[s.next]) A.warm(s.next);
  for (const k of A.held()) if (k !== asked && k !== s.next && k !== A.wanted()) A.drop(k);
}
export function startBgm(audio) {
  A = audio; if (typeof location === 'undefined') return;   // 画面を 開かない 点検（node）では 動かさない
  sweepStore(); setInterval(tick, BGM.every * 1000);
  if (window.__DEV__ || /[?&]dev=1/.test(location.search)) window.__bgm = () => ({ asked, want: A.wanted(), held: A.held(), live: A.live() });
}
