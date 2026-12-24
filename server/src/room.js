// ペアの 部屋（Durable Object・部屋 1つに 1つ）。きまりは logic.js・ここは 通信と 保存だけ
import { newRoom, join, drop, ready, go, end, view, stale, nextSweep, cleanLook, allowMake, LIMIT } from './logic.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });

export class Room {
  constructor(state) {
    this.state = state; this.room = null; this.rate = new WeakMap();   // rate：つなぎごとの 席と 送った 数（メモだけ・休んだら 作り直す）
    state.blockConcurrencyWhile(async () => { this.room = (await state.storage.get('room')) || null; });
  }
  save() { return this.state.storage.put('room', this.room); }
  meet(ws) { const c = { seat: (ws.deserializeAttachment() || {}).seat ?? -1, sec: 0, n: 0 }; this.rate.set(ws, c); return c; }
  // -1 は入室前、-2 は退出・交代済み。遅れた通知が新しい席に作用しないよう、閉じる前に切り離す。
  retire(ws) {
    this.rate.set(ws, {seat:-2, sec:0, n:0});
    try { ws.serializeAttachment({seat:-2, sec:0, n:0}); } catch {}
  }
  seatOf(ws) { return (this.rate.get(ws) || this.meet(ws)).seat; }
  socks(seat) { return this.state.getWebSockets().filter(w => seat == null ? this.seatOf(w) >= 0 : this.seatOf(w) === seat); }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  cast(o, except) { for (const w of this.socks()) if (w !== except) this.send(w, typeof o === 'function' ? o(w) : o); }
  castRoom() { this.cast(w => view(this.room, (w.deserializeAttachment() || {}).seat)); }

