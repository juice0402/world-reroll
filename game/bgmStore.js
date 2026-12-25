// 曲の 取り方：一度 落とした 曲は 端末に とって おく（Cache Storage）。2回目からは 通信しない
// 入れ物が 使えない（古い ブラウザ・プライベート・容量切れ）ときは、ふつうに 取るだけ
import { BGM } from './data/bgm.js';

// ページを 閉じる・読み直す ときは、とちゅうの 取りこみを 止める（読み直しの しゅんかんの 読みこみエラーを 出さない）
let stop = new AbortController();
export function stopTrackLoads() { stop.abort(); }
if (typeof addEventListener === 'function') {
  // WebKit では pagehide より先に旧ページの通信が拒まれる。
  // 遷移を取り消したときだけ、同じページで次の取得を許す。
  let leaving = null;
  addEventListener('beforeunload', () => {
    if (stop.signal.aborted) return;
    const current = leaving = stop;
    stopTrackLoads();
    setTimeout(() => {
      if (leaving === current && stop === current) stop = new AbortController();
    }, 0);
  });
  addEventListener('pagehide', () => { leaving = null; stopTrackLoads(); });
  addEventListener('pageshow', () => { if (stop.signal.aborted) stop = new AbortController(); });
}

// 音声デコーダーが拒んだデータは次の試行に使わない。通信中断だけなら保存を消さない。
const suspect = new Set();
export function rejectTrack(url) {
  if (stop.signal.aborted) return;
  suspect.add(url);
}
// Cache Storage の待ち時間にページが閉じたら、次の処理や通信を始めない。
function active(signal) {
  if (signal.aborted) throw new DOMException('page hidden','AbortError');
}
export async function getBytes(url) {
  const signal = stop.signal;
  active(signal);
  let box = null;
  try {
    box = await caches.open(BGM.store);
    active(signal);
    if (suspect.has(url)) { await box.delete(url); active(signal); }
    const hit = suspect.has(url) ? null : await box.match(url);
    if (hit) {
      active(signal);
      const data=await hit.arrayBuffer();
      active(signal);
      return data;
    }
  } catch (e) { box = null; }
  active(signal);
  const r = await fetch(url, { signal, cache: suspect.has(url) ? 'reload' : 'default' });
  active(signal);
  if (!r.ok) throw new Error(r.status + ' ' + url);
  // WebKitではページを閉じる途中のBlob再読込が失敗する。通信から直接1回だけ読む。
  const bytes = await r.arrayBuffer();
  active(signal);
  if (bytes.byteLength) {
    // Responseはバイト列をコピーするので、この後デコーダーに渡しても保存分は残る。
    if (box) {
      try { box.put(url,new Response(bytes,{headers:{'Content-Type':r.headers.get('Content-Type') || 'audio/mpeg'}})).catch(()=>{}); }
      catch { /* 保存できなくても再生は続ける */ }
    }
    suspect.delete(url);
  }
  return bytes;
}
// 名前の ちがう 古い 入れ物を 片づける（BGM.store を 上げた あと）
export function sweepStore() {
  try { caches.keys().then(ks => ks.forEach(k => { if (k.startsWith('reroll-bgm-') && k !== BGM.store) caches.delete(k); })).catch(() => {}); } catch (e) { /* なにもしない */ }
}
