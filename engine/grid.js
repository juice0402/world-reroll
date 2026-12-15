// ボクセルエンジン：マス目と道さがし
export const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// walk(x,y)：そのマスを歩けるか（ゲームが決める）
export function createGrid(W, H, walk) {
  const g = { W, H, walk };
  g.key = (x, y) => y * W + x;
  g.wx = x => x - W / 2 + .5;
  g.wz = y => y - H / 2 + .5;
  g.inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  g.tileAt = (X, Z) => [Math.max(0, Math.min(W - 1, Math.floor(X + W / 2))), Math.max(0, Math.min(H - 1, Math.floor(Z + H / 2)))];
  g.adj = (x, y) => D4.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => walk(a, b));

  // goals（key の Set）のどれかまでの道。スタートは数えない。行けなければ null
  g.bfs = (sx, sy, goals) => {
    const sk = g.key(sx, sy); if (goals.has(sk)) return [];
    const prev = new Map([[sk, -1]]), q = [sk];
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % W, y = (k / W) | 0;
      for (const [dx, dy] of D4) {
        const nx = x + dx, ny = y + dy; if (!walk(nx, ny)) continue;
        const nk = g.key(nx, ny); if (prev.has(nk)) continue; prev.set(nk, k);
        if (goals.has(nk)) { const path = []; let c = nk; while (c !== sk) { path.unshift([c % W, (c / W) | 0]); c = prev.get(c); } return path; }
        q.push(nk);
      }
    }
    return null;
  };

  // スタートから各マスまでの歩数
  g.distMap = (sx, sy) => {
    const s = g.key(sx, sy), m = new Map([[s, 0]]), q = [s];
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % W, y = (k / W) | 0, d = m.get(k);
      for (const [dx, dy] of D4) {
        const nx = x + dx, ny = y + dy; if (!walk(nx, ny)) continue;
        const nk = g.key(nx, ny); if (m.has(nk)) continue; m.set(nk, d + 1); q.push(nk);
      }
    }
    return m;
  };
  return g;
}
