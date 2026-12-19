// 片道40ms、送信順を保つWebSocketの一時停止と復帰。node tools/pairLatency.mjs
import assert from 'node:assert/strict';
import { NET } from '../game/data/net.js';
import { createSender, createTrack } from '../game/net/smooth.js';

// 表示中の座標を送信時刻に逆算する。内部の目標値と実際に描く姿の古さは別
function trace(fps, stall, idle) {
  const tr = createTrack(NET), queue = [], ages = [];
  let last = 0, i = 0, maxHop = 0, prev;
  for (let ms = 0; ms < 13000; ms += 1000 / (idle && ms >= 4000 && ms < 7000 ? NET.idleHz : NET.hz)) {
    const c = ms / 1000, m = !(idle && ms >= 4000 && ms < 7000);
    const x = 6 * (c - (idle ? Math.max(0, Math.min(3, c - 4)) : 0));
    last = Math.max(last, c + .04, stall && ms >= 3600 ? 4.04 : 0);
    queue.push({ arr: last, msg: { x, z: 0, c, f: 0, m, vx: m ? 6 : 0, r: 1 } });
  }
  for (let frame = 0; frame < fps * 13; frame++) {
    const now = frame / fps;
    while (i < queue.length && queue[i].arr <= now) {
      const { arr, msg } = queue[i++]; tr.push(msg, 100 + arr);
    }
    const o = tr.sample(now + 100, 1 / fps);
    if (!o) continue;
    if (prev != null) maxHop = Math.max(maxHop, Math.abs(o.x - prev));
    prev = o.x;
    if (now >= 8 && now < 10) ages.push(1000 * (now - o.x / 6 - (idle ? 3 : 0)));
  }
  assert.ok(maxHop <= 10 / fps, '追いつく時に飛ばない');
  return Math.round(ages.reduce((a, b) => a + b, 0) / ages.length);
}

for (const fps of [30, 60, 120]) {
  const normal = trace(fps, false, false), moving = trace(fps, true, false), idle = trace(fps, true, true);
  console.log(fps, 'fps 表示位置の平均の古さ(ms)', { normal, moving, idle });
  assert.ok(moving <= normal + 35 && idle <= normal + 35);
}

const tr = createTrack(NET);
const point = (r, c, x) => ({ r, c, x, z: 0, f: 0 });
tr.push(point(1, 40, 9), 70);
tr.push(point(1, 40, 11), 70.2);
assert.ok(tr.age(70.2) > .19); // 重複を新着として数えない
tr.push(point(1, 1, 6), 71);
assert.equal(tr.sample(71, .016).x, 6); // 相手が読み直した最初の1通
tr.push(point(2, .1, 2), 72);
assert.equal(tr.sample(72, .016).x, 2);
assert.equal(tr.stat.n, 1);
tr.push(point(2, 5, 4), 77);
assert.equal(tr.sample(77, .016).x, 4);
tr.reset();
assert.equal(tr.sample(78, .016), null);
assert.ok(tr.age(78) > NET.lost);

const P = { pos: { x: 0, z: -2 }, face: 1.57, moving: false, swing: 0, down: false };
const send = createSender(NET);
assert.ok(send(P, .016, 0, 1));
assert.equal(send(P, .016, .016, 1), null);
P.down = true;
assert.equal(send(P, .016, .032, 1).d, 1);
P.down = false;
assert.ok(!send(P, .016, .048, 1).d);
P.moving = true;
P.swing = .52;
assert.equal(send(P, .016, .064, 1).w, .52);
P.moving = false;
assert.ok(!send(P, .016, .08, 1).m);

// 同じ時刻・同じ座標で、旧p5の全項目を入れたJSONと比較（送信側、ヘッダーなし）
for (const moving of [false, true]) {
  const next = createSender(NET), compact = createTrack(NET), full = createTrack(NET);
  let bytes = 0, old = 0, n = 0;
  for (let i = 0; i < 3600; i++) {
    const t = i / 60;
    const msg = next({ ...P, moving, pos: { x: moving ? 6 * Math.sin(t) : 0, z: -2 }, swing: 0 }, 1 / 60, t, 1);
    if (msg) {
      const json = JSON.stringify({ t: 'p', ...msg }), sent = JSON.parse(json);
      const legacy = { vx: 0, vz: 0, w: 0, m: 0, d: 0, ...sent };
      n++; bytes += json.length; old += JSON.stringify(legacy).length;
      compact.push(sent, t); full.push(legacy, t);
    }
    const a = compact.sample(t, 1 / 60), b = full.sample(t, 1 / 60);
    for (const k of ['x', 'z', 'f', 'm', 'd', 'w']) assert.equal(a[k] ?? 0, b[k] ?? 0);
  }
  console.log(moving ? '往復移動' : '静止', { n, old, bytes, saved: (100 - 100 * bytes / old).toFixed(1) + '%' });
  assert.equal(n, 60 * (moving ? NET.hz : NET.idleHz));
  assert.ok(bytes < old);
}
