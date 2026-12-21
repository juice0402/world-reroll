"""曲の ループを 切り直す（koe-irai の ループ版の つなぎ目が 気に なる とき・お金は かからない）。
  python3 tools/bgmLoop.py <koe-irai の 場所> <曲.mp3> <出力.mp3> [BPM] [いちばん 短い 秒=32]
koe-irai の scripts/loop.py は つなぐ 所の 前後 1.5秒を くらべる。ここでは 前後 4秒と 8秒を くらべて、
曲の 中の 本当の くり返しで つなぐ（点が 低い ときは 重ねを 長く）。最後に JSON を 1行（samples ÷ 44100 が data/bgm.js の loop）。"""
import json, sys
import numpy as np

def main():
    koe, src, out = sys.argv[1:4]; bpm = float(sys.argv[4]) if len(sys.argv) > 4 else 120; minsec = float(sys.argv[5]) if len(sys.argv) > 5 else 32
    sys.path.insert(0, koe + '/scripts'); import loop as L
    SR, HOP = L.SR, L.HOP
    x = L.decode(src); mono = x.mean(1); f, rms = L.features(mono)
    sm = np.convolve(rms, np.ones(22) / 22, mode='same'); peak = np.percentile(sm, 95)
    a0 = int(np.where(sm >= peak * 10 ** (-30 / 20))[0][0]); end = int(np.where(sm >= peak * 10 ** (-12 / 20))[0][-1])
    ws = [int(w * SR / HOP) for w in (4, 8)]; first = a0 + max(ws); ssm = f @ f.T; best = (-9, 0, 0)
    for lag in range(int(minsec * SR / HOP), end - first - max(ws)):
        d = np.diagonal(ssm, offset=lag); c = np.concatenate([[0], np.cumsum(d)]); s = np.arange(first, end - lag - max(ws) + 1)
        if len(s) == 0: continue
        sc = sum((c[s + w] - c[s - w]) / (2 * w) for w in ws) / len(ws); i = int(np.argmax(sc))
        if sc[i] > best[0]: best = (float(sc[i]), int(s[i]), int(s[i] + lag))
    score, sf, ef = best
    # 拍と 波の 形を 合わせる（koe-irai の loop.py と 同じ やり方）
    s0 = sf * HOP + L.NFFT // 2; e0 = ef * HOP + L.NFFT // 2; h = 32; span = min(3 * SR, s0 - HOP, len(x) - e0 - 2 * HOP)
    es = L.onset_env(mono, s0 - span, s0 + span, hop=h, nfft=512); ee = L.onset_env(mono, e0 - HOP - span, e0 + HOP + span, hop=h, nfft=512)
    bd, bc = 0, -1e18
    for k in range(0, 2 * HOP // h + 1):
        seg = ee[k:k + len(es)]
        if len(seg) != len(es): break
        cc = float(np.dot(es, seg))
        if cc > bc: bc, bd = cc, k * h - HOP
    e1 = e0 + bd; ref = mono[s0 - 2048:s0]; bd, bc = 0, -1e18
    for d in range(-48, 49):
        seg = mono[e1 + d - 2048:e1 + d]
        if len(seg) == len(ref):
            cc = float(np.dot(ref, seg))
            if cc > bc: bc, bd = cc, d
    e2 = min(len(x), e1 + bd)
    w15 = int(1.5 * SR / HOP); near = float((f[sf - w15:sf + w15] * f[ef - w15:ef + w15]).sum(1).mean())
    xfs = .05 if min(score, near) >= .84 else (.2 if score >= .74 else 60 / bpm); xf = int(xfs * SR)   # 重ね：よく 似て いれば 短く・ちがえば 1拍
    t = np.linspace(0, 1, xf, dtype=np.float32)[:, None]
    fin, fout = (np.sin(t * np.pi / 2), np.cos(t * np.pi / 2)) if xfs > .05 else (.5 - .5 * np.cos(np.pi * t), .5 + .5 * np.cos(np.pi * t))
    lp = x[s0:e2].copy(); lp[-xf:] = x[e2 - xf:e2] * fout + x[s0 - xf:s0] * fin
    L.encode(lp, out, 96)
    print(json.dumps({'start': round(s0 / SR, 3), 'end': round(e2 / SR, 3), 'samples': int(e2 - s0), 'loop': round((e2 - s0) / SR, 5), 'score': round(score, 3), 'near': round(near, 3), 'xfade': round(xfs, 3), 'decoded': len(L.decode(out))}))

if __name__ == '__main__':
    main()
