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
    if (s.i === 0 && s.R) batch = { g, n, of: s.of, R: s.R, next: 0, foes: [], kills: [] };
    if (!batch || batch.g !== g || batch.n !== n || batch.of !== s.of || batch.next !== s.i) {
      batch = null;
      return;
    }
    batch.foes.push(...s.foes);
    batch.kills.push(...s.kills);
    if (++batch.next === batch.of) {
      const complete = batch;
      batch = null;
      return complete;
    }
  };
}
