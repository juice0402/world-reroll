// ハート（claude/code-rules.md の J）：ペアの 出撃にだけ かかる・1人ずつ 自分の ぶん・ソロは かからない。
// へる：ペアで 始めた 冒険が「たおれた まま」終わった とき 1こ（main.js の finishRun → ctx.onRunEnd。帰還・生きて いて 終了は へらない）
// 回復：時計で（冒険中も）・アプリだけ 動画で 全回復。0 の 間は 部屋を 作れない・入れない・出撃を 受けない（pairPage.js の waiting）
// 動画の 橋（アプリの 包みが 用意）：window.APP_AD_REWARD() → 'rewarded'｜'closed'｜'unavailable'・APP_AD_READY・'app-ad'・'app-ad-open'・'app-ad-close'
import { ctx } from './state.js';
import { SAVE } from './build.js';
import { HEART } from './data/heart.js';
import { count, nextIn, spend } from './heartCalc.js';
import { readRecord, writeRecord } from './saveFix.js';
import { audio, soundOpt } from './sound.js';

// 画面の ない 所（node の 点検）でも 読める ように、window と 住所は あるか 見てから。dev の 見方は engine/tunepanel.js と 同じ
const W = typeof window !== 'undefined' ? window : null, Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
const isDev = !!Q && (Q.has('dev') || /dev/.test(location.hash) || !!W.__DEV__);
const forced = !!Q && Q.has('heart');   // ?dev=1 では かけない（点検と 調整の ため）。見る ときは ?dev=1&heart=1
let full = null, adBusy = false, adT = 0, fell = false, changed = null;
export const adCan = () => !!W && typeof W.APP_AD_REWARD === 'function';
export const adReady = () => adCan() && W.APP_AD_READY === true && !adBusy;
export const heartsOn = () => !!W && (HEART.web || adCan()) && (!isDev || forced);
export const heartWatch = f => { changed = f; };

function load() {
  if (full !== null) return full;
  full = 0;
  try { const v = JSON.parse(readRecord(HEART.key) || 'null'); if (v && Number.isFinite(v.full)) full = v.full; } catch (_) { }
  return full;
}
function put(v) { load(); full = v; writeRecord(HEART.key, { full: v }); changed?.(); }
export const heartsNow = (now = Date.now()) => heartsOn() ? count(load(), now) : HEART.max;
export const heartWait = (now = Date.now()) => heartsOn() ? nextIn(load(), now) : 0;

ctx.onRunEnd = kind => {
  if (kind === 'ok' || !ctx.resultRoom || !ctx.P.down || !heartsOn()) return;
  put(spend(load(), Date.now())); fell = true;
};
// へった 知らせを 1回だけ（拠点が 見えてから pairPage.js が 聞く）
export const heartFell = () => { const v = fell; fell = false; return v; };

// 動画を 見る：見終わった ときだけ 全回復。続けて 押しても 1本（返事が 来ない ときは adWaitSec で 押せる ように もどす）
export async function heartAd() {
  if (!adReady()) return 'unavailable';
  adBusy = true; changed?.();
  clearTimeout(adT); adT = setTimeout(() => { adBusy = false; changed?.(); }, HEART.adWaitSec * 1000);
  let r = 'unavailable';
  try { r = await W.APP_AD_REWARD(); } catch (_) { }
  clearTimeout(adT); adBusy = false;
  if (r === 'rewarded') put(0); else changed?.();
  return r;
}
// 動画の 間は 音を 止めて、閉じたら 設定の とおりに もどす（知らせは window でも document でも 受ける）
let quiet = false;
const on = (t, f) => { for (const o of [W, typeof document !== 'undefined' ? document : null]) o?.addEventListener?.(t, f); };   // 点検の かりの window には ない ことが ある
on('app-ad-open', () => { if (!quiet) { quiet = true; audio.setOn(false); } });
on('app-ad-close', () => { if (quiet) { quiet = false; soundOpt(SAVE.opt || {}); } });
on('app-ad', () => changed?.());
if (isDev) W.__heart = n => put(n >= HEART.max ? 0 : Date.now() + (HEART.max - n) * HEART.chargeMin * 60000);   // 点検用：のこりを n こに
