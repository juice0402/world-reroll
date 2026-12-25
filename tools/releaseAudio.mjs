// WebKit のページ離脱を想定。Blob の再読込を介さず、再生側のバッファを移譲しても保存分は独立。
import assert from 'node:assert/strict';
const events=new EventTarget();
globalThis.addEventListener=events.addEventListener.bind(events);
const { getBytes, rejectTrack }=await import('../game/bgmStore.js');
let n=0;
const cache=new Map();
globalThis.caches={open:async()=>({
  match:async url=>cache.get(url)?.clone(),
  put:async (url,r)=>cache.set(url,r),
  delete:async url=>cache.delete(url)
})};
globalThis.fetch=async (url,{signal})=>{
  signal.throwIfAborted();
  const r=new Response(Uint8Array.of(++n,2,3),{headers:{'Content-Type':'audio/mpeg'}});
  r.blob=()=>{throw Error('ページ離脱時にBlobを読み直せない')};
  return r;
};
const first=await getBytes('field');
structuredClone(first,{transfer:[first]});
assert.deepEqual([...new Uint8Array(await getBytes('field'))],[1,2,3]);
assert.equal(n,1);
rejectTrack('field');
assert.deepEqual([...new Uint8Array(await getBytes('field'))],[2,2,3]);
events.dispatchEvent(new Event('pagehide'));
await assert.rejects(getBytes('boss'),{name:'AbortError'});
events.dispatchEvent(new Event('pageshow'));
assert.deepEqual([...new Uint8Array(await getBytes('boss'))],[3,2,3]);
console.log('OK 音源を一度だけ取得・再生と保存を分離・破損から復旧・画面復帰');

// WebKit の再読込開始と pagehide の間、キャッシュ待ちの取得を通信に進めない。
const turn = () => new Promise(resolve => setTimeout(resolve, 5));
const pending = getBytes('pending');
events.dispatchEvent(new Event('beforeunload'));
await assert.rejects(pending, { name:'AbortError' });
await assert.rejects(getBytes('between'), { name:'AbortError' });
assert.equal(n, 3);
events.dispatchEvent(new Event('pagehide'));
await turn();
await assert.rejects(getBytes('away'), { name:'AbortError' });
events.dispatchEvent(new Event('pageshow'));
assert.equal((await getBytes('back')).byteLength, 3);
// 遷移が取り消されて pagehide が届かなければ読み込みを再開する。
events.dispatchEvent(new Event('beforeunload'));
await turn();
assert.equal((await getBytes('cancelled')).byteLength, 3);
console.log('OK 読み直し開始・画面を離れたまま・復帰・遷移の取消');
