import { ROOK_ART } from './rookArt.js';
import { rookMap } from './rook.js';
// こまかい ボクセルの 立体の レシピ（指南書 47）。Y が 上・Z+ が 正面・1こま＝1。道具（b）は game/volume.js の 上
// はじめの 12こ（剣・盾・杖・弓・フリッパー・ソリ／ヒール・吸引・氷結の印・大爆発・バリア・疾風）は 指南書の 見本の 形。ほかは 同じ 作り方で 足した 物
// ふやす とき：ここに レシピを 1つ → 武器は WICON と HAND・スキルは VOL_OF に 1行
const { cos, sin, round, abs, min, max, floor, sqrt, PI } = Math, TAU = PI * 2;

export const VPAL = { w: 0xfff6d9, s: 0xbac4dc, d: 0x657095, k: 0x36334e, g: 0xf1a533, y: 0xffdf74, h: 0x95502e, b: 0x5a2d2c, t: 0xd9823e, r: 0xa63127, o: 0xff7119, f: 0xffdb32, c: 0x2ddde9, a: 0x2476c4, i: 0xb4ffff, v: 0x8547dd, p: 0xe7b5ff, l: 0x46d967, m: 0xc4ff85, e: 0x188668, j: 0x259cfa, u: 0x6954fd, n: 0x96a5cb, gs1: 0xffeeb0, gs2: 0xe09a30, gs3: 0x9c5a1c, gs4: 0xf6b848 };

// 刃（はば a・左が 明るく 右が 影・まん中に しのぎ）
export function blade(b, y0, y1, w, tip, c = ['w', 's', 'd', 'n']) {
  for (let y = y0; y <= y1; y++) {
    const a = y < y1 - tip ? w : round((y1 - y) * w / tip * .96);
    for (let x = -a; x <= a; x++) { const dp = abs(x) === a ? 0 : abs(x) < 1 ? 2 : 1; for (let z = -dp; z <= dp; z++) b.put(x, y, z, x === -a ? c[0] : x === a ? c[1] : x < 0 ? c[1] : x === 0 ? c[2] : c[3]); }
  }
}

