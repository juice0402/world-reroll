// 手元の サーバー（npm run dev）へ 2人で つないで、部屋の 流れを 通す：node tools/roomTest.mjs [http://127.0.0.1:8799]
const base = process.argv[2] || 'http://127.0.0.1:8799', wsBase = base.replace(/^http/, 'ws');
const key = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const fail = m => { console.error('NG', m); process.exit(1); };
function open(code, k, ver = 't') {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`${wsBase}/v1/rooms/${code}/ws`), box = [], wait = [];
    const c = { ws, k, box, next: (t, ms = 4000) => new Promise((ok, ng) => { const i = box.findIndex(m => m.t === t); if (i >= 0) return ok(box.splice(i, 1)[0]); const w = { t, ok }; wait.push(w); setTimeout(() => ng(new Error('来ない：' + t)), ms); }),
      send: o => ws.send(JSON.stringify(o)), closed: new Promise(r => ws.addEventListener('close', e => r(e.code))) };
    ws.binaryType = 'arraybuffer';
    ws.addEventListener('message', e => { const m = typeof e.data === 'string' ? JSON.parse(e.data) : { t: 'bin', n: e.data.byteLength }, i = wait.findIndex(w => w.t === m.t); if (i >= 0) wait.splice(i, 1)[0].ok(m); else box.push(m); });
    ws.addEventListener('open', () => { c.send({ t: 'hello', key: k, ver, look: { body: 'navy' }, ready: 1, done: c.done || 0 }); res(c); });
    ws.addEventListener('error', () => rej(new Error('つながらない')));
  });
}
const until = async (c, ok) => { for (;;) { const r = await c.next('room'); if (ok(r)) return r; } };
const h = await (await fetch(base + '/v1/health')).json(); if (!h.ok) fail('health');
const page = await fetch(base + '/'); if (!page.ok || !(await page.text()).includes('WORLD REROLL')) fail('試しの ページ');
const { code } = await (await fetch(base + '/v1/rooms', { method: 'POST' })).json(); if (!code) fail('code');
if ((await fetch(base + '/v1/rooms/ZZZZZ/ws')).status !== 404) fail('ない 部屋');
const ka = key(), kb = key(), a = await open(code, ka); let r = await a.next('room'); if (r.you !== 0 || r.seats[1]) fail('ホストの 席');
const b = await open(code.toLowerCase(), kb); r = await b.next('room'); if (r.you !== 1 || !r.seats[0].on) fail('ゲストの 席');
r = await a.next('room'); if (!r.seats[1] || r.seats[1].look.body !== 'navy') fail('相手が 見える');
const c3 = await open(code, key()); if ((await c3.next('err')).err !== 'full') fail('3人目'); await c3.closed;
const v2 = await open(code, key(), 'old'); if ((await v2.next('err')).err !== 'ver') fail('版が ちがう');
b.send({ t: 'go', seed: 5, start: 0 }); if ((await b.next('err')).err !== 'host') fail('ゲストは 出撃できない');
b.send({ t: 'ready', v: 0 }); await until(a, r => !r.seats[1].ready); a.send({ t: 'go', seed: 4242, start: 10 }); if ((await a.next('err')).err !== 'wait') fail('相手が 待って いない ときは 出撃できない');
b.send({ t: 'ready', v: 1 }); await until(a, r => r.seats[1].ready);
a.send({ t: 'go', seed: 4242, start: 10 }); const g = await until(b, r => r.phase === 'run'); if (g.seed !== 4242 || g.start !== 10 || g.run !== 1 || g.seats[1].run !== 1) fail('シード'); await until(a, r => r.phase === 'run');
a.send({ t: 'p', x: 1.5, z: -2, f: .3 }); const p = await b.next('p'); if (p.x !== 1.5 || p.s !== 0) fail('位置');
b.send({ t: 'ping', n: 7 }); if ((await b.next('pong')).n !== 7) fail('ping');
// 通すだけの 便り（#106）：世界の 知らせは 席の 番号つきで・文字で ない 便りは その まま 相手へ。大きすぎる 便りは すてる
b.send({ t: 'w', r: 1, ev: [['q']] }); r = await a.next('w'); if (r.s !== 1 || r.ev[0][0] !== 'q') fail('世界の 知らせ');
b.ws.send(new Uint8Array([2, 0, 1, 0, 1, 0])); if ((await a.next('bin')).n !== 6) fail('文字で ない 便り');
b.send({ t: 'w', r: 1, big: 'x'.repeat(13000) }); b.ws.send(new Uint8Array(13000)); b.send({ t: 'w', r: 2 }); r = await a.next('w'); if (r.r !== 2 || a.box.some(m => m.t === 'bin')) fail('大きすぎる 便り');
b.ws.close(); await b.closed; r = await until(a, r => r.phase === 'run' && r.seats[1] && !r.seats[1].on);   // 切れても 席は のこる
const b2 = await open(code, kb); r = await b2.next('room'); if (r.you !== 1 || r.phase !== 'run' || r.seed !== 4242) fail('もどれる');
a.send({ t: 'end', run: 1 }); r = await until(b2, r => r.seats[0].run === 0); if (r.phase !== 'run') fail('ゲストが 冒険中の 間は ロビーに もどらない');
a.send({ t: 'go', seed: 5, start: 0 }); if ((await a.next('err')).err !== 'phase') fail('相手が 冒険中の 再出撃');
b2.send({ t: 'end', run: 1 }); await until(b2, r => r.phase === 'lobby');
a.send({ t: 'leave' }); await a.closed; await until(b2, r => r.host === 1 && !r.seats[0]);   // ホストの 交代
b2.ws.close(); console.log('OK 部屋の 流れ 20項目'); process.exit(0);
