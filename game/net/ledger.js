// 進行役が確定した撃破だけを数える。冒険・進行役が変わるまでのメモリ内の控え。
// 普段の k には通し番号だけ足す。復帰時に受け取り済みの番号より後の敵だけ詳しく送る。
export function ledger() {
  let sent = 0, seen = 0, acked = 0;
  const pending = [];
  return {
    record(foe, by) {
      pending.push({ n: ++sent, foe, by });
      return sent;
    },
    ack(n) {
      if (!Number.isSafeInteger(n) || n <= acked || n > sent) return;
      pending.splice(0, n - acked);
      acked = n;
    },
    pending: () => pending,
    seen: () => seen,
    receive(n, apply) {
      if (n <= seen) return true;
      if (n !== seen + 1 || !apply()) return false;
      seen = n;
      return true;
    },
  };
}

// 同じ要求・同じ世界の連続した便が全て届くまで、今の画面には触れない。
export function assemble() {
  let batch;
  return ({ g, n, sy: s }) => {
    if (!Number.isInteger(s.of) || s.of < 1 || !Array.isArray(s.foes) || !Array.isArray(s.kills)) return;
    if (s.i === 0 && s.R) batch = { g, n, of: s.of, R: s.R, next: 0, foes: [], kills: [], loot: [] };
    if (!batch || batch.g !== g || batch.n !== n || batch.of !== s.of || batch.next !== s.i) {
      batch = null;
      return;
    }
    batch.foes.push(...s.foes);
    batch.kills.push(...s.kills);
    if (Array.isArray(s.loot)) batch.loot.push(...s.loot);   // 落とし物の 控え（game/net/loot.js）
    if (++batch.next === batch.of) {
      const complete = batch;
      batch = null;
      return complete;
    }
  };
}

// 便りを 大きさで 分ける（サーバーは 1通 LIMIT.passBytes 字まで・こえた 便りは だまって すてられる）。
// items を JSON の 長さ max と 数 cap で 区切る。順番は そのまま・空の かたまりは 作らない
export function chunks(items, max = 8000, cap = 40) {
  const out = []; let cur = [], size = 0;
  for (const it of items) {
    const n = JSON.stringify(it).length + 1;
    if (cur.length && (size + n > max || cur.length >= cap)) { out.push(cur); cur = []; size = 0; }
    cur.push(it); size += n;
  }
  if (cur.length) out.push(cur);
  return out;
}