export const VOL = {
  ...ROOK_ART,
  // ── 武器（見本 01〜06）
  sword(b) {
    b.handle(-15, -7); blade(b, -6, 18, 3, 4);
    for (let x = -7; x <= 7; x++) { const y = -7 + floor(abs(x) * .45); b.box(x, y - 1, -2, x, y, 2, 'g'); b.box(x, y, -2, x, y, 2, 'y'); }
    b.orb(0, -6, 0, 4, 4, 4, 'g', true); for (const q of [-1, 1]) b.crystal(0, -6, 3 * q, 2, 2);
  },
  shield(b, o) {   // 熔核の 大盾（iron：鉄の 盾＝同じ 形で 鉄の 面と 十字の 鋲）
    const F = o.tint ? ['D', 'C', 'D'] : o.iron ? ['d', 's', 'd'] : ['b', 'r', 'b'];
    for (let y = -14; y <= 14; y++) {
      const a = round(min(12, (y + 15) * 1.08, (15 - y) * 2.28));
      for (let x = -a; x <= a; x++) {
        const z = 3 - round(x * x / 39), edge = abs(x) >= a - 1 || y > 11 - abs(x) * .42 || y < -11 + abs(x) * .88;
        b.box(x, y, z - 2, x, y, z, edge ? 'd' : F[0]); b.put(x, y, z + 1, edge ? 's' : x % 4 === 0 ? F[2] : F[1]);
        if (edge) b.put(x, y, z + 2, y > 6 || x < 0 ? 'w' : 's');
        if (abs(x) === a && y < 9) b.put(x, y, z + 1, 'd');
      }
    }
    for (const q of [-1, 1]) {
      for (const y of [-5, 7]) b.orb(10 * q, y, 3, 1, 1, 1, 'g');
      b.box(-8, q * 5, -1, 8, q * 5, 0, 'h'); for (const x of [-7, 7]) b.put(x, q * 5, -2, 'g');
      b.box(-2, 5 * q - 1, -5, 2, 5 * q + 1, 0, 'd');
    }
    b.box(-1, -5, -6, 1, 5, -4, 'h'); for (const y of [-4, -1, 2, 4]) b.box(-1, y, -6, 1, y, -4, 'g');
    if (o.tint) b.crystal(0, 1, 5, 3, 4, 'L', 'w', 'C');
    else if (o.iron) { b.box(-1, -7, 4, 1, 8, 5, 's'); b.box(-6, 0, 4, 6, 2, 5, 's'); b.box(-1, -7, 5, -1, 8, 5, 'w'); b.box(-6, 2, 5, 6, 2, 5, 'w'); b.orb(0, 1, 5, 2, 2, 2, 'g'); }
    else {
      const flame = ['.....o.....', '.....oo....', '.....ooo...', '....oooo...', '..o.oofoo..', '.oooooffo.o', '.oooofffooo', 'oooofffffoo', 'ooofffwffoo', 'oooffwwffoo', '.ooffwwfoo.', '..oofffoo..', '....ooo....'];
      flame.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') b.box(i - 5, 6 - j, 4, i - 5, 6 - j, c === 'o' ? 5 : 6, c); }));
    }
    b.crystal(0, 11, 6, 3, 3, 'g', 'w', 't'); b.crystal(0, -11, 5, 2, 2, 'g', 'y', 't');
  },
  staff(b) {
    b.handle(-15, 4); for (const y of [-12, 0, 3]) b.box(-2, y, -2, 2, y + 1, 2, 'g');
    for (const q of [-1, 1]) {
      b.line([0, 3, 0], [q * 6, 8, 0], 'g', 1); b.line([q * 6, 8, 0], [q * 6, 13, 0], 'y', 1); b.line([q * 6, 13, 0], [q * 4, 16, 0], 'y');
      b.line([0, 4, 0], [0, 8, 4 * q], 'g', 1); b.put(0, 9, q * 4, 'y');
    }
    b.crystal(0, 12, 0, 4, 6); b.crystal(0, 3, 2, 2, 3);
  },
  bow(b, o) {   // hand：手に 持つ とき（つがえた 矢は なし）
    for (const q of [-1, 1]) {
      let prev = [6, 0, 0];
      for (let y = 0; y <= 16; y++) { const x = round(6 - 13 * (y / 16) ** 2); b.line(prev, [x, q * y, 0], y < 4 ? 'b' : y % 6 === 0 ? 'g' : 'h', 1); b.put(x, q * y, 1, y < 4 ? 'g' : 't'); prev = [x, q * y, 0]; }
      b.line([-7, 16 * q, 0], o.hand ? [-7, 0, 0] : [-11, 0, 0], 'w'); b.orb(-7, q * 16, 0, 1, 1, 1, 'y');
    }
    b.crystal(6, 0, 3, 2, 3, 'l', 'm', 'e');
    if (o.hand) return;
    b.line([-14, 0, 2], [12, 0, 2], 'y');
    for (let x = 10; x < 16; x++) { const r = round((15 - x) * .57); b.box(x, -r, 1, x, r, 2, 'l'); b.put(x, r, 2, 'm'); }
    for (const y of [-1, 1]) b.line([-10, y, 2], [-14, y * 3, 2], 'e', 1);
  },
  flipper(b, o) {   // one：片手ぶん（手に つける とき）
    for (const q of o.one ? [0] : [-1, 1]) {
      const x = q * 6, y = -q * 3, z = q * 3;
      b.orb(x, y, z, 6, 8, 4, 'h'); b.orb(x - 5, y - 1, z + 1, 3, 4, 3, 't');
      for (let k = -1; k <= 1; k++) { b.orb(x + 4 * k, y + 4 - abs(k), z, 2, 4, 4, 'b'); b.orb(x + 4 * k, y + 5 - abs(k), z + 1, 2, 3, 3, 't'); b.put(x + 4 * k - 1, y + 6 - abs(k), z + 4, 'y'); }
      b.box(x - 5, y - 9, z - 3, x + 5, y - 6, z + 3, 'b'); b.box(x - 6, y - 7, z - 4, x + 6, y - 5, z + 4, 'g'); b.box(x - 6, y - 5, z - 4, x + 6, y - 5, z + 4, 'y'); b.crystal(x, y - 6, z + 5, 2, 2);
      b.line([x - 3, y + 1, z + 4], [x, y - 1, z + 4], 'g'); b.line([x, y - 1, z + 4], [x + 3, y + 1, z + 4], 'g');
    }
  },
  sled(b) {
    for (const q of [-1, 1]) {
      b.box(6 * q - 1, -4, -13, 6 * q + 1, -3, 11, 'd'); b.box(6 * q - 1, -3, -13, 6 * q + 1, -3, 11, 's');
      b.line([6 * q, -4, -13], [6 * q, 0, -16], 's', 1);
      for (const z of [-8, 7]) b.box(6 * q - 1, -3, z - 1, 6 * q + 1, 1, z + 1, 'b');
    }
    for (let x = -8; x <= 8; x += 4) { b.box(x - 1, 1, -12, x + 1, 2, 12, 'h'); b.box(x - 1, 2, -12, x + 1, 2, 12, 't'); }
    for (const z of [-9, 8]) { b.box(-9, 3, z - 1, 9, 3, z + 1, 'g'); for (const q of [-1, 1]) b.put(7 * q, 4, z, 'w'); }
    b.line([-6, 0, -16], [0, 4, -17], 'r', 1); b.line([6, 0, -16], [0, 4, -17], 'r', 1); b.line([0, 4, -17], [-7, 6, -18], 'r', 1);
  },
  // ── 武器（同じ 作り方で 足した 7つ）
  greatsword(b) {   // こはくの 大剣：はばの 広い こはく色の 刃・金の 大きな つば
    b.handle(-17, -9); blade(b, -6, 18, 5, 6, ['gs1', 'gs2', 'gs3', 'gs4']);
    for (let x = -8; x <= 8; x++) { const y = -8 + floor(abs(x) * .3); b.box(x, y - 1, -2, x, y, 2, 'g'); b.box(x, y, -2, x, y, 2, 'y'); }
    for (const q of [-1, 1]) { b.orb(8 * q, -6, 0, 2, 2, 2, 'g'); b.crystal(0, -7, 3 * q, 2, 2, 0xffc24a, 'w', 0xb86a1c); }
  },
  dagger(b, o) {   // 旅人の 双刃（one：片手ぶん）
    const one = (X, Z, f) => {
      for (let j = -12; j <= -7; j++) b.box(X - 1, j * f, Z - 1, X + 1, j * f, Z + 1, j % 2 ? 'h' : 'b');
      b.box(X - 1, -14 * f, Z - 1, X + 1, -13 * f, Z + 1, 'g'); b.box(X - 4, -6 * f, Z - 1, X + 4, -6 * f, Z + 1, 'g'); b.box(X - 3, -5 * f, Z - 1, X + 3, -5 * f, Z + 1, 'y');
      for (let y = -4; y <= 13; y++) { const a = y < 8 ? 2 : round((13 - y) * .4); for (let x = -a; x <= a; x++) for (let z = abs(x) === a && a ? 0 : -1; z <= (abs(x) === a && a ? 0 : 1); z++) b.put(X + x, y * f, Z + z, x === -a ? 'w' : x === a ? 'd' : x < 0 ? 's' : 'n'); }
      b.crystal(X, -6 * f, Z + 2, 1, 1, 'l', 'm', 'e');
    };
    if (o.one) one(0, 0, 1); else { one(-5, 3, 1); one(5, -3, -1); }
  },
  relic(b) {   // 旅人の 聖鈴：木の 柄・金の 鈴・赤い ひも
    b.handle(-17, 2);
    for (let j = 0; j <= 12; j++) { const r = j < 2 ? 8 : round(7.4 * cos((j - 2) / 10 * 1.35)); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) b.put(x, 3 + j, z, j < 2 ? 'y' : x < -1 && z > 0 ? 'y' : x > 2 || z < -2 ? 't' : 'g'); }
    b.orb(0, 17, 0, 2, 2, 2, 'y'); b.orb(0, 2, 0, 2, 2, 2, 'w');
    b.box(-2, -3, -2, 2, -2, 2, 'r'); b.line([2, -3, 1], [5, -9, 2], 'r', 1); b.line([-2, -3, 1], [-4, -8, 2], 'r');
  },
  spear(b) {   // 旅の 鉄槍：長い 柄・赤い ふさ・鉄の 穂先
    for (let y = -20; y <= 9; y++) b.box(-1, y, -1, 1, y, 1, y % 5 === 0 ? 'b' : 'h');
    b.box(-2, -21, -2, 2, -20, 2, 'g'); b.box(-2, 9, -2, 2, 10, 2, 'g'); b.box(-2, 10, -2, 2, 10, 2, 'y');
    b.orb(0, 7, 0, 3, 2, 3, 'r'); for (const [x, z] of [[-3, 0], [3, 1], [0, 3], [1, -3]]) b.line([x, 6, z], [x * 1.3, 1, z * 1.3], 'r');
    b.crystal(0, 16, 0, 3, 6, 's', 'w', 'd');
  },
  axe(b) {   // 木こりの 斧：木の 柄・片がわの 広い 刃
    b.handle(-17, 10);
    b.box(-2, 3, -2, 2, 9, 2, 'd'); b.box(-5, 4, -1, -3, 8, 1, 'd'); b.box(-2, 3, -2, 2, 3, 2, 'g'); b.box(-2, 9, -2, 2, 9, 2, 'g');
    for (let x = 3; x <= 11; x++) { const h = round(3 + (x - 3) * .95), dp = x >= 10 ? 0 : 1; for (let y = 6 - h; y <= 6 + h; y++) for (let z = -dp; z <= dp; z++) b.put(x, y, z, x >= 10 ? 'w' : y > 6 + h - 2 ? 's' : x > 6 ? 's' : 'd'); }
  },
  hammer(b) {   // 鉄の ハンマー：太い 柄・大きな 鉄の 頭と 金の 帯
    b.handle(-17, 6);
    b.box(-9, 7, -5, 9, 16, 5, 'd'); b.box(-8, 17, -4, 8, 17, 4, 's'); b.box(-8, 6, -4, 8, 6, 4, 'k');
    for (const q of [-1, 1]) { b.box(10 * q, 8, -4, 10 * q, 15, 4, q < 0 ? 'w' : 's'); b.box(5 * q - 1, 6, -6, 5 * q + 1, 17, 6, 'g'); b.box(5 * q - 1, 17, -6, 5 * q + 1, 17, 6, 'y'); }
    b.crystal(0, 11, 6, 2, 3, 'o', 'f', 'r');
  },
  crossbow(b) {   // 木の 石弓：前（Z+）へ のびる 台木・横に はる 弓・つがえた 矢
    b.box(-1, -1, -12, 1, 1, 10, 'h'); b.box(-1, 2, -12, 1, 2, 10, 't'); b.box(-1, -6, -10, 1, -2, -8, 'b'); b.box(-2, -1, -13, 2, 2, -12, 'g'); b.put(0, -2, -5, 'g');
    for (const q of [-1, 1]) { b.line([0, 1, 10], [q * 8, 1, 8], 'h', 1); b.line([q * 8, 1, 8], [q * 13, 1, 3], 'b', 1); b.orb(q * 13, 1, 3, 1, 1, 1, 'y'); b.line([q * 13, 1, 3], [0, 3, -4], 'w'); }
    b.line([0, 3, -4], [0, 3, 12], 'y'); b.box(-1, 2, 12, 1, 4, 13, 's'); b.put(0, 3, 14, 'w'); b.box(-1, 0, 9, 1, 3, 10, 'g');
  },
  // ── 指南書 40 の さいごの 4系統（12/16）
  ironball(b) {   // 鋼の 鉄球：短い 柄・鎖・とげの ある 玉
    b.handle(-18, -8); for (let i = 0; i < 4; i++) b.orb(0, -6 + i * 3, 0, 1, 1, 1, i % 2 ? 's' : 'd');
    b.orb(0, 12, 0, 7, 7, 7, 'd'); b.orb(-2, 14, 3, 3, 3, 2, 's');
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]) { b.box(x * 7 - 1, 12 + y * 7 - 1, z * 7 - 1, x * 7 + 1, 12 + y * 7 + 1, z * 7 + 1, 's'); b.put(x * 9, 12 + y * 9, z * 9, 'w'); b.put(x * 8, 12 + y * 8, z * 8, 'w'); }
  },
  net(b) {   // 漁師の 投網：ひろがる 網の 目・ふちの おもり・手もとの 綱
    b.handle(-18, -9); b.line([0, -9, 0], [0, 9, 0], 'w', 1);
    for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) { const q = x * x + z * z; if (q <= 104 && ((x + 30) % 3 === 0 || (z + 30) % 3 === 0)) b.put(x, round(9 - q / 9), z, (x + 30) % 3 === 0 && (z + 30) % 3 === 0 ? 'w' : 't'); }
    for (let k = 0; k < 8; k++) b.orb(round(10 * cos(k * TAU / 8)), -3, round(10 * sin(k * TAU / 8)), 1, 1, 1, 'd');
  },
  cannon(b) {   // 手作り 雪玉砲：前（Z+）へ 向く 木の 筒・鉄の たが・口に 白い 玉
    for (let z = -11; z <= 10; z++) { const band = z === -7 || z === 2 || z >= 9, r = band ? 6 : 5; for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { const q = x * x + y * y; if (q <= r * r + 1 && (q > (r - 2) ** 2 || z < 8)) b.put(x, y + 2, z, band ? (y > 2 ? 's' : 'd') : y > 2 ? 't' : (x + 20) % 3 === 0 ? 'b' : 'h'); } }
    b.orb(0, 2, 9, 4, 4, 3, 'w'); b.box(-1, -9, -7, 1, -4, -5, 'b'); b.box(-3, -3, -13, 3, 7, -12, 'g'); b.box(-1, 8, -3, 1, 9, 1, 'y');
  },
  fish(b) {   // 木魚ブーメラン：平たい 木の 魚（上が 頭）
    for (let y = -14; y <= 15; y++) { const w = y < -8 ? round(2 + (-8 - y) * 1.2) : round(1 + 6 * sin(PI * (y + 8) / 23) ** .6); for (let x = -w; x <= w; x++) { const dp = abs(x) >= w ? 0 : 1; for (let z = -dp; z <= dp; z++) b.put(x, y, z, y < -8 ? 'b' : x === -w ? 't' : y % 5 === 0 && y < 8 ? 'b' : 'h'); } }
    b.put(2, 11, 2, 'k'); b.put(2, 11, -2, 'k'); b.box(-1, 2, 2, 1, 4, 2, 'y'); for (let i = 0; i < 4; i++) b.put(7 + (i > 1 ? 1 : 0), 3 - i, 0, 'b');
  },
  seal(b) {   // 若葉の 聖印：柄の 先に 葉の 紋の 円盤
    b.handle(-17, 1);
    for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) { const q = x * x + y * y; if (q <= 68) for (let z = -1; z <= 1; z++) b.put(x, y + 10, z, q > 46 ? (z === 1 && x < 0 ? 'y' : 'g') : z === 1 ? (abs(x) < 1 || abs(abs(x) - y * .5 - 1) < .8 && y > -4 ? 'm' : 'l') : 'e'); }
    b.orb(0, 20, 0, 1, 2, 1, 'm'); b.orb(-2, 21, 0, 2, 1, 1, 'l'); b.box(-2, 1, -2, 2, 2, 2, 'g');
  },
  tome(b) {   // 星守りの 聖典：星の ついた 本
    b.box(-7, -12, -3, 7, 10, 3, 'u'); b.box(-6, -11, -2, 8, 9, 2, 'w'); b.box(-7, -12, -3, -6, 10, 3, 0x4a3ad0); b.box(-7, -12, 3, 7, 10, 3, 'u'); b.box(-7, -12, -3, 7, 10, -3, 0x4a3ad0);
    for (const [x, y] of [[-6, -11], [6, -11], [-6, 9], [6, 9]]) b.box(x - 1, y - 1, 3, x + 1, y + 1, 4, 'g');
    b.orb(0, -1, 4, 3, 3, 1, 'y', true); for (const [x, y] of [[0, 4], [0, -6], [5, -1], [-5, -1]]) b.put(x, y, 4, 'y'); b.put(0, -1, 5, 'w');
    b.line([3, 10, 0], [4, 14, 0], 'r'); b.line([3, -12, 0], [4, -16, 1], 'r', 1);
  },
  // ── スキル（足した 4つ：雷雲招来・反撃の響き・星の加護・守護の大精霊）
  thunder(b) {
    b.orb(-6, 9, 0, 6, 4, 5, 0x6a7ab0); b.orb(3, 10, 1, 7, 5, 5, 0x7a8ac0); b.orb(9, 8, -1, 5, 4, 4, 0x5a6aa0); b.orb(-2, 12, 2, 4, 2, 3, 0xaab8e0); b.orb(5, 13, 2, 3, 2, 3, 0xc0cce8);
    const P = [[1, 5, 2], [-5, -1, 2], [1, -2, 2], [-4, -12, 2]]; for (let i = 0; i < 3; i++) { b.line(P[i], P[i + 1], 'f', 1); b.line([P[i][0], P[i][1], 4], [P[i + 1][0], P[i + 1][1], 4], 'w'); }
    b.line([6, 4, 0], [9, -3, 0], 'f'); b.line([9, -3, 0], [7, -7, 0], 'y'); b.sparks();
  },
  counter(b) {
    for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) { const q = x * x + y * y; if (q <= 70) b.box(x, y, -1, x, y, q > 48 ? 1 : 0, q > 48 ? 'g' : x % 4 === 0 ? 'd' : 's'); }
    b.orb(0, 0, 1, 2, 2, 2, 'y'); for (const [r, z, c] of [[11, 5, 'f'], [14, 9, 'o']]) for (let i = -30; i <= 30; i++) { const a = i / 30 * 1.1; b.put(r * sin(a), r * cos(a) - 4, z, c); b.put(r * sin(a), -r * cos(a) + 4, z, c); }
    b.sparks();
  },
  bless(b) {
    b.orb(0, 0, 0, 7, 7, 4, 'y', true); b.orb(-1, 1, 3, 3, 3, 2, 'w', true);
    for (let j = 0; j < 8; j++) { const a = j * PI / 4; b.line([8 * cos(a), 8 * sin(a), 0], [(j % 2 ? 11 : 14) * cos(a), (j % 2 ? 11 : 14) * sin(a), 0], j % 2 ? 'f' : 'w'); }
    b.hoop(0, 0, 0, 13, 5, 'f', true); for (const [x, y, z] of [[-11, 9, 3], [11, -8, -3], [9, 10, -2]]) b.orb(x, y, z, 2, 2, 2, 'y', true);
    b.sparks();
  },
  guardian(b) {   // 守護の大精霊：まるい 精霊と 光の 盾
    b.orb(0, -2, 0, 8, 9, 7, 0xdff2ff); b.orb(0, -4, 3, 5, 6, 5, 0xffffff); b.orb(-7, -3, 0, 2, 4, 2, 0xbfe8ff); b.orb(7, -3, 0, 2, 4, 2, 0xbfe8ff);
    for (const q of [-1, 1]) { b.box(3 * q, 2, 6, 3 * q, 3, 7, 'k'); b.orb(4 * q, -11, 2, 2, 1, 3, 'g'); } b.box(-1, 0, 7, 1, 0, 8, 'g'); b.put(0, -1, 8, 't');
    b.hoop(0, 10, 0, 5, 5, 'y', true); b.hoop(0, 10, 0, 4, 4, 'f', true);
    b.crystal(9, -5, 6, 3, 5, 'c', 'i', 'a'); b.sparks();
  },
  // ── スキル（見本 07〜12）
  heal(b) {
    for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) if (min(abs(x), abs(y)) <= 3) {
      const a = min(3 - min(abs(x), abs(y)), 10 - max(abs(x), abs(y)));
      b.box(x, y + 2, -2, x, y + 2, 2, 'e'); for (const s of [-1, 1]) b.put(x, y + 2, s * (a === 0 ? 2 : 3), a === 0 ? 'l' : a === 1 ? 'm' : 'w');
    }
    b.hoop(0, -10, 0, 13, 13, 'l', true); b.hoop(0, -11, 0, 9, 9, 'm', true); b.sparks();
  },
  vortex(b) {
    for (let j = 0; j < 3; j++) for (let n = 0; n < 120; n++) {
      const t = n / 120, a = TAU * j / 3 + 5 * t, r = 14 - 12 * t, x = r * cos(a), y = 6 - 14 * t, z = r * sin(a);
      b.orb(x, y, z, t < .46 ? 2 : 1, 1, t < .46 ? 2 : 1, 'a'); b.put(x, y + 1, z, 'c'); b.put(x, y + 1, z + 1, 'i');
    }
    b.crystal(0, -5, 0, 3, 5, 'i', 'w', 'j'); b.sparks();
  },
  frost(b) {
    for (let j = 0; j < 6; j++) {
      const a = j * TAU / 6, v = (r, t = 0, z = 0) => [r * cos(a) - t * sin(a), r * sin(a) + t * cos(a), z];
      b.line(v(0), v(14), 'j', 1); b.line(v(1, 0, 1), v(14, 0, 1), 'i');
      for (const s of [-1, 1]) { b.line(v(8), v(12, 4 * s, 2 * s), 'c', 1); b.line(v(8, 0, 1), v(12, 4 * s, 2 * s + 1), 'w'); b.line(v(0, 0, 2 * s), v(6, 0, 6 * s), 'a', 1); b.put(...v(6, 0, 6 * s), 'i'); }
    }
    b.crystal(0, 0, 0, 5, 6); for (const q of [-1, 1]) b.orb(0, 0, 5 * q, 3, 3, 3, 'w', true); b.sparks();
  },
  blast(b) {
    for (let j = 0; j < 26; j++) {
      const a = j * 2.4, y = (j - 12.5) / 13, r = sqrt(1 - y * y), len = 10 + j % 6;
      for (let i = len; i >= 3; i--) { const k = round(2 * (1 - i / len)); b.orb(i * cos(a) * r, i * y, i * sin(a) * r, k || 1, k || 1, k || 1, i > 9 ? 'o' : i > 6 ? 'f' : 'w'); }
    }
    b.orb(0, 0, 0, 6, 6, 6, 'w'); b.hoop(0, 0, 0, 16, 16, 'g', true); b.sparks();
  },
  barrier(b) {
    for (const q of [-1, 1]) for (let j = 0; j < 6; j++) {
      const pt = (n, z, r = 13) => [r * sin(n * TAU / 6), r * cos(n * TAU / 6), z];
      b.line(pt(j, q * 5), pt(j + 1, q * 5), 'v', 1); b.line(pt(j, q * 6), pt(j + 1, q * 6), 'p');
      b.line(pt(j, 5), pt(j, -5), 'u'); b.line(pt(j, 5 * q), pt(j, 8 * q, 0), 'v');
    }
    b.orb(0, 0, 0, 7, 9, 6, 'v', true); b.crystal(0, 0, 0, 5, 7, 'p', 'w', 'u'); b.sparks();
  },
  gale(b) {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 112; i++) {
      const t = i / 112, a = TAU * k / 3 + t * 4, r = 14 - t * 10, x = r * cos(a), y = 11 - 22 * t, z = r * sin(a);
      b.orb(x, y, z, 1, 2, 1, 'e'); b.put(x, y + 1, z + 1, 'c'); b.put(x, y + 2, z, 'i');
    }
    for (let j = 0; j < 5; j++) b.orb(13 * cos(j * 1.25), j * 4 - 7, 13 * sin(j * 1.25), 2, 1, 1, 'm', true);
    b.sparks();
  },
  inferno(b) {   // 業火：立ちのぼる 炎と 火の 粉
    for (let y = -11; y <= 13; y++) { const t = (y + 11) / 24, r = Math.max(0, round(8 * (1 - t) ** .7 * (.75 + .25 * sin(t * 9)))), ox = round(2 * sin(t * 5)); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const q = x * x + z * z; if (q <= r * r + 1) b.put(x + ox, y, z, q < r * r * .2 ? 'w' : q < r * r * .55 ? 'f' : 'o'); } }
    for (const [x, y, z] of [[-9, 2, 3], [10, 5, -2], [-7, 9, -4], [8, -3, 6], [3, 14, 2]]) { b.orb(x, y, z, 1, 2, 1, 'o'); b.put(x, y + 1, z + 1, 'f'); }
    b.hoop(0, -11, 0, 13, 13, 'r', true); b.hoop(0, -11, 0, 10, 10, 'o', true); b.sparks();
  },
  // ── スキル（同じ 作り方で 足した 6つ）
  quake(b) {   // 大地の衝撃：割れた 地面から 岩が つき出る
    for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) if (x * x + z * z <= 170) { const cr = abs(x - z * .35 + 2 * sin(z * .7)) < 1.2; b.box(x, -10, z, x, cr ? -9 : -8, z, cr ? 'k' : (x * 3 + z * 5) % 4 ? 0x8a6a4a : 0x9c7a56); if (!cr) b.put(x, -7, z, (x + z) % 3 ? 0xb8996a : 0xc8aa7a); }
    b.crystal(-5, -1, 2, 4, 8, 0xb8a078, 0xf0e2bc, 0x7a6248); b.crystal(5, -3, -3, 3, 6, 0xa89068, 0xe8d8b0, 0x6e5840); b.crystal(2, -5, 7, 2, 4, 0xb8a078, 0xf0e2bc, 0x7a6248); b.crystal(-8, -5, -6, 2, 3, 0xa89068, 0xe8d8b0, 0x6e5840);
    b.hoop(0, -6, 0, 15, 15, 'g', true); b.sparks();
  },
  starfall(b) {   // 星降り：尾を 引いて 落ちる 星
    const star = (x, y, z, r, len) => { b.orb(x, y, z, r, r, r, 'y', true); for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) b.line([x, y, z], [x + dx * (r + 2), y + dy * (r + 2), z + dz * (r + 2)], 'w'); b.line([x + 2, y + r, z - 1], [x + len * .55, y + len, z - len * .3], 'f', 1); b.line([x + 2, y + r + 1, z], [x + len * .55, y + len, z - len * .3 + 1], 'w'); };
    star(-4, -6, 3, 5, 15); star(8, -2, -6, 3, 11); star(-11, 3, -4, 2, 8); b.sparks();
  },
  bloom(b) {   // 毒花開花：むらさきの 花びらと 緑の しずく
    for (let j = 0; j < 6; j++) { const a = j * TAU / 6 + .5; b.orb(8 * cos(a), 2 + 8 * sin(a), -abs(sin(a * 3)) | 0, 5, 5, 2, 'v'); b.orb(6 * cos(a), 2 + 6 * sin(a), 2, 3, 3, 1, 'p'); }
    b.orb(0, 2, 2, 4, 4, 3, 'l'); b.orb(-1, 3, 4, 2, 2, 2, 'm'); b.line([0, -5, -1], [1, -13, -2], 'e', 1);
    for (const [x, y] of [[-11, -9], [9, -11], [13, -3]]) { b.orb(x, y, 3, 1, 2, 1, 'l'); b.put(x, y + 1, 4, 'm'); }
    b.sparks();
  },
  lance(b) {   // 一点突破：光の 槍と 2つの 輪
    b.line([0, -14, 0], [0, 7, 0], 'w', 1); b.crystal(0, 12, 0, 4, 7, 'i', 'w', 'j');
    b.hoop(0, -1, 0, 7, 7, 'c', true); b.hoop(0, -1, 0, 6, 6, 'i', true); b.hoop(0, -8, 0, 4, 4, 'j', true); b.orb(0, -14, 0, 2, 2, 2, 'i', true); b.sparks();
  },
  torrent(b) {   // 無彩の奔流：だんだん 広がる 3つの 波
    [[5, -7, 'w'], [9, 0, 0xe4e8f2], [13, 7, 's']].forEach(([r, z, c], n) => { b.hoop(0, 0, z, r, r, c, false, 1); b.hoop(0, 0, z + 1, r, r, 'w'); for (let j = 0; j < 4 + n * 2; j++) { const a = j * TAU / (4 + n * 2) + n; b.orb((r + 2) * cos(a), (r + 2) * sin(a), z, 1, 1, 1, 'w', true); } });
    b.orb(0, 0, -9, 3, 3, 3, 'w', true); b.sparks();
  },
  aurora(b) {   // 極光の調べ：3色の 光の 帯
    [['l', 'm'], ['c', 'i'], ['v', 'p']].forEach(([c, hi], k) => { for (let i = 0; i <= 90; i++) { const x = -14 + 28 * i / 90, y = 3.4 * sin(i / 90 * TAU + k * 2.1) + (k - 1) * 7 + 1, z = (k - 1) * 5 + 2 * sin(i / 90 * TAU * .5); b.box(x, y - 2, z, x, y + 1, z, c); b.put(x, y + 2, z, hi); } });
    b.crystal(0, -12, 0, 2, 3, 'm', 'w', 'e'); b.sparks();
  },
};

