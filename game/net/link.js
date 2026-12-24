// ペアの 部屋との つなぎ（1つだけ）。部屋を 作る・入る・出る・待つ・出撃・終えた・位置。切れたら つなぎ直す
// 見る 所：link.s（code・you・host・phase・run・seats〔on・look・ready・run〕・on・busy・err）／知らせ：link.onChange・onGo・onNo・onPos・onWorld（世界と 敵の 知らせ）・onBin（敵の まとめ・ダメージ＝文字で ない 便り）
// 出撃は 部屋の 知らせ（phase run・run）で 届く：同じ 番号の 冒険は 1回だけ onGo（false を 返すと ことわる）。終えた 番号は done に おぼえ、つなぎ直しの あいさつで 伝える
import { NET } from '../data/net.js';
import { SNAP } from './pack.js';
import { positionFilter, position, transmit, receive, compress } from './wire.js';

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
let ws = null, tries = 0, timer = 0, look = {}, rx = 0, lostAt = 0, wait = false, done = 0, cur = 0;
let homeRun = 0;
let readingRoom = false, sentLook = '';
export const link = { s: fresh(), onChange: null, onGo: null, onNo: null, onPos: null, onWorld: null, onBin: null,
  inRoom: () => !!link.s.code,
  mate: () => link.s.seats[1 - link.s.you] || null,
  isHost: () => link.s.you === link.s.host,

  create(l) {
    resetConnection(); look = l || look; set({ ...fresh(), busy: true });
    return request(true);
  },
  join(code, l) { resetConnection(); look = l || look; set({ ...fresh(), busy: true, code }); connect(); },
  leave() { send({ t: 'leave' }); resetConnection(); set(fresh()); },
  ready(v) { v = !!v; if (v === wait) return; wait = v; if (!readingRoom) send({ t: 'ready', v: v ? 1 : 0 }); },
  go(seed, start) { link.ready(true); send({ t: 'go', seed, start }); },
  markHome(run) { if (run && run===cur) homeRun=run; },
  end(run = cur, no = false) { if (!(run > 0)) return; if (run > done) done = run; if (cur === run) { cur = 0; clearPosition(); } send(no ? { t: 'end', run, no: 1 } : { t: 'end', run, ...(homeRun===run?{home:1}:{}) }); },   // 冒険を 終えた（no＝出撃を ことわった）。届かなくても、つなぎ直しの あいさつ（done）で 伝わる
  cur: () => cur,   // いま 入って いる 冒険の 番号（0＝入って いない）
  look(l) {
    look = l;
    const key = JSON.stringify(look);
    // 出撃ごとの保存を省く。変更の返事が届く前に元の装備へ戻す場合は必ず送る。
    if (key === sentLook && key === JSON.stringify(link.s.seats[link.s.you]?.look)) return;
    if (send({ t: 'look', look })) sentLook = key;
  },
  kick() { cut(); },   // 点検用：わざと 切る
  pos(o) {
    if (!ws || ws.readyState !== 1 || !link.s.on) return;
    nextPos = o;
    if (posTimer && ws.bufferedAmount > 0) return;
    clearTimeout(posTimer); posTimer = 0;
    if (!frame) flushPosition();
  },
  beginFrame() { frame = ws; hasSnapshot = false; },
  withSnapshot: () => !!frame && hasSnapshot,
  endFrame() {
    const socket = frame;
    frame = null;
    try {
      if (socket && socket === ws && link.s.on) {
        if (nextPos && !posTimer) flushPosition(true);
        transmit(parts, write);
      }
    }
    finally { parts.length = 0; }
  },
  world(o) { if (ws && ws.readyState === 1 && link.s.on) relay('{"t":"w",' + JSON.stringify(o).slice(1)); },
  snapBlocked() {
    // 同梱のため手元に残っている撃破などの通知も送信待ちに含める。
    let waiting = ws?.bufferedAmount || 0;
    for (const p of parts) waiting += typeof p === 'string' ? encoder.encode(p).length : p.byteLength;
    return waiting >= NET.snapBacklog;
  },
  bin(b) {
    if (!ws || ws.readyState !== 1 || !link.s.on) return;
    if (frame && new Uint8Array(b)[0] === SNAP) hasSnapshot = true;
    relay(compress(b));
  },
  rtt: 0,
  onRejoin: null,
  session: 0,  // どちらの接続が戻っても冒険中なら世界を再取得
  recent: () => performance.now() - rx < NET.takeover * 500,
};

function set(o) { Object.assign(link.s, o); link.onChange && link.onChange(link.s); }
function send(o) { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); return true; } catch {} } }

