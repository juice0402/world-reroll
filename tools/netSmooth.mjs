// ペアの 相手の 動きの なめらかさを はかる（通信の おくれと ゆれを まねる）：node tools/netSmooth.mjs
// 見る 数：1こまごとの 速さの ぶれ（小さいほど なめらか）・1こまの とび（最大）・本当の 位置との ずれ
import { createTrack } from '../game/net/smooth.js';
import { NET } from '../game/data/net.js';

const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const PATHS = {   // 本当の 動き（秒 → 位置と 速さ）。秒速 6マス
  まっすぐ: t => ({ x: 6 * t, z: 0, vx: 6, vz: 0, m: 1 }),
  円: t => ({ x: 3 * Math.cos(2 * t), z: 3 * Math.sin(2 * t), vx: -6 * Math.sin(2 * t), vz: 6 * Math.cos(2 * t), m: 1 }),
  止まる歩く: t => { const k = Math.floor(t / 1.2), u = t - k * 1.2, go = u < .7; return { x: k * 4.2 + (go ? 6 * u : 4.2), z: 0, vx: go ? 6 : 0, vz: 0, m: go ? 1 : 0 }; },
};
const NETS = {   // おくれ（秒）と ゆれ・まとめて 届く・とぎれ
  'Wi-Fi 良い': r => .02 + r() * .01,
  'スマホ回線': r => .05 + r() * .06,
  'ゆれ 大': r => .06 + (r() < .15 ? .1 + r() * .12 : r() * .05),
  'とぎれ': (r, c) => .05 + r() * .03 + (c % 3 > 2.6 ? 3 - (c % 3) + .05 : 0),   // 3秒ごとに 0.4秒 止まって まとめて 届く
};

function run(path, lat, seed, fps = 60) {
  const r = rng(seed), tr = createTrack(NET), ev = []; let c = 0, prevM = 1;
  let wait = 0;   // 送る 側：こまごとに 見て、歩いて いる 間は hz・止まって いる 間は idleHz・変わった しゅんかんは すぐ（game/mate.js と 同じ）
  for (; c < 14; c += 1 / 60) { const p = path(c); wait -= 1 / 60; if (wait <= 0 || p.m !== prevM) { ev.push({ ...p, c, f: Math.atan2(p.vx, p.vz), r: 1, arr: c + lat(r, c) }); wait = (p.m !== prevM ? 0 : Math.max(wait, -.05)) + 1 / (p.m ? NET.hz : NET.idleHz); } prevM = p.m; }
  ev.sort((a, b) => a.arr - b.arr);
  for (let i = 1; i < ev.length; i++) ev[i].arr = Math.max(ev[i].arr, ev[i - 1].arr);   // 順番は 入れかわらない（WebSocket）
  const dt = 1 / fps, sp = [], err = []; let i = 0, px = null, pz = 0, jump = 0;
  for (let now = 0; now < 14; now += dt) {
    while (i < ev.length && ev[i].arr <= now) tr.push(ev[i++], now + 100);   // 受けた 側の 時計は 100秒 ずれて いる
    const o = tr.sample(now + 100, dt); if (!o) continue;
    if (px != null && now > 3) {
      const v = Math.hypot(o.x - px, o.z - pz) / dt, t = path(now - tr.stat.delay - .03);
      sp.push(v); jump = Math.max(jump, v * dt); err.push(Math.hypot(o.x - t.x, o.z - t.z));
    }
    px = o.x; pz = o.z;
  }
  const mean = sp.reduce((a, b) => a + b) / sp.length, sd = Math.sqrt(sp.reduce((a, b) => a + (b - mean) ** 2, 0) / sp.length);
  return { sd, jump, err: err.reduce((a, b) => a + b) / err.length, delay: tr.stat.delay, under: tr.stat.under };
}

let bad = 0;
for (const [pn, path] of Object.entries(PATHS)) for (const [nn, lat] of Object.entries(NETS)) {
  const rs = [1, 2, 3].map(s => run(path, lat, s * 7919)), avg = k => rs.reduce((a, r) => a + r[k], 0) / rs.length;
  const sd = avg('sd'), jump = Math.max(...rs.map(r => r.jump));
  // まっすぐ・円は 速さが 一定の はず（ぶれ 0.6 まで・とぎれは 1.6 まで）。1こまの とびは 0.45マス まで（秒速 6 の 1こま＝0.1）
  const lim = pn === '止まる歩く' ? 9 : nn === 'とぎれ' ? 1.6 : .6, ok = sd <= lim && jump <= .45;
  if (!ok) bad++;
  console.log(`${ok ? 'OK' : 'NG'} ${pn}・${nn}：速さの ぶれ ${sd.toFixed(2)}・1こまの とび ${jump.toFixed(2)}・ずれ ${avg('err').toFixed(2)}・おくれ ${(avg('delay') * 1000).toFixed(0)}ms・先読み ${avg('under').toFixed(0)}回`);
}
if (bad) { console.error('NG ' + bad); process.exit(1); }
console.log('OK 相手の 動きの なめらかさ');