// 武器の 模型の 名前 → アイコン（[レシピ, むき〔左右・上下・かたむき〕, 作り分け]）
export const WICON = {
  gemspit:['gemspit',[-.42,.19,-.32]],choir:['choir',[-.38,.21,-.2]],
  voice:['voice',[-.81,.35,.12]],nestbox:['nestbox',[-.55,.35,-.08]],
  sword: ['sword', [-.52, .24, -.64]], shield: ['shield', [-.46, .21, -.14], { iron: 1 }], staff: ['staff', [-.6, .17, -.57]], bow: ['bow', [-.43, .23, .69]],
  flipper: ['flipper', [-.36, .34, -.33]], sled: ['sled', [-.67, .78, 0]],
  greatsword: ['greatsword', [-.52, .24, -.64]], twinblade: ['dagger', [-.5, .26, -.5]], relic: ['relic', [-.5, .2, -.4]], spear: ['spear', [-.5, .2, -.7]],
  axe: ['axe', [-.45, .22, -.5]], hammer: ['hammer', [-.55, .26, -.5]], crossbow: ['crossbow', [-.75, .55, 0]],
  ironball: ['ironball', [-.5, .22, -.5]], net: ['net', [-.5, .5, -.25]], cannon: ['cannon', [-.75, .45, 0]], boomerang: ['fish', [-.35, .2, -.6]],
};
// 手に 持つ とき（箱の 模型と 同じ 大きさ・握りに 合わせる。fit＝そろえる 軸・rot＝回す・sq＝つぶす・off＝ずらす・k＝大きさ）
export const HAND = {
  gemspit:{vol:'gemspit'},choir:{vol:'choir'},voice:{vol:'voice',fit:'z'},nestbox:{vol:'nestbox'},
  sword: { vol: 'sword' }, staff: { vol: 'staff' }, greatsword: { vol: 'greatsword' }, spear: { vol: 'spear' }, axe: { vol: 'axe' }, hammer: { vol: 'hammer' }, relic: { vol: 'relic' },
  shield: { vol: 'shield', o: { iron: 1 }, off: [0, 0, .12] },
  bow: { vol: 'bow', o: { hand: 1 }, rot: [0, -PI / 2, 0], sq: [.6, 1, 1], off: [0, 0, -.08] },
  twinblade: { vol: 'dagger', o: { one: 1 }, rot: [0, 0, PI] },
  flipper: { vol: 'flipper', o: { one: 1 }, rot: [0, 0, PI] },
  sled: { vol: 'sled', fit: 'z', rot: [0, PI, 0], off: [0, .15, 0] },
  crossbow: { vol: 'crossbow', fit: 'z', off: [0, .04, 0] },
  ironball: { vol: 'ironball' }, net: { vol: 'net' }, boomerang: { vol: 'fish' }, cannon: { vol: 'cannon', fit: 'z', off: [0, .04, 0] },
};
// スキルの id → [レシピ, むき]
export const VOL_OF = {
  heal: ['heal', [-.46, .3, .06]], vortex: ['vortex', [-.36, 1.04, -.25]], silverBreath: ['frost', [-.4, .14, .18]], blast: ['blast', [-.37, .33, .18]], barrier: ['barrier', [-.45, .18, -.05]], gale: ['gale', [-.3, .33, -.33]],
  thunderCall: ['thunder', [-.35, .2, 0]], counterEcho: ['counter', [-.5, .2, 0]], starBless: ['bless', [-.4, .25, .1]], guardianSpirit: ['guardian', [-.45, .2, 0]], inferno: ['inferno', [-.4, .3, 0]], quake: ['quake', [-.5, .5, 0]], starfall: ['starfall', [-.3, .2, 0]], bloom: ['bloom', [-.35, .2, .1]], lance: ['lance', [-.4, .2, -.6]], torrent: ['torrent', [-.6, .25, 0]], aurora: ['aurora', [-.4, .3, .08]],
};

