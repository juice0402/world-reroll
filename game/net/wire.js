// p15。部屋は2席。中継は従来どおりバイナリのまま。位置も同梱も前の便なしで読める。
import { NET } from '../data/net.js';
import { SNAP, HITS } from './pack.js';

const POSITION = 3, GROUP = 4, LENGTH = 26, MAX_PARTS = 16;
const fields = ['x', 'z', 'f', 'vx', 'vz', 'w'];
const encoder = new TextEncoder(), decoder = new TextDecoder();

// pack.js の頭12バイトと1体12バイトを復元できる形で詰める。前の位置への依存は作らない。
// 体力満タン・歩行・小さいフラグの組み合わせなら1体8バイト。縮まない便は元のまま。
// p22：先頭の番号は必ず16ビット。以降は連番なら省略、近ければ符号付き1バイト。
// 離れた番号が一つでもあれば従来の形式。便をまたぐ辞書や並べ替えは使わない。
const SHORT = 5, DELTA = 6, SEQUENCE = 7, HEAD = 12, ROW = 12;
const idAt = (src,i) => src[i] | (src[i+1] << 8);
function idFormat(src) {
  if (src.length <= HEAD + ROW) return SHORT;
  let kind = SEQUENCE;
  for (let i=HEAD+ROW; i<src.length; i+=ROW) {
    const diff = idAt(src,i) - idAt(src,i-ROW);
    if (diff < -128 || diff > 127) return SHORT;
    if (diff !== 1) kind = DELTA;
  }
  return kind;
}
export function compress(b) {
  const src = new Uint8Array(b), n = (src.length - HEAD) / ROW;
  if (src[0] !== SNAP || !Number.isInteger(n) || n <= 0 || src.length > NET.batchBytes) return b;
  const dst = new Uint8Array(src.length);
  dst.set(src.subarray(0, HEAD));
  const kind = idFormat(src);
  dst[0] = kind; dst[HEAD] = n & 255; dst[HEAD+1] = n >> 8;
  let j = HEAD + 2;
  for (let i = HEAD; i < src.length; i += ROW) {
    const full = src[i+7] === 255 && src[i+8] === 255, walk = !src[i+9] && !src[i+10], flags = src[i+11];
    const compact = i !== HEAD && kind !== SHORT;
    const base = compact ? (kind === DELTA ? 7 : 6) : 8;
    if (j + base + (full ? 0 : 2) + (walk ? 0 : 2) + (flags >= 32 ? 1 : 0) >= src.length) return b;
    if (compact && kind === DELTA) dst[j++] = idAt(src,i) - idAt(src,i-ROW);
    for (let k = compact ? 2 : 0; k < 7; k++) dst[j++] = src[i+k];
    dst[j++] = (full ? 64 : 0) | (walk ? 128 : 0) | (flags >= 32 ? 32 : flags);
    if (!full) { dst[j++] = src[i+7]; dst[j++] = src[i+8]; }
    if (!walk) { dst[j++] = src[i+9]; dst[j++] = src[i+10]; }
    if (flags >= 32) dst[j++] = flags;
  }
  return dst.buffer.slice(0,j);
}

function expand(src) {
  const n = src[HEAD] | (src[HEAD+1] << 8);
  const kind = src[0], stride = kind === SHORT ? 8 : kind === DELTA ? 7 : 6;
  if (!n || HEAD + n * ROW > NET.batchBytes || HEAD + 2 + 8 + (n-1)*stride > src.length) return null;
  const dst = new Uint8Array(HEAD + n * ROW);
  dst.set(src.subarray(0, HEAD)); dst[0] = SNAP;
  let j = HEAD + 2;
  for (let i = HEAD; i < dst.length; i += ROW) {
    const compact = i !== HEAD && kind !== SHORT;
    if (compact) {
      const diff = kind === SEQUENCE ? 1 : (src[j++] << 24) >> 24;
      const id = idAt(dst,i-ROW) + diff;
      if (id < 0 || id > 65535) return null;
      dst[i] = id & 255; dst[i+1] = id >> 8;
    }
    for (let k = compact ? 2 : 0; k < 7; k++) dst[i+k] = src[j++];
    const tag = src[j++];
    dst[i+7] = tag & 64 ? 255 : src[j++];
    dst[i+8] = tag & 64 ? 255 : src[j++];
    if (!(tag & 128)) { dst[i+9] = src[j++]; dst[i+10] = src[j++]; }
    dst[i+11] = tag & 32 ? src[j++] : tag & 31;
    if (j > src.length) return null;
  }
  return j === src.length ? dst.buffer : null;
}

