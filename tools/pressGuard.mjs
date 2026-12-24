// 押して いる 間は 知らせの 描き直しを 待つ（game/pressGuard.js）：node tools/pressGuard.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mountPress, later, pressing, PRESS } from '../game/pressGuard.js';

const target = () => { const on = {}; return { on, addEventListener: (t, f) => { (on[t] ||= []).push(f); }, fire: t => (on[t] || []).forEach(f => f({})) }; };
const el = target(), win = target();
mountPress(el, win);
const wait = ms => new Promise(r => setTimeout(r, ms));

test('押して いなければ すぐ・押して いる 間は 待って、click の あとに 1回だけ', () => {
  let n = 0; later(() => n++); assert.equal(n, 1);
  el.fire('pointerdown'); assert.ok(pressing());
  later(() => n += 10); later(() => n += 100);   // 待つのは 最後の 1つ（同じ 描き直しを 何回も しない）
  assert.equal(n, 1);
  win.fire('pointerup'); assert.equal(n, 1);     // はなしただけでは まだ（click の 処理が 先）
  win.fire('click'); assert.equal(n, 101); assert.ok(!pressing());
  win.fire('click'); assert.equal(n, 101);
});

test('指で 送った（pointercancel）・画面を はなれた（blur）は すぐ 放す', () => {
  for (const t of ['pointercancel', 'blur']) {
    let n = 0; el.fire('pointerdown'); later(() => n++); assert.equal(n, 0);
    win.fire(t); assert.equal(n, 1); assert.ok(!pressing());
  }
});

test('click が 来ない とき（ずらして はなした）は after、押しっぱなしは hold で 放す', async () => {
  const keep = { ...PRESS }; PRESS.after = 30; PRESS.hold = 80;
  let n = 0; el.fire('pointerdown'); later(() => n++); win.fire('pointerup');
  await wait(10); assert.equal(n, 0); await wait(60); assert.equal(n, 1);
  el.fire('pointerdown'); later(() => n++);
  await wait(40); assert.equal(n, 1); await wait(90); assert.equal(n, 2); assert.ok(!pressing());
  Object.assign(PRESS, keep);
});

test('待って いる 間に 走らせた 物が また 待たせても こわれない', () => {
  let n = 0; el.fire('pointerdown');
  later(() => { n++; later(() => n += 10); });
  win.fire('click'); assert.equal(n, 11);
});