// 武器ごとの 作り分け（指南書 40 の 2本目・3本目）：同じ 形の レシピを 色（pal）と 小さな ちがいで 分ける。書いて いない 武器は その 種類の きほんの 形
export const WLOOK = {
  ...rookMap(d=>({pal:{C:d.color,D:d.shade},form:d.form})),
  moltenSword: { pal: { s: 0xff8a3a, d: 0xc23a1a, w: 0xffe08a, n: 0xf06a2a, c: 0xffd23a, i: 0xfff0a0, a: 0xe0661a } },
  echoSword: { pal: { s: 0x9fd8ff, d: 0x5a8ad8, w: 0xf0fbff, n: 0xb8e2ff, c: 0xc9a0f0, i: 0xf0d8ff, a: 0x8a5ad8, g: 0xb8c4dc, y: 0xe8f0ff } },
  frostTwin: { pal: { s: 0x9fe4ff, d: 0x4a9ad8, w: 0xffffff, n: 0xbfe8ff, l: 0x2ddde9, m: 0xb4ffff, e: 0x2476c4, g: 0xb8c4dc, y: 0xe8f0ff } },
  shadeTwin: { pal: { s: 0x5a9a6a, d: 0x2f5a3c, w: 0xc8f0b0, n: 0x6fb07a, h: 0x3a2a20, b: 0x241a14 } },
  sandLongbow: { pal: { h: 0xc9a468, b: 0x8a6a3c, t: 0xe8c888, l: 0xffb84a, m: 0xffe08a, e: 0xc97a22 } },
  crystalBow: { pal: { h: 0x8a6ad8, b: 0x5a3a9a, t: 0xc9a0f0, l: 0x2ddde9, m: 0xb4ffff, e: 0x2476c4, g: 0xb8c4dc, y: 0xe8f0ff } },
  sandFort: { iron: 1, pal: { s: 0xe8c98a, d: 0xa8824c, w: 0xfff0c8, k: 0x6e5034 } },
  moltenAegis: { iron: 0 },   // 見本の 熔核の 大盾の まま（炎の 紋章）
  mistStaff: { pal: { c: 0xbfe8ff, i: 0xffffff, a: 0x7fa8d8, g: 0xb8c4dc, y: 0xe8f0ff, h: 0x6a7a9a, b: 0x4a5878 } },
  prismStaff: { pal: { c: 0xe7b5ff, i: 0xfff0ff, a: 0x8547dd, h: 0x4a3a6a, b: 0x2f2548 } },
  leafSeal: { vol: 'seal' },   // 若葉の 聖印（葉の 紋の 円盤）
  starTome: { vol: 'tome' },   // 星守りの 聖典（星の 本）
  crimsonBlade: { pal: { gs1: 0xffc0a0, gs2: 0xd8482a, gs3: 0x7a1a12, gs4: 0xf06a3a } },
  hornBlade: { pal: { gs1: 0xfff6e0, gs2: 0xd8c8a0, gs3: 0x8a7a58, gs4: 0xf0e4c4, g: 0x8a5a34, y: 0xb8804a } },
  scorpSpear: { pal: { s: 0xc9a468, w: 0xfff0c8, d: 0x8a5a3c, r: 0x8fd06a } },
  icicleSpear: { pal: { s: 0x9fe4ff, w: 0xffffff, d: 0x4a9ad8, r: 0xbfe8ff, h: 0x6a7a9a, b: 0x4a5878 } },
  emberAxe: { pal: { s: 0xff8a3a, d: 0xb8381a, w: 0xffe08a } },
  elderAxe: { pal: { s: 0x8fd06a, d: 0x4a8a3c, w: 0xe8ffc8, h: 0x5a3e28, b: 0x3a2818 } },
  quakeHammer: { pal: { d: 0x9c7a56, s: 0xc8aa7a, w: 0xe8d8b0, k: 0x6e5034 } },
  iceBreaker: { pal: { d: 0x5a9ad8, s: 0x9fe4ff, w: 0xffffff, k: 0x3a6aa8, o: 0xb4ffff, f: 0xffffff, r: 0x2476c4, g: 0xb8c4dc, y: 0xe8f0ff } },
  sandCrossbow: { pal: { h: 0xc9a468, t: 0xe8c888, b: 0x8a6a3c } },
  eyeCrossbow: { pal: { h: 0x6a52b8, t: 0xc9a0f0, b: 0x3a2a7a, y: 0x2ddde9, s: 0xb4ffff } },
  frostClaw: { pal: { h: 0x7fa8d8, t: 0xbfe8ff, b: 0x4a6a9a, g: 0xb8c4dc, y: 0xffffff } },
  ironGauntlet: { pal: { h: 0x7d8690, t: 0xb8c0cc, b: 0x4a5058 } },
  frostSled: { pal: { h: 0x7fb8e8, t: 0xbfe8ff, b: 0x4a7ab8, r: 0xffffff, d: 0x8a9ac0, s: 0xe8f4ff } },
  blazeBall: { pal: { d: 0xb8381a, s: 0xff8a3a, w: 0xffe08a } }, starChain: { pal: { d: 0x4a4a9a, s: 0x8a8ae8, w: 0xfff3a0 } },
  thornNet: { pal: { t: 0x6f9a4c, w: 0xc8f08a, d: 0x4a6a34 } }, crystalNet: { pal: { t: 0x9fc8ff, w: 0xf0fbff, d: 0x8a6ad8 } },
  frostCannon: { pal: { h: 0x7fa8d8, t: 0xbfe8ff, b: 0x5a86b8, d: 0x4a6a9a, s: 0xe8f4ff } }, coreCannon: { pal: { h: 0x4a403c, t: 0x6a5a52, b: 0x2a2422, d: 0xb8381a, s: 0xff8a3a, w: 0xffb84a } },
  boltFish: { pal: { h: 0xe8c23a, t: 0xfff08a, b: 0x8a6a1a } }, starFish: { pal: { h: 0x5a5ad8, t: 0xb8b8ff, b: 0x2f2f8a, y: 0xfff3a0 } },
  moltenSled: { pal: { h: 0x4a403c, t: 0x6a5a52, b: 0x2a2422, r: 0xff7119, d: 0xb8381a, s: 0xff8a3a, g: 0xffb84a } },
};
