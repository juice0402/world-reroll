// 曲（BGM）：場面を 見て 流す 曲を 決める。曲の 表は data/bgm.js・鳴らすのは engine/audio.js の music
// ・起動で 読まない。いま 要る 曲だけ 取り、読めてから 切りかえる（読めなければ 前の 曲を つづける）
// ・持つのは「いまの 曲＋次に 来そうな 1曲」だけ（2分の 曲は 広げると 約 40MB）。ほかは 鳴りやんだら 手放す
// ・フィールドは ボスまでの 10ロールごとに 曲が かわる（順番は 冒険の シードで まぜる＝ペアの 2人は 同じ 曲）
// ・界主の 3択から 組み上がりまでは 静かに して、界主が 出たら 専用の 曲
import { ctx } from './state.js';
import { SAVE } from './build.js';
import { BOSSES, RESO } from './data/bosses.js';
import { KING } from './data/legend.js';
import { interval } from './difficulty.js';
import { BGM, BGM_FILES } from './data/bgm.js';
import { sweepStore, rejectTrack } from './bgmStore.js';

const RESO_FOES = Object.values(RESO).map(q => q.foe);
// シードで まぜた 順番（同じ シードなら 同じ 順）
export function order(ids, seed) {
  const a = ids.slice(); let s = (seed >>> 0) || 1;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// ロール roll の フィールドの 曲（seed＝冒険の シード）
const pool = [...BGM.field.flatMap(f => f.ids), ...Object.values(BGM.special)];
let lastSeed, playlist;
export function fieldOf(roll, seed) {
  if (!playlist || lastSeed !== seed) { lastSeed = seed; playlist = order(pool, seed); }
  return playlist[Math.floor(roll / interval) % playlist.length];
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
const alive = o => o.hp > 0 && !o.fall;
// 戦いの 曲：{ name（null＝静かに）, fade, next（先に 読んで おく 曲）}
// env＝{ bigs（大きい 敵）, fest（突発イベント）}。上から 順に：界主 → 界主の 前の 静けさ → 共鳴の 中ボス → 突発イベント → フィールド
export function battleOf(R, practice, env = {}) {
  if (practice || !R) return { name: BGM.practice, fade: BGM.fade.base, next: null };
  const F = BGM.fade, field = fieldOf(R.roll, R.base), bigs = env.bigs || [];
  if (R.phase === 'boss') {
    if (R.pick !== KING) return { name: bossOf(R.pick), fade: F.boss, next: null };
    const k = bigs.find(o => alive(o) && o.big && o.big.boss), late = !!k && k.hp / k.max <= BGM.king.at;   // 裏ボス：体力で 前半 → 追いこみ
    return { name: late ? BGM.king.b : BGM.king.a, fade: F.boss, next: late ? null : BGM.king.b };
  }
  const choosing = !R.post && R.phase === 'warn' && R.cands && BOSSES[R.cands[0]];
  const coming = !R.post && BOSSES[R.pick] && (R.phase === 'escape' || R.phase === 'fall' || R.phase === 'build');
  if (choosing || coming) return { name: null, fade: F.hush, next: coming ? (R.pick === KING ? BGM.king.a : bossOf(R.pick)) : null };
  if (R.post) return { name: field, fade: F.field, next: null };
  const mid = bigs.find(o => alive(o) && o.big && o.big.reso);
  if (mid) return { name: BGM.reso[Math.max(0, RESO_FOES.indexOf(mid.k)) % BGM.reso.length], fade: F.boss, next: null, keep: field };
  const fe = env.fest;
  if (fe && fe.started != null && fe.ids && fe.ids.some(id => id !== 'phoenix' && fe.active[id] > 0)) return { name: BGM.event, fade: F.event, next: null, keep: field };
  return { name: field, fade: F.field, next: null };
}
let wasBattle = false, jingleUntil = 0;
function scene() {
  const now = performance.now();
  if (ctx.mode === 'battle') { wasBattle = !ctx.practice; jingleUntil = 0; return battleOf(ctx.R, ctx.practice, { bigs: ctx.bigs, fest: ctx.fest }); }
  const b = document.getElementById('base'), lost = !!(SAVE.last && SAVE.last.ok === false);
  // 冒険の あとの 画面：ジングルを 1回。鳴って いる 間は 曲を 止める（ほかの ページへ 行っても 終わるまで 静か）
  if (wasBattle && b && !b.hidden && b.dataset.p === 'res') {
    wasBattle = false; const j = lost ? BGM.jingle.lose : BGM.jingle.win;
    if (A.live() && BGM_FILES[j]) {
      const until = jingleUntil = now + BGM_FILES[j].once * 1000;
      warm(j).then(buf => {
        if (until !== jingleUntil) return;
        if (buf && performance.now() < until) A.jingle(j);
        else jingleUntil = 0;
      });
    }
  } else if (ctx.mode === 'base' && b && !b.hidden && b.dataset.p) wasBattle = false;
  if (now < jingleUntil) return { name: null, fade: BGM.fade.jingle, next: null, keep: lost ? BGM.jingle.lose : BGM.jingle.win };
  if (ctx.mode !== 'gal' && (!b || b.hidden || !b.dataset.p)) return null;   // 拠点の ページが まだ 決まって いない（起動の とちゅう）：曲を えらばない
  return { name: baseOf(ctx.mode === 'gal' ? '' : b.dataset.p, b && b.dataset.shop, lost), fade: BGM.fade.base, next: null };
}

let A = null, asked, gearCandidate = false;
const retryAt = new Map(), pending = new Map();
function warm(name) {
  if (pending.has(name)) return pending.get(name);
  const job = A.warm(name).then(buf => {
    pending.delete(name);
    if (!buf) {
      rejectTrack(BGM_FILES[name].f); A.drop(name);
      retryAt.set(name, performance.now() + BGM.retry * 1000);
    } else retryAt.delete(name);
    return buf;
  });
  pending.set(name, job);
  return job;
}
function go(name, fade) {
  asked = name;
  if (!name || !A.live()) { A.music(name, fade); return; }   // 静かに する・まだ 鳴らせない（最初の タッチで エンジンが 読んで 鳴らす）
  warm(name).then(b => {
    if (asked !== name) return;
    if (b) A.music(name, fade);
    else asked = undefined;   // 読めなかった：前の 曲の まま・少し あとで もう一度
  });
}
function tick() {
  if (!ctx.mode || document.hidden) return;
  if (SAVE.opt?.bgm === 0 || SAVE.opt?.snd === 0) {
    if (asked !== null) go(null, BGM.fade.base);
    for (const k of A.held()) if (!pending.has(k)) A.drop(k);
    wasBattle = false; jingleUntil = 0;
    return;
  }
  const s = scene();
  if (!s || !(s.name === null || BGM_FILES[s.name])) return;
  // 装備などを通り過ぎるだけなら取得しない。次の判定まで同じ曲なら開始。
  const gear = ctx.mode === 'base' && s.name === BGM.other;
  const defer = gear && !gearCandidate && s.name !== asked;
  gearCandidate = gear;
  if (defer) { asked = undefined; return; }
  if (s.name !== asked) {
    if (performance.now() < retryAt.get(s.name)) asked = undefined;
    else go(s.name, s.fade);
  }
  if (!A.live()) return;

  const held=A.held();
  let count=held.length;
  for (const k of held) if (!pending.has(k) && k !== asked && k !== s.next && k !== s.keep && k !== A.wanted() && A.drop(k)) count--;
  // 今の曲を優先。前の曲のフェード中に3曲目を展開しない。
  if (s.next && BGM_FILES[s.next] && A.wanted() === s.name && !pending.size &&
      !held.includes(s.next) && count < 2 &&
      performance.now() >= (retryAt.get(s.next) || 0)) warm(s.next);
}
export function startBgm(audio) {
  A = audio; if (typeof location === 'undefined') return;   // 画面を 開かない 点検（node）では 動かさない
  sweepStore(); setInterval(tick, BGM.every * 1000);
  if (window.__DEV__ || /[?&]dev=1/.test(location.search)) window.__bgm = () => ({ asked, want: A.wanted(), held: A.held(), live: A.live() });
}