// 同じ描画の中だけまとめる。札のタップ、再取得の返事、最後の戦果など描画外の便は即送る。
let frame = null, hasSnapshot = false, filter = positionFilter(), pingAt = 0;
const parts = [];
const encoder = new TextEncoder();
function write(p) { try { ws.send(p); } catch {} }
let replies = null;
function relay(p) {
  if (frame && frame === ws) parts.push(p);
  else if (replies) replies.push(p);
  else write(p);
}
// 再取得の返答は同じ呼出しで完結。分割したまま既存の同梱形式で返し、次の描画を待たない。
// 帰還の確認や投票などは従来通り即送信。受信中に切れたら新しい接続へ持ち越さない。
function deliverWorld(m) {
  if (frame || !Array.isArray(m.ev) || m.ev[0]?.[0] !== 'q' || m.n != null || m.end) {
    return link.onWorld?.(m);
  }
  const socket = ws;
  const packets = [];
  replies = packets;
  try { link.onWorld?.(m); }
  finally {
    replies = null;
    if (socket === ws && link.s.on) transmit(packets, write);
  }
}
function dispatch(p) {
  if (p instanceof ArrayBuffer) return link.onBin?.(p);
  // バイナリは部屋が席を追記せず相手にだけ中継する。
  p.s = 1 - link.s.you;
  if (p.t === 'p') link.onPos?.(p);
  else deliverWorld(p);
}

// 絶対位置だけは古い順に並べる必要がない。送信待ちがある間は最新の1件を残す。
// 止まった直後の最終位置も送る。投票・攻撃・報酬はこの待ち列に入れない。
let nextPos = null, posTimer = 0;
function clearPosition() { clearTimeout(posTimer); posTimer = 0; nextPos = null; filter = positionFilter(); }
function flushPosition(inFrame = false) {
  posTimer = 0;
  if (!nextPos || !ws || ws.readyState !== 1 || !link.s.on) { nextPos = null; return; }
  if (ws.bufferedAmount > 0) {
    posTimer = setTimeout(flushPosition, 1000 / NET.hz);
    return;
  }
  const m = filter(nextPos, inFrame && parts.length > 0);
  nextPos = null;
  if (!m) return;
  const packet = position(m) || '{"t":"p",' + JSON.stringify(m).slice(1);
  if (inFrame) parts.unshift(packet); else write(packet);
}

let pending = null, offline = null, waking = false;
function resetConnection() {
  clearTimeout(timer); clearPosition();
  pending?.abort(); pending = offline = null;
  const old = ws; ws = null;
  try { old?.close(1000); } catch {}
  homeRun = done = cur = tries = lostAt = link.rtt = 0;
}
// 入室前のHTTPにも接続期限を適用。取り消した後の返事で次の部屋を上書きしない。
async function request(create) {
  const job = pending = new AbortController();
  const fail = err => {
    if (pending !== job) return;
    pending = null;
    set({ ...fresh(), err });
  };
  const timeout = setTimeout(() => { job.abort(); fail('net'); }, NET.openWait * 1000);
  try {
    const r = await fetch(API + (create ? '/v1/rooms' : '/v1/health'), {
      signal: job.signal, method: create ? 'POST' : 'GET'
    });
    if (!create) return fail(r.ok ? 'none' : 'net');
    const j = await r.json();
    if (pending !== job) return;
    if (!j.code) return fail(r.status === 429 ? 'many' : 'net');   // many＝同じ 回線から 作りすぎ（サーバーの 上限）
    pending = null; link.s.code = j.code; connect();
  } catch { fail('net'); }
  finally { clearTimeout(timeout); }
}

