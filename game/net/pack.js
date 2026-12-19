// ペア通信の 詰め方（計算だけ・画面も 通信も さわらない＝node で 点検できる：tools/pairWorld.mjs）
// 敵の まとめ（ホスト → 相手・毎秒 NET.foeHz 回）：頭 12バイト＋1体 12バイト
//   頭：種類 1・世代 gen・冒険の 番号 run・知らせの 通し番号 ev・受けとった ダメージの 番号 ack・ゲージ・位置の通し番号・生きて いる 数
//   1体：id 2・x 2・z 2・向き 1・hp（最大との 割合）2・動き mode 1・動きの 進み k 1・しるし 1
// 当てた ダメージ（相手 → ホスト）：頭 6バイト＋1体 8バイト（id 2・ダメージ 4・はじく 向き 2）＋末尾に進行役の世代 1バイト
export const SNAP = 1, HITS = 2, POS = 400;
export const MODES = ['walk', 'wind', 'hit', 'rec', 'dash', 'rear', 'sniff'];
export const FLAG = { aggro: 1, alt: 2, frz: 4, psn: 8, brn: 16, fall: 32, aim: 64, tell: 128 };
const HEAD = 12, REC = 12, i16 = v => Math.max(-32767, Math.min(32767, Math.round(v))), u8 = v => Math.max(0, Math.min(255, Math.round(v)));
const TAU = Math.PI * 2;

// list：{ id, x, z, ry, hp（0〜1）, mode（MODES の 番号）, k（0〜1）, flags }
export function packFoes(h, list) {
  const b = new ArrayBuffer(HEAD + list.length * REC), v = new DataView(b);
  v.setUint8(0, SNAP); v.setUint8(1, h.gen & 255); v.setUint16(2, h.run & 65535, true); v.setUint16(4, h.ev & 65535, true); v.setUint16(6, h.ack & 65535, true);
  v.setUint8(8, u8(h.gauge * 255)); v.setUint8(9, h.serial || 0); v.setUint16(10, Math.min(65535, h.count), true);
  let o = HEAD;
  for (const e of list) {
    v.setUint16(o, e.id & 65535, true); v.setInt16(o + 2, i16(e.x * POS), true); v.setInt16(o + 4, i16(e.z * POS), true);
    v.setUint8(o + 6, Math.round(((e.ry % TAU) + TAU) % TAU / TAU * 256) & 255);
    v.setUint16(o + 7, e.hp > 0 ? Math.max(1, Math.min(65535, Math.ceil(e.hp * 65535))) : 0, true);   // 生きて いる 敵は 0 に しない
    v.setUint8(o + 9, e.mode); v.setUint8(o + 10, u8(e.k * 255)); v.setUint8(o + 11, e.flags & 255); o += REC;
  }
  return b;
}
export function unpackFoes(b) {
  const v = new DataView(b), n = Math.floor((b.byteLength - HEAD) / REC);
  if (b.byteLength < HEAD || b.byteLength % REC || v.getUint8(0) !== SNAP) return null;
  const h = { gen: v.getUint8(1), run: v.getUint16(2, true), ev: v.getUint16(4, true), ack: v.getUint16(6, true), gauge: v.getUint8(8) / 255, count: v.getUint16(10, true) }, list = [];
  if (v.getUint8(9)) h.serial = v.getUint8(9);
  for (let i = 0, o = HEAD; i < n; i++, o += REC) list.push({ id: v.getUint16(o, true), x: v.getInt16(o + 2, true) / POS, z: v.getInt16(o + 4, true) / POS, ry: v.getUint8(o + 6) / 256 * TAU,
    hp: v.getUint16(o + 7, true) / 65535, mode: v.getUint8(o + 9), k: v.getUint8(o + 10) / 255, flags: v.getUint8(o + 11) });
  return { h, list };
}

// list：{ id, dmg, kx, kz }（1通に 255体まで）
export function packHits(h, list) {
  const n = Math.min(255, list.length), b = new ArrayBuffer(6 + n * 8 + (h.gen == null ? 0 : 1)), v = new DataView(b);
  if (h.gen != null) v.setUint8(6 + n * 8, h.gen);
  v.setUint8(0, HITS); v.setUint8(1, n); v.setUint16(2, h.run & 65535, true); v.setUint16(4, h.seq & 65535, true);
  for (let i = 0, o = 6; i < n; i++, o += 8) { const e = list[i]; v.setUint16(o, e.id & 65535, true); v.setFloat32(o + 2, e.dmg, true); v.setInt8(o + 6, Math.max(-127, Math.min(127, Math.round(e.kx * 8)))); v.setInt8(o + 7, Math.max(-127, Math.min(127, Math.round(e.kz * 8)))); }
  return b;
}
export function unpackHits(b) {
  const v = new DataView(b); if (b.byteLength < 6 || v.getUint8(0) !== HITS) return null;
  const n = Math.min(v.getUint8(1), Math.floor((b.byteLength - 6) / 8)), list = [];
  for (let i = 0, o = 6; i < n; i++, o += 8) list.push({ id: v.getUint16(o, true), dmg: v.getFloat32(o + 2, true), kx: v.getInt8(o + 6) / 8, kz: v.getInt8(o + 7) / 8 });
  const h = { run: v.getUint16(2, true), seq: v.getUint16(4, true) };
  // 古い点検用データと途中で切れた便には世代を付けない。戦闘では世代なしを受け付けない。
  if (b.byteLength === 7 + v.getUint8(1) * 8) h.gen = v.getUint8(b.byteLength - 1);
  return { h, list };
}
// 通し番号（16ビットで 回る）：a が b より 先か
export const ahead = (a, b) => ((a - b) & 65535) > 0 && ((a - b) & 65535) < 32768;
