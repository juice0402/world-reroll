// ペアの 部屋の きまり（通信も 保存も しない・ここだけで テストできる）
// 部屋：{ v, code, made, seen, host, phase 'lobby'|'run', seed, start, run, seats:[席, 席] }
// 席：null か { key, on, look, since }。席 0 が 部屋を 作った 人（ホスト）
export const LIMIT = { seats: 2, idleMs: 30 * 60e3, lookBytes: 1200, msgBytes: 2048, perSec: 40, codeLen: 5 };
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // 0 O 1 I L は 使わない（読みまちがい）

export function makeCode(rand = Math.random, n = LIMIT.codeLen) {
  let s = ''; for (let i = 0; i < n; i++) s += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length) % CODE_CHARS.length]; return s;
}
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').slice(0, 8);
export const validCode = s => s.length === LIMIT.codeLen && [...s].every(c => CODE_CHARS.includes(c));

export function newRoom(code, now) {
  return { v: 1, code, made: now, seen: now, host: 0, phase: 'lobby', seed: 0, start: 0, run: 0, seats: [null, null] };
}

// 見た目（装備・体の色・称号）は そのまま 相手へ 送るので、形と 大きさだけ 見る
export function cleanLook(look) {
  if (!look || typeof look !== 'object') return {};
  const s = JSON.stringify(look); return s.length > LIMIT.lookBytes ? {} : JSON.parse(s);
}

// 入る：同じ 合鍵なら 同じ 席に もどる。あいていれば 座る。版が ホストと ちがえば 入れない
export function join(room, { key, ver, look }, now) {
  if (typeof key !== 'string' || key.length < 16 || key.length > 64) return { err: 'key' };
  room.seen = now;
  let seat = room.seats.findIndex(s => s && s.key === key);
  if (seat < 0) {
    const host = room.seats[room.host];
    if (host && host.ver !== ver) return { err: 'ver' };
    seat = room.seats.findIndex(s => !s);
    if (seat < 0) return { err: 'full' };
    room.seats[seat] = { key, ver, on: true, look: cleanLook(look), since: now };
    return { seat, fresh: true };
  }
  const s = room.seats[seat]; s.on = true; if (look) s.look = cleanLook(look);
  return { seat, fresh: false };
}

// 切れた：席は のこす（もどって 来られる）。ロビーで ゲストが 出たら 席を あける
export function drop(room, seat, now, leave = false) {
  const s = room.seats[seat]; if (!s) return;
  room.seen = now; s.on = false;
  if (leave || (room.phase === 'lobby' && seat !== room.host)) room.seats[seat] = null;
  if (leave && seat === room.host) {   // ホストが 出た：のこった 人が ホストに
    const other = room.seats.findIndex(x => x);
    if (other >= 0) room.host = other;
  }
}

// 出撃：ホストだけ。シードと 開始ロールを 部屋が おぼえる（2人とも 同じ 島に なる）
export function go(room, seat, { seed, start }, now) {
  if (seat !== room.host) return { err: 'host' };
  if (room.phase !== 'lobby') return { err: 'phase' };
  seed = Math.floor(+seed); start = Math.floor(+start) || 0;
  if (!(seed >= 1 && seed < 1e9) || start < 0 || start > 9990 || start % 10) return { err: 'arg' };
  Object.assign(room, { phase: 'run', seed, start, run: room.run + 1, seen: now });
  return { ok: true };
}

// 冒険が 終わった：ロビーへ もどる（ホストだけ）。切れた ままの 席は あける
export function back(room, seat, now) {
  if (seat !== room.host) return { err: 'host' };
  room.phase = 'lobby'; room.seen = now;
  room.seats.forEach((s, i) => { if (s && !s.on && i !== room.host) room.seats[i] = null; });
  return { ok: true };
}

export const empty = room => room.seats.every(s => !s || !s.on);
export const stale = (room, now) => empty(room) && now - room.seen > LIMIT.idleMs;

// 相手へ 見せる 形（合鍵は 出さない）
export function view(room, you) {
  return { t: 'room', code: room.code, you, host: room.host, phase: room.phase, seed: room.seed, start: room.start, run: room.run,
    seats: room.seats.map(s => s ? { on: s.on, look: s.look } : null) };
}
