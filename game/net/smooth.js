// 届いた 相手の 位置を なめらかな 動きに する（計算だけ・three も 通信も 使わない＝node で はかれる：tools/netSmooth.mjs）
// しくみ：① 送った 側の 時計で ならべる ② 通信の ゆれを はかって「どれだけ 前の 姿を 見せるか」を 自動で 決める
//        ③ 見せる 時刻は 少しずつ 速さを 変えて 合わせる（とばない）④ 2つの 位置の あいだは 速さも 使った 曲線
//        ⑤ 次が 届かない ときは 速さで 先へ 進め、届いたら ずれを 少しずつ ならす
const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function createTrack(N) {   // N：data/net.js の NET
  let buf = [], offs = [], off = 0, jit = 0, gap = 1 / N.hz, play = null, delay = N.delayMin, ex = 0, ez = 0, px = 0, pz = 0, rx = null, rz = 0, was = false, lastAt = -9;
  const S = { under: 0, delay: 0, jit: 0, n: 0 };   // はかる 用（?net=1 の 札）
  function reset() { buf = []; offs = []; play = null; jit = 0; ex = ez = 0; rx = null; was = false; }

  // 届いた：m＝{ c 送った 時刻, x, z, f, vx, vz, m 歩いて いる, w, d, r 冒険の 番号 }・now＝受けた 側の 時計（秒）
  function push(m, now) {
    const last = buf[buf.length - 1];
    if (last && (m.r !== last.r || m.c < last.c - 1)) reset();   // 新しい 冒険・相手が 読みこみ直した
    const d = now - m.c; offs.push(d); if (offs.length > 80) offs.shift();
    off = Math.min(...offs);   // 時計の ずれ＋いちばん 速い 通信（ここ 数秒の 最小）
    jit = Math.max(jit * .985, d - off);   // ゆれ：大きい ときに すぐ 上がり、ゆっくり 下がる
    if (!last || m.c > last.c) {
      if (last && m.m && last.m && m.c - last.c < .5) gap += (m.c - last.c - gap) * .1;   // 届く 間（歩いて いる 間だけ）
      buf.push(m); if (buf.length > 40) buf.shift(); S.n++;
    }
    lastAt = now;
  }

  // いま 見せる 姿（dt＝前の こまからの 秒）。まだ なければ null
  function sample(now, dt) {
    const n = buf.length; if (!n) return null;
    const want = clamp(gap * 1.25 + jit + .01, N.delayMin, N.delayMax);
    delay += (want - delay) * Math.min(1, dt * (want > delay ? 6 : .5));   // ふやすのは 早く・へらすのは ゆっくり
    const target = now - off - delay;
    if (play == null || Math.abs(target - play) > .5) play = target;
    else play += dt * (1 + clamp((target - play) * 2, -.06, .06));   // 見せる 時刻は とばさず、速さを 6％まで 変えて 合わせる
    const z = buf[n - 1]; let o, under = false;
    if (play >= z.c) {   // 次が まだ：速さで 先へ（N.ahead 秒まで）
      const k = z.m ? Math.min(play - z.c, N.ahead) : 0;
      o = { x: z.x + (z.vx || 0) * k, z: z.z + (z.vz || 0) * k, f: z.f, m: z.m, w: z.w, d: z.d }; under = !!z.m && play - z.c > .02;
    } else {
      let i = n - 1; while (i > 0 && buf[i - 1].c > play) i--;
      const a = buf[i - 1] || buf[i], b = buf[i], T = b.c - a.c, k = T > 0 ? clamp((play - a.c) / T, 0, 1) : 1;
      if (T > 0 && T < .3 && a.m && b.m) {   // 速さも 使う 曲線（曲がり角が なめらか）
        const k2 = k * k, k3 = k2 * k, h1 = 2 * k3 - 3 * k2 + 1, h2 = k3 - 2 * k2 + k, h3 = -2 * k3 + 3 * k2, h4 = k3 - k2;
        o = { x: h1 * a.x + h2 * T * (a.vx || 0) + h3 * b.x + h4 * T * (b.vx || 0), z: h1 * a.z + h2 * T * (a.vz || 0) + h3 * b.z + h4 * T * (b.vz || 0) };
      } else o = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
      o.f = lerpA(a.f, b.f, k); o.m = b.m; o.w = b.w; o.d = b.d;
    }
    // とびを 出さない：先へ 進めた あとの もどり・間が あいた あとの 追いつきは、ずれとして 持って 少しずつ ならす
    const hop = rx == null ? 0 : Math.hypot(o.x - rx, o.z - rz);
    if (rx != null && ((was && !under) || hop > N.vmax * dt + .01)) { ex = px - o.x; ez = pz - o.z; if (Math.hypot(ex, ez) > N.snap) ex = ez = 0; }
    rx = o.x; rz = o.z;
    if (under && !was) S.under++;
    was = under;
    const fade = Math.exp(-dt / N.mend); ex *= fade; ez *= fade;
    o.x += ex; o.z += ez; px = o.x; pz = o.z;
    S.delay = delay; S.jit = jit;
    return o;
  }
  return { push, sample, reset, stat: S, age: now => now - lastAt, run: () => buf.length ? buf[buf.length - 1].r : -1 };
}
