// ペアの 部屋の きまり（通信も 保存も しない・ここだけで テストできる）
// 部屋：{ v, code, made, seen, host, phase 'lobby'|'run', seed, start, run（冒険の 番号）, seats:[席, 席] }
// 席：null か { key, ver, on, look, since, ready（ペアの 待つ 画面に いる）, run（いま 入って いる 冒険の 番号・0＝入って いない） }
// 出撃は 2人とも 待つ 画面に いる ときだけ。部屋が ロビーへ もどるのは、つながって いる 人が みんな その 冒険を 終えた とき
export const LIMIT = { seats: 2, idleMs: 30 * 60e3, lookBytes: 1200, msgBytes: 2048, perSec: 40, codeLen: 5,
  passBytes: 12000, passSec: 120,     // 通すだけの 便り（位置・世界の 知らせ・敵の まとめ）：1通の 大きさと 1秒の 数
  makeShort: [20, 10 * 60e3], makeDay: [200, 24 * 3600e3] };   // 部屋を 作る 回数（同じ 回線から）：[回数, その 間の ミリ秒]。10分に 20回・1日に 200回まで
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // 0 O 1 I L は 使わない（読みまちがい）

export function makeCode(rand = Math.random, n = LIMIT.codeLen) {
  let s = ''; for (let i = 0; i < n; i++) s += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length) % CODE_CHARS.length]; return s;
}
// 部屋を 作って よいか。list＝その 回線が これまでに 作った 時刻（古い 順）。よければ いまの 時刻を 足した 表を 返す・だめなら あと 何秒か（wait）
export function allowMake(list, now, L = LIMIT) {
  const keep = (Array.isArray(list) ? list : []).filter(t => t <= now && now - t < L.makeDay[1]).slice(-L.makeDay[0]);
  for (const [max, ms] of [L.makeShort, L.makeDay]) {
    const inside = keep.filter(t => now - t < ms);
    if (inside.length >= max) return { ok: false, list: keep, wait: Math.max(1, Math.ceil((inside[inside.length - max] + ms - now) / 1000)) };
  }
  keep.push(now); return { ok: true, list: keep };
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

// 入る：同じ 合鍵なら 同じ 席に もどる（版が 同じ ときだけ）。あいていれば 座る。版が 先の 人と ちがえば 入れない
// done＝その 人が もう 終えた（ことわった）冒険の 番号：切れて いる 間に 終えた 知らせが 届かなくても、ここで 合う
export function join(room, { key, ver, look, ready, done, home }, now) {
  if (typeof key !== 'string' || key.length < 16 || key.length > 64) return { err: 'key' };
  if (room.closed) return { err: 'none' };
  let seat = room.seats.findIndex(s => s && s.key === key);
  if (seat < 0) {
    if (!room.seats.some(Boolean)) { room.host = 0; room.phase = 'lobby'; }   // だれも いない 部屋：次の 1人目が ホスト
    const first = room.seats.find(Boolean);
    if (first && first.ver !== ver) return { err: 'ver' };
    seat = room.seats.findIndex(s => !s);
    if (seat < 0) return { err: 'full' };
    room.seen = now;
    room.seats[seat] = { key, ver, on: true, look: cleanLook(look), since: now, ready: !!ready, run: 0 };
    return { seat, fresh: true };
  }
  const s = room.seats[seat];
  if (s.ver !== ver) return { err: 'ver' };
  room.seen = now; s.on = true; s.ready = !!ready; if (look) s.look = cleanLook(look);
  if (s.run && Math.floor(+done) >= s.run) {
    if (home === s.run && done === s.run) rememberHome(room,seat);
    s.run = 0;
  }
  if (s.run && s.run === room.run) room.phase = 'run';   // まだ その 冒険に いる 人が もどった
  settle(room);
  return { seat, fresh: false };
}

// 切れた：席は のこす（もどって 来られる）。ロビーで ゲストが 出たら 席を あける
export function drop(room, seat, now, leave = false) {
  const s = room.seats[seat]; if (!s) return;
  room.seen = now; s.on = false; s.ready = false;
  if (leave || (room.phase === 'lobby' && seat !== room.host)) room.seats[seat] = null;
  if (leave && seat === room.host) {   // ホストが 出た：のこった 人が ホストに
    const other = room.seats.findIndex(x => x);
    if (other >= 0) room.host = other;
  }
  settle(room);
  // 最後の明示退出で招待を終了。瞬断時は元の席へ戻れる。
  if (leave && !room.seats.some(Boolean)) room.closed=true;
}

// 待つ 画面に いる・はなれた
export function ready(room, seat, v, now) { const s = room.seats[seat]; if (!s) return; s.ready = !!v; room.seen = now; }

// 出撃：ホストだけ・2人とも つながって 待つ 画面に いる ときだけ。シードと 開始ロールを 部屋が おぼえる（2人とも 同じ 島に なる）
export function go(room, seat, { seed, start }, now) {
  if (seat !== room.host) return { err: 'host' };
  if (room.phase !== 'lobby') return { err: 'phase' };
  if (!room.seats.every(s => s && s.on && s.ready)) return { err: 'wait' };
  seed = Math.floor(+seed); start = Math.floor(+start) || 0;
  if (!(seed >= 1 && seed < 1e9) || start < 0 || start > 9990 || start % 10) return { err: 'arg' };
  delete room.home;
  Object.assign(room, { phase: 'run', seed, start, run: room.run + 1, seen: now });
  room.seats.forEach(s => { s.run = room.run; s.ready = false; });   // 待つ 画面に もどったら、また 知らせて もらう
  return { ok: true };
}

// 切断したゲストの席が空いても、同じ冒険の本人にだけ帰還結果を返す。
// 合鍵は部屋の外に出さず、次の出撃で破棄する。
function rememberHome(room,seat) {
  const peer=room.seats[1-seat];
  if (room.phase==='run' && peer?.run===room.run && room.seats[seat]?.run===room.run)
    room.home={run:room.run,key:peer.key};
}
// 冒険を 終えた（か、出撃を ことわった）：その 人だけ 冒険から ぬける。番号が ちがう 知らせは 何も しない
export function end(room, seat, run, now, home=false) {
  const s = room.seats[seat]; if (!s) return { err: 'seat' };
  room.seen = now;
  if (s.run && s.run === Math.floor(+run)) {
    if (home && run===s.run) rememberHome(room,seat);
    s.run = 0;
  }
  settle(room);
  return { ok: true };
}

// つながって いる 人が だれも 冒険に いなければ ロビーへ。切れた ままの ゲストの 席は あける
function settle(room) {
  if (!room.seats.some(Boolean)) { room.phase = 'lobby'; return; }
  if (room.phase !== 'run' || room.seats.some(s => s && s.on && s.run === room.run)) return;
  // 2人とも同じ冒険中に両回線が切れた場合は、どちらもまだ帰還していない。
  // ゲストの席を解放すると、同じ合鍵で戻っても冒険番号 0 の新規参加になってしまう。
  if (room.seats.every(s => s && s.run === room.run)) return;
  room.phase = 'lobby';
  room.seats.forEach((s, i) => { if (s && !s.on && i !== room.host) room.seats[i] = null; });
}

export const empty = room => room.seats.every(s => !s || !s.on);
export const stale = (room, now) => empty(room) && now - room.seen > LIMIT.idleMs;
// 次に 片づけを 見る 時刻：だれも いなければ、さいごの 人が 出てから 30分
export const nextSweep = (room, now) => empty(room) ? Math.max(now + 1000, room.seen + LIMIT.idleMs + 500) : now + LIMIT.idleMs;

// 相手へ 見せる 形（合鍵は 出さない）
export function view(room, you) {
  const receipt=room.home && room.home.run===room.run && room.home.key===room.seats[you]?.key;
  return { ...(receipt?{home:room.run}:{}), t: 'room', code: room.code, you, host: room.host, phase: room.phase, seed: room.seed, start: room.start, run: room.run,
    seats: room.seats.map(s => s ? { on: s.on, look: s.look, ready: !!s.ready, run: s.run || 0 } : null) };
}
