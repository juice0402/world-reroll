// 届いた 相手の 位置を なめらかな 動きに する（計算だけ・three も 通信も 使わない＝node で はかれる：tools/netSmooth.mjs）
// しくみ：① 送った 側の 時計で ならべる ② 通信の ゆれを はかって「どれだけ 前の 姿を 見せるか」を 自動で 決める
//        ③ 見せる 時刻は 少しずつ 速さを 変えて 合わせる（とばない）④ 2つの 位置の あいだは 速さも 使った 曲線
//        ⑤ 次が 届かない ときは 速さで 先へ 進め、届いたら ずれを 少しずつ ならす
const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function createTrack(N) {   // N：data/net.js の NET
  const offs = new Float64Array(80);
  let cursor = 0, buf = [], off = 0, jit = 0, gap = 1 / N.hz, play = null, delay = N.delayMin, ex = 0, ez = 0, px = 0, pz = 0, rx = null, rz = 0, was = false, lastAt = -Infinity;
  const S = { under: 0, delay: 0, jit: 0, n: 0 };   // はかる 用（?net=1 の 札）
  function reset() {
    buf.length = cursor = 0; play = rx = null; was = false; lastAt = -Infinity;
    gap = 1 / N.hz; delay = N.delayMin; off = jit = ex = ez = 0;
    S.n = S.under = S.delay = S.jit = 0;
  }

  // 届いた：m＝{ c 送った 時刻, x, z, f, vx, vz, m 歩いて いる, w, d, r 冒険の 番号 }・now＝受けた 側の 時計（秒）
  function push(m, now) {
    let last = buf[buf.length - 1];
    if (last && (m.r !== last.r || m.c < last.c - 1 || now - lastAt >= N.lost)) {
      reset(); last = null;   // 出撃・読み直し・長い切断。最初の1通から受け入れる
    }
    if (last && m.c <= last.c) {
      // 遅着はゆれの観測にだけ使い、時計・位置・最終受信時刻を戻さない
      if (m.c < last.c) jit = Math.max(jit, now - m.c - off);
      return;
    }
    // 直近80通の最小値。最小を上書きした時だけ全件を調べる。
    const d = now - m.c, expired = offs[cursor];
    offs[cursor] = d;
    cursor = (cursor + 1) % offs.length;
    if (!last || d <= off) off = d;
    else if (S.n >= offs.length && expired === off) {
      off = d;
      for (let i = 0; i < offs.length; i++) if (offs[i] < off) off = offs[i];
    }
    // 一時的な遅れは経過秒で忘れる。静止中の低頻度送信でも、歩行中と同じ速さで戻す
    jit = Math.max(jit * Math.exp(lastAt - now), d - off);
    // 等速時に意図して省いた1便を、回線の遅れとして蓄積しない。
    if (last && m.m && last.m && m.c - last.c < .5 && !last.stride) gap += (m.c - last.c - gap) * .1;
    buf.push(m); if (buf.length > 40) buf.shift(); S.n++;
    lastAt = now;
  }

  // いま 見せる 姿（dt＝前の こまからの 秒）。まだ なければ null
  function sample(now, dt, o = {}) {
    const n = buf.length; if (!n) return null;
    const want = clamp(gap + jit + .01, N.delayMin, N.delayMax);
    delay += (want - delay) * Math.min(1, dt * (want > delay ? 6 : 1));   // ふやすのは 早く・へらすのは ゆっくり
    const target = now - off - delay;
    if (play == null || Math.abs(target - play) > .5) play = target;
    else play += dt * (1 + clamp((target - play) * 2, -.06, .06));   // 見せる 時刻は とばさず、速さを 6％まで 変えて 合わせる
    const z = buf[n - 1]; let under = false;
    if (play >= z.c) {   // 次が まだ：速さで 先へ（N.ahead 秒まで）
      const k = z.m ? Math.min(play - z.c, N.ahead) : 0;
      o.x = z.x + (z.vx || 0) * k; o.z = z.z + (z.vz || 0) * k;
      o.f = z.f; o.m = z.m; o.w = z.w; o.d = z.d;
      under = !!z.m && play - z.c > .02 + (z.stride ? 1 / N.hz : 0);
    } else {
      let i = n - 1; while (i > 0 && buf[i - 1].c > play) i--;
      const a = buf[i - 1] || buf[i], b = buf[i], T = b.c - a.c, k = T > 0 ? clamp((play - a.c) / T, 0, 1) : 1;
      if (T > 0 && T < .3 && a.m && b.m) {   // 速さも 使う 曲線（曲がり角が なめらか）
        const k2 = k * k, k3 = k2 * k, h1 = 2 * k3 - 3 * k2 + 1, h2 = k3 - 2 * k2 + k, h3 = -2 * k3 + 3 * k2, h4 = k3 - k2;
        o.x = h1 * a.x + h2 * T * (a.vx || 0) + h3 * b.x + h4 * T * (b.vx || 0);
        o.z = h1 * a.z + h2 * T * (a.vz || 0) + h3 * b.z + h4 * T * (b.vz || 0);
      } else { o.x = a.x + (b.x - a.x) * k; o.z = a.z + (b.z - a.z) * k; }
      o.f = lerpA(a.f, b.f, k); o.m = b.m; o.w = b.w; o.d = b.d;
    }
    // とびを 出さない：先へ 進めた あとの もどり・間が あいた あとの 追いつきは、ずれとして 持って 少しずつ ならす
    const hop = rx == null ? 0 : Math.hypot(o.x - rx, o.z - rz);
    // 等速の先読みと実際の歩幅が合っているなら、受信再開で1こま足を止めない。
    const matched = was && !under && z.stride && Math.hypot(o.x - rx - (z.vx || 0) * dt,
      o.z - rz - (z.vz || 0) * dt) <= N.strideError;
    if (rx != null && ((was && !under && !matched) || hop > N.vmax * dt + .01)) { ex = px - o.x; ez = pz - o.z; if (Math.hypot(ex, ez) > N.snap) ex = ez = 0; }
    rx = o.x; rz = o.z;
    if (under && !was) S.under++;
    was = under;
    const fade = N.mend / (N.mend + dt); ex *= fade; ez *= fade;
    o.x += ex; o.z += ez; px = o.x; pz = o.z;
    S.delay = delay; S.jit = jit;
    o.hp = z.hp;
    return o;
  }
  // 施錠後に届く停止位置。解除直後に古い歩行経路へ戻らないよう補間もここで終える。
  function stopped() {
    const last = buf[buf.length - 1];
    if (!last || last.m) return null;
    if (buf.length > 1) buf.splice(0, buf.length - 1);
    play = rx = null; ex = ez = 0; was = false;
    return last;
  }
  return { push, sample, stopped, reset, stat: S, age: now => now - lastAt, run: () => buf.length ? buf[buf.length - 1].r : -1 };
}