  async fetch(req) {
    const url = new URL(req.url), now = Date.now();
    if (url.pathname === '/make') {
      if (this.room && !stale(this.room, now)) return json({ err: 'taken' }, 409);
      this.room = newRoom(url.searchParams.get('code'), now); await this.save();
      await this.state.storage.setAlarm(now + LIMIT.idleMs);
      return json({ ok: true });
    }
    if (url.pathname === '/gate') {   // 部屋を 作る 回数を 数える（回線ごとに 1つ・名前は ip:…＝部屋の コードとは かぶらない・index.js から）
      const g = allowMake(await this.state.storage.get('gate'), now);
      if (!g.ok) return json({ err: 'many', wait: g.wait }, 429);
      await this.state.storage.put('gate', g.list); await this.state.storage.setAlarm(now + LIMIT.makeDay[1]);
      return json({ ok: true });
    }
    if (url.pathname === '/ws') {
      if (!this.room) return json({ err: 'none' }, 404);
      if (req.headers.get('Upgrade') !== 'websocket') return json({ err: 'upgrade' }, 426);
      const pair = new WebSocketPair();
      this.state.acceptWebSocket(pair[1]); pair[1].serializeAttachment({ seat: -1, n: 0, sec: 0 });
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    return json({ err: 'path' }, 404);
  }

  // 通すだけの 便り：中を 読まず・保存も せず 相手へ。数は つなぎごとに 1秒 LIMIT.passSec まで
  pass(ws) {
    const c = this.rate.get(ws) || this.meet(ws), sec = Math.floor(Date.now() / 1000);
    if (c.sec !== sec) { c.sec = sec; c.n = 0; }
    return c.seat >= 0 && ++c.n <= LIMIT.passSec ? c : null;
  }
  async webSocketMessage(ws, raw) {
    if (!this.room) return;
    if (typeof raw !== 'string') {   // 文字で ない 便り（敵の まとめ・当てた ダメージ）：その まま 相手へ
      if (!(raw.byteLength > 0 && raw.byteLength <= LIMIT.passBytes) || !this.pass(ws)) return;
      for (const w of this.state.getWebSockets()) if (w !== ws && this.seatOf(w) >= 0) { try { w.send(raw); } catch {} }
      return;
    }
    if (raw.startsWith('{"t":"p",') || raw.startsWith('{"t":"w",')) {   // 位置と 世界の 知らせ：席の 番号だけ 足して 相手へ
      const c = raw.length <= LIMIT.passBytes && this.pass(ws); if (!c) return;
      const s = raw.slice(0, -1) + ',"s":' + c.seat + '}';
      for (const w of this.state.getWebSockets()) if (w !== ws && this.seatOf(w) >= 0) { try { w.send(s); } catch {} }
      return;
    }
    if (raw.length > LIMIT.msgBytes) return;
    const at = ws.deserializeAttachment() || { seat: -1 }, now = Date.now(), sec = Math.floor(now / 1000);
    if (at.sec !== sec) { at.sec = sec; at.n = 0; }
    if (++at.n > LIMIT.perSec) { ws.serializeAttachment(at); return; }   // 送りすぎは すてる
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    const R = this.room;

    if (at.seat === -2) return;
    if (m.t === 'hello') {
      if (at.seat !== -1) return;
      const r = join(R, m, now);
      if (r.err) { this.send(ws, { t: 'err', err: r.err }); ws.close(4000 + ['key', 'ver', 'full', 'none'].indexOf(r.err), r.err); return; }
      for (const old of this.socks(r.seat)) if (old !== ws) { this.retire(old); try { old.close(4009, 'moved'); } catch {} }   // 同じ 席の 古い つなぎは 切る
      at.seat = r.seat; ws.serializeAttachment(at); this.rate.delete(ws);
      await this.save(); this.castRoom(); return;
    }
    if (at.seat < 0) return;
    ws.serializeAttachment(at);
    if (m.t === 'ping') { this.send(ws, { t: 'pong', n: m.n, at: now }); return; }
    if (m.t === 'look') { const s = R.seats[at.seat]; if (s) { s.look = cleanLook(m.look); R.seen = now; await this.save(); this.castRoom(); } return; }
    if (m.t === 'ready') { const s = R.seats[at.seat]; if (s && s.ready !== !!m.v) { ready(R, at.seat, m.v, now); await this.save(); this.castRoom(); } return; }
    if (m.t === 'go') { const r = go(R, at.seat, m, now); if (r.err) return this.send(ws, { t: 'err', err: r.err }); await this.save(); this.castRoom(); return; }   // 出撃は 部屋の 知らせ（phase run・run・seed）で 伝わる
    if (m.t === 'end') { const r = end(R, at.seat, m.run, now, !m.no && m.home===1); if (r.err) return; await this.save(); if (m.no) this.cast({ t: 'no', run: Math.floor(+m.run) || 0, s: at.seat }, ws); this.castRoom(); return; }
    if (m.t === 'leave') { drop(R, at.seat, now, true); this.retire(ws); await this.save(); this.castRoom(); try { ws.close(1000, 'leave'); } catch {} return; }
  }

  async webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch {} await this.gone(ws); }   // 閉じる 知らせに すぐ 答える（相手が 待たない）
  async webSocketError(ws) { await this.gone(ws); }
  async gone(ws) {
    const at = ws.deserializeAttachment() || {}; if (!this.room || !(at.seat >= 0)) return;
    this.retire(ws);
    if (this.socks(at.seat).some(w => w !== ws && w.readyState === 1)) return;   // 新しい つなぎが もう ある
    drop(this.room, at.seat, Date.now()); await this.save(); this.cast(w => view(this.room, (w.deserializeAttachment() || {}).seat), ws);
  }

  // だれも いない まま 30分で 部屋を 消す
  async alarm() {
    const now = Date.now();
    if (!this.room) { await this.state.storage.deleteAll(); return; }   // 部屋で ない 物（作った 回数の 表）：1日 作らなければ 消す
    if (this.socks().length === 0 && stale(this.room, now)) { this.room = null; await this.state.storage.deleteAll(); return; }
    await this.state.storage.setAlarm(nextSweep(this.room, now));
  }
}
