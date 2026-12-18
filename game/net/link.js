// ペアの 部屋との つなぎ（1つだけ）。部屋を 作る・入る・出る・出撃・位置。切れたら つなぎ直す
// 見る 所：link.s（code・you・host・phase・seats・on・busy・err）／知らせ：link.onChange・onGo・onPos
import { NET } from '../data/net.js';

const loc = typeof location === 'undefined' ? null : location;   // 点検（node）では 場所が ない
const q = loc && new URLSearchParams(loc.search).get('api');
const here = !!loc && /\.workers\.dev$|^127\.0\.0\.1$|^localhost$/.test(loc.hostname);
export const API = (q || (here ? loc.origin : NET.api)).replace(/\/$/, '');

let mem = '';
function myKey() {   // この タブの 合鍵（つなぎ直しても 同じ 席に もどる ため）
  try { const k = sessionStorage.getItem('reroll.pair.key'); if (k) return k; } catch {}
  if (!mem) mem = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { sessionStorage.setItem('reroll.pair.key', mem); } catch {}
  return mem;
}

const fresh = () => ({ code: '', you: -1, host: 0, phase: 'lobby', seats: [null, null], seed: 0, start: 0, run: 0, on: false, busy: false, err: '' });
let ws = null, tries = 0, timer = 0, look = {};
export const link = { s: fresh(), onChange: null, onGo: null, onPos: null,
  inRoom: () => !!link.s.code,
  mate: () => link.s.seats[1 - link.s.you] || null,
  isHost: () => link.s.you === link.s.host,

  async create(l) {
    look = l || look; set({ ...fresh(), busy: true });
    try {
      const r = await fetch(API + '/v1/rooms', { method: 'POST' }), j = await r.json();
      if (!j.code) throw 0;
      link.s.code = j.code; connect();
    } catch { set({ ...fresh(), err: 'net' }); }
  },
  join(code, l) { look = l || look; set({ ...fresh(), busy: true, code }); connect(); },
  leave() { clearTimeout(timer); send({ t: 'leave' }); const w = ws; ws = null; try { w && w.close(1000); } catch {} set(fresh()); },
  go(seed, start) { send({ t: 'go', seed, start }); },
  back() { send({ t: 'back' }); },
  look(l) { look = l; send({ t: 'look', look }); },
  kick() { try { ws && ws.close(); } catch {} },   // 点検用：わざと 切る
  pos(o) { if (link.s.on) { o.t = 'p'; send(o); } },
};

function set(o) { Object.assign(link.s, o); link.onChange && link.onChange(link.s); }
function send(o) { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); } catch {} } }

function connect() {
  clearTimeout(timer);
  const code = link.s.code, w = new WebSocket(API.replace(/^http/, 'ws') + '/v1/rooms/' + encodeURIComponent(code) + '/ws'); ws = w;
  let fatal = '';
  w.onopen = () => { if (ws === w) send({ t: 'hello', key: myKey(), ver: NET.ver, look }); };
  w.onmessage = e => {
    if (ws !== w) return;
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'p') { link.onPos && link.onPos(m); return; }
    if (m.t === 'room') { tries = 0; const { t, ...r } = m; set({ ...r, on: true, busy: false, err: '' }); return; }
    if (m.t === 'go') { link.onGo && link.onGo(m); return; }
    if (m.t === 'err' && ['full', 'ver', 'key'].includes(m.err)) fatal = m.err;
  };
  w.onclose = e => {
    if (ws !== w) return;   // 自分で 出た・べつの つなぎに 変えた
    ws = null;
    if (fatal || e.code === 4009) return set({ ...fresh(), err: fatal || 'moved' });
    if (link.s.you < 0) { set({ ...fresh(), busy: true }); return fetch(API + '/v1/health').then(r => r.ok ? 'none' : 'net', () => 'net').then(err => set({ ...fresh(), err })); }   // まだ 入れて いない：部屋が ない か 電波
    if (tries >= NET.retry.length) return set({ ...fresh(), err: 'net' });
    set({ on: false }); timer = setTimeout(connect, NET.retry[tries++] * 1000);   // 入っていた：つなぎ直す
  };
  w.onerror = () => {};
}
if (typeof addEventListener === 'function') addEventListener('online', () => { if (link.s.code && !ws) { tries = 0; connect(); } });
