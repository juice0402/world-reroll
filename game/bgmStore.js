// 曲の 取り方：一度 落とした 曲は 端末に とって おく（Cache Storage）。2回目からは 通信しない
// 入れ物が 使えない（古い ブラウザ・プライベート・容量切れ）ときは、ふつうに 取るだけ
import { BGM } from './data/bgm.js';

// ページを 閉じる・読み直す ときは、とちゅうの 取りこみを 止める（読み直しの しゅんかんの 読みこみエラーを 出さない）
let stop = new AbortController();
if (typeof addEventListener === 'function') {
  addEventListener('pagehide', () => stop.abort());
  addEventListener('pageshow', () => { if (stop.signal.aborted) stop = new AbortController(); });
}

export async function getBytes(url) {
  const signal = stop.signal;
  let box = null;
  try {
    box = await caches.open(BGM.store);
    const hit = await box.match(url);
    if (hit && !signal.aborted) return await hit.arrayBuffer();
  } catch (e) { box = null; }
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(r.status + ' ' + url);
  if (box) box.put(url, r.clone()).catch(() => {});
  return r.arrayBuffer();
}
// 名前の ちがう 古い 入れ物を 片づける（BGM.store を 上げた あと）
export function sweepStore() {
  try { caches.keys().then(ks => ks.forEach(k => { if (k.startsWith('reroll-bgm-') && k !== BGM.store) caches.delete(k); })).catch(() => {}); } catch (e) { /* なにもしない */ }
}