// 直前に実際に出した位置との比較。送信待ちの間に捨てられた位置は基準にしない。
export function positionFilter() {
  let last, skipped = false;
  return (m, bundled = false) => {
    const dt = last ? m.c - last.c : 0;
    const same = dt > 0 && last.r === m.r && last.m === m.m && last.d === m.d &&
      last.hp === m.hp && last.w === m.w;
    if (same && last.f === m.f && !m.m && dt < NET.idleRepeat && m.x === last.x && m.z === last.z) return false;
    const vx = last?.vx || 0, vz = last?.vz || 0;
    const walk = same && m.m && !m.d && dt <= 3 / NET.hz;
    const straight = walk && last.f === m.f &&
      Math.hypot(vx - (m.vx || 0), vz - (m.vz || 0)) <= NET.strideSpeed &&
      Math.hypot(m.x - last.x - vx * dt, m.z - last.z - vz * dt) <= NET.strideError;
    // 旋回中も直前の送信位置からの誤差で判断。省略後の2周期分は次回の判定だけに使う。
    const steps = skipped ? 2 : 1;
    const turn = walk && !m.w && m.f !== last.f && (m.vx || m.vz) && (vx || vz) &&
      Math.abs(m.f-last.f) <= NET.turnAngle*steps &&
      Math.hypot(vx-(m.vx||0),vz-(m.vz||0)) <= NET.turnSpeed*steps &&
      Math.hypot(m.x-last.x-vx*dt,m.z-last.z-vz*dt) <= NET.turnError*steps*steps;
    const predictable = straight || turn;
    // 同時に別の便があれば同梱し、次の単独便を省けるようにする。
    if (!bundled && predictable && last.stride && !skipped && dt < 1.5 / NET.hz) {
      skipped = true;
      return false;
    }
    skipped = false;
    last = { ...m, stride: !!predictable };
    return last;
  };
}

// 種類・歩行/ダウン/等速・冒険番号・時刻・小数2桁の6項目。範囲外や精度が違うときは元の文字列へ。
export function position(m) {
  if (!Number.isFinite(m.c) || !Number.isInteger(m.r) || m.r < 0 || m.r > 0xffffffff) return null;
  const b = new ArrayBuffer(LENGTH), v = new DataView(b);
  v.setUint8(0, POSITION);
  // 上位5ビット。0は旧端末（不明）、1〜31は生存中の残量。ダウンは既存のフラグ。
  const hp = Number.isInteger(m.hp) && m.hp>0 && m.hp<=31 ? m.hp : 0;
  v.setUint8(1, (hp << 3) | (m.m ? 1 : 0) | (m.d ? 2 : 0) | (m.stride ? 4 : 0));
  v.setUint32(2, m.r, true);
  v.setFloat64(6, m.c, true);
  for (let i = 0; i < fields.length; i++) {
    const x = m[fields[i]] ?? (i < 3 ? NaN : 0), n = Math.round(x * 100);
    if (n < -32768 || n > 32767 || n / 100 !== x) return null;
    v.setInt16(14 + 2 * i, n, true);
  }
  return b;
}

function readPosition(v) {
  if (v.byteLength !== LENGTH) return null;
  const flags = v.getUint8(1);
  const m = { t:'p', r:v.getUint32(2,true), c:v.getFloat64(6,true) };
  if (flags >> 3) m.hp = flags >> 3;
  if (flags & 1) m.m = 1;
  if (flags & 2) m.d = 1;
  if (flags & 4) m.stride = true;
  for (let i = 0; i < fields.length; i++) {
    const x = v.getInt16(14 + 2 * i, true) / 100;
    if (x || i < 3) m[fields[i]] = x;
  }
  return m;
}

// 1通ならそのまま。複数は種類4の後ろに長さと中身を交互に並べる。長さはUTF-8のバイト数。
export function transmit(parts, send) {
  if (parts.length <= 1) { if (parts.length) send(parts[0]); return; }
  let start = 0, size = 1;
  const bytes = [];
  function emit(end) {
    if (end === start + 1) send(parts[start]);
    else if (end > start) {
      const b = new Uint8Array(size), v = new DataView(b.buffer);
      b[0] = GROUP;
      for (let i = start, at = 1; i < end; i++) {
        v.setUint16(at, bytes[i].length, true);
        b.set(bytes[i], at + 2);
        at += 2 + bytes[i].length;
      }
      send(b.buffer);
    }
    start = end; size = 1;
  }
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const raw = typeof p === 'string' ? encoder.encode(p) : new Uint8Array(p);
    if (size + 2 + raw.length > NET.batchBytes || i - start >= MAX_PARTS) emit(i);
    bytes.push(raw);
    size += 2 + raw.length;
  }
  emit(parts.length);
}

// 一部だけ先に処理しない。部屋の管理通知や入れ子は同梱できない。
// 同梱から切り出すコピーは、受け手が独立したバッファを使う生の敵・攻撃だけ。
function readPart(b, offset = 0, size = b.byteLength) {
  const bytes = new Uint8Array(b, offset, size), kind = bytes[0];
  if (kind === SHORT || kind === DELTA || kind === SEQUENCE) return expand(bytes);
  if (kind === POSITION) return readPosition(new DataView(b, offset, size));
  if (kind === SNAP || kind === HITS) {
    if (kind === SNAP ? size < HEAD || (size-HEAD) % ROW : size !== 7 + bytes[1] * 8) return null;
    return offset ? b.slice(offset, offset+size) : b;
  }
  if (kind !== 123) return null; // JSON の {
  try {
    const m = JSON.parse(decoder.decode(bytes));
    if (m.t === 'w' || m.t === 'p') return m;
  } catch {}
  return null;
}

export function receive(b, dispatch) {
  if (!b.byteLength || b.byteLength > NET.batchBytes) return;
  const v = new DataView(b);
  if (v.getUint8(0) !== GROUP) {
    const p = readPart(b);
    if (p) dispatch(p);
    return;
  }
  const parts = [];
  for (let i = 1; i < b.byteLength;) {
    if (parts.length >= MAX_PARTS || i + 2 > b.byteLength) return;
    const n = v.getUint16(i, true); i += 2;
    if (!n || i + n > b.byteLength) return;
    const p = readPart(b, i, n);
    if (!p) return;
    parts.push(p);
    i += n;
  }
  for (const part of parts) dispatch(part);
}