// 毎回、単独で読める絶対位置を送る。p5の受け側が0として扱う項目だけ省ける
const r2 = v => Math.round(v * 100) / 100;
export function createSender(N) {
  let left = 0, wasMove = false, wasDown = false, wasWarp = false, lx, lz, vx = 0, vz = 0;
  return (P, dt, now, run, withSnapshot = false) => {
    const { x, z } = P.pos, down = !!P.down, move = !!P.moving && !down;
    // 床の作り直しなどで置き直した距離を歩行速度として先読みしない。
    const warp = lx != null && (x - lx) ** 2 + (z - lz) ** 2 > (N.vmax * dt + .01) ** 2;
    if (!move || !wasMove || warp) vx = vz = 0;
    if (move && !warp && lx != null && dt > 0) {
      const k = Math.min(1, dt * N.hz);
      vx += ((x - lx) / dt - vx) * k; vz += ((z - lz) / dt - vz) * k;
    }
    const change = lx == null || (warp && !wasWarp) || move !== wasMove || down !== wasDown;
    wasWarp = warp; lx = x; lz = z; left -= dt;
    // 敵と歩行の送信周期がずれた時だけ位置を前倒し。同じこまに合わせ、次の定期便まで待たせない。
    const align = move && withSnapshot && left > 1e-9;
    if (!change && !align && left > 1e-9) return null;
    const interval = 1 / (move ? N.hz : N.idleHz);
    left = change || align ? interval : Math.max(0, left + interval);
    wasMove = move; wasDown = down;
    return { c: Math.round(now * 1000) / 1000, x: r2(x), z: r2(z), f: r2(P.face),
      vx: r2(vx) || undefined, vz: r2(vz) || undefined, m: move ? 1 : undefined,
      w: r2(P.swing) || undefined, d: down ? 1 : undefined, r: run };
  };
}