function connect() {
  clearTimeout(timer); clearPosition(); offline = null; waking = false;
  let w;
  try { w = new WebSocket(API.replace(/^http/, 'ws') + '/v1/rooms/' + encodeURIComponent(link.s.code) + '/ws'); }
  catch { lost(); return; }
  ws = w; w.binaryType = 'arraybuffer'; link.rtt = 0;
  let fatal = '';
  const guard = setTimeout(() => { if (ws === w && !link.s.on) { ws = null; try { w.close(); } catch {} lost(); } }, NET.openWait * 1000);   // つなぎ中の まま 返事が ない：あきらめて 次へ
  w.onopen = () => {
    if (ws !== w) return;
    sentLook = JSON.stringify(look);
    send({ t: 'hello', key: myKey(), ver: NET.ver, look, ready: wait ? 1 : 0, done, ...(homeRun && homeRun===done?{home:homeRun}:{}) });
  };
  w.onmessage = e => {
    if (ws !== w) return;
    rx = performance.now();
    if (typeof e.data !== 'string') { if (link.s.on) receive(e.data, dispatch); return; }
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (!m) return;
    if (m.t === 'p') { link.onPos && link.onPos(m); return; }
    if (m.t === 'w') { deliverWorld(m); return; }
    if (m.t === 'pong') {
      const d = performance.now() - m.n;
      if (d >= 0 && d <= NET.dead * 1000) link.rtt = link.rtt ? link.rtt + (d - link.rtt) * .3 : d;
      return;
    }
    if (m.t === 'room') {
      // 新しいソケットも hello が済む前に一斉通知を受ける。席 -1 は入室の返事ではない。
      if ((m.you !== 0 && m.you !== 1) || !Array.isArray(m.seats) || !m.seats[m.you]?.on) return;
      clearTimeout(guard);   // 回線が開いても、部屋から返事が来るまで復帰は未完了
      // 古い接続が消える前に同じ席へ入り直すと、サーバーは「切れた」を挟まず
      // room を再通知する。冒険中の2席がそのままで、出撃準備の変化もない場合。
      const playing = s => s?.on && s.run === cur && s.ready === false;
      const replaced = cur > 0 && m.phase === 'run' && link.s.seats.every(playing) && m.seats.every(playing);
      const back = !link.s.on || !link.mate()?.on || replaced;
      const peer = m.seats[1 - m.you];
      if (!link.s.on || (back && cur && peer?.on && peer.run === cur)) {
        link.session++;
        clearPosition();
      } else if (!peer?.on || peer.run !== cur) clearPosition();
      tries = 0; lostAt = 0;
      // 入室時は画面側でも待機を更新し、出撃時は部屋が先に解除する。最終差分を1回だけ返す。
      readingRoom = true;
      try {
        const { t, home, ...r } = m; set({ ...r, on: true, busy: false, err: '' });
        if (cur && home===cur && m.run===cur) link.onHome?.(cur);
        if (back && link.mate()?.on) link.onRejoin?.();
        offer();
      } finally { readingRoom = false; }
      const me = link.s.seats[link.s.you];
      if (me && !!me.ready !== wait) send({ t: 'ready', v: wait ? 1 : 0 });
      return;
    }
    if (m.t === 'no') { link.onNo && link.onNo('no'); return; }
    if (m.t === 'err') { if (['full', 'ver', 'key', 'none'].includes(m.err)) fatal = m.err; else link.onNo && link.onNo(m.err); }
  };
  w.onclose = e => {
    clearTimeout(guard);
    if (ws !== w) return;   // 自分で 出た・べつの つなぎに 変えた
    ws = null;
    if (fatal || e.code === 4009) return set({ ...fresh(), err: fatal || 'moved' });
    lost();
  };
  w.onerror = () => {};
}
// つなぎが なくなった：入る 前なら わけを 調べる・入って いたら 間を あけて つなぎ直す
function lost() {
  clearPosition();
  if (link.s.you < 0) { set({ ...fresh(), busy: true }); return request(false); }   // まだ 入れて いない：部屋が ない か 電波
  if (link.s.on || !lostAt) lostAt = performance.now();
  if (performance.now() - lostAt > NET.giveUp * 1000) return set({ ...fresh(), err: 'net' });   // 長く もどれない：部屋を あきらめる
  set({ on: false }); timer = setTimeout(connect, NET.retry[Math.min(tries++, NET.retry.length - 1)] * 1000);   // 入っていた：つなぎ直す
}
// 部屋が 冒険中で、自分の 席が その 冒険に 入って いて、まだ 始めても 終えても いない 番号なら 出撃（同じ 番号は 1回だけ）
function offer() {
  const s = link.s, me = s.seats[s.you], run = s.run;
  if (s.phase !== 'run' || !me || me.run !== run || run <= done || run === cur) return;
  cur = run;
  if (link.onGo && link.onGo({ seed: s.seed, start: s.start, run }) === false) link.end(run, true);
}
// つなぎを 手放して、すぐ つなぎ直す（閉じる 知らせを 待たない＝電波が 切れた ときは 知らせが 来ない ことが ある）
function cut() { if (!link.s.code || link.s.you < 0) return; clearTimeout(timer); const w = ws; ws = null; try { w && w.close(); } catch {} tries = 0; if (link.s.on || !lostAt) lostAt = performance.now(); set({ on: false }); connect(); }
// 無通信の判定は2秒ごと。相手の便が届いている間だけ、往復計測のための通信を減らす。
if (typeof setInterval === 'function' && loc) setInterval(() => {
  if (!link.s.on) return;
  const now = performance.now(), quiet = now - rx;
  if (quiet > NET.dead * 1000) return cut();
  const active = cur ? quiet < NET.lost * 500 : quiet < NET.pingCheck * 1500;
  if (!NET.show && link.rtt && active && now - pingAt < NET.pingGap * 1000) return;
  pingAt = now;
  send({ t: 'ping', n: now });
}, NET.pingCheck * 1000);
// 電波が もどった・画面に もどって きた：待たずに すぐ つなぎ直す
function wake(e) {
  if (!link.s.code || link.s.you < 0) return;
  const online = e?.type === 'online';
  const old = online && ws && offline === ws;
  // 復帰通知が重なっても、新しい回線を開いている途中なら入室の返事を待つ。
  if (!old && !link.s.on && ws && ws.readyState < 2 && (waking || !online)) return;
  if (old || !link.s.on || !ws || ws.readyState !== 1 || performance.now() - rx > NET.dead * 1000) {
    cut(); waking = true;
  }
}
if (typeof addEventListener === 'function') {
  addEventListener('offline', () => { offline = ws; });
  addEventListener('online', wake);
  addEventListener('pageshow', wake);
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
}
