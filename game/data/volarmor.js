// 防具の かざり（かぶとの 房・とんがり帽子・肩当て・芽・とげ・ケープ）の 立体の レシピ（指南書 47 の 作り方）。道具（b）は game/volume.js
// 色：C＝その 防具の 色・L＝明るい 所・D＝影。どの 防具に どれを つけるかは data/models.js の ARMOR_LOOK の vol
const { round, abs, sin, cos, max, PI } = Math;
export const ARM = {
  plume(b) { b.box(-2, 0, -2, 2, 1, 2, 'g'); b.box(-1, 2, -1, 1, 2, 1, 'y'); for (let i = 0; i <= 16; i++) { const y = 3 + i * .75, z = -i * i * .05, r = i < 3 ? 1 : i < 12 ? 2 : 1; b.orb(0, y, z, 1, 1, r + 1, 'C'); b.put(-1, y, z + r, 'L'); b.put(1, y, z - r, 'D'); } },
  wizhat(b) {
    for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) if (x * x + z * z <= 104) { b.put(x, 0, z, 'D'); b.put(x, 1, z, x < 0 && z > 0 ? 'L' : 'C'); }
    for (let y = 2; y <= 19; y++) { const t = (y - 2) / 17, r = round(7 * (1 - t) ** .85), ox = t > .5 ? round((t - .5) * 9) : 0; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (x * x + z * z <= r * r + 1) b.put(x + ox, y, z, y < 4 ? (z > 5 && abs(x) < 2 ? 'w' : x < 0 ? 'y' : 'g') : x < -1 && z > 0 ? 'L' : x > 2 || z < -2 ? 'D' : 'C'); }
    b.orb(5, 20, 0, 2, 2, 2, 'y', true); b.put(5, 23, 0, 'w');
  },
  pauldron(b) {
    for (let x = -6; x <= 6; x++) for (let y = 0; y <= 5; y++) for (let z = -6; z <= 6; z++) { const q = (x / 6) ** 2 + (y / 5) ** 2 + (z / 6) ** 2; if (q <= 1.05 && q > .45) b.put(x, y, z, y === 0 ? 'y' : x < -1 && z > 0 ? 'L' : x > 3 || z < -3 ? 'D' : 'C'); }
    b.orb(0, 6, 0, 1, 1, 1, 'y');
  },
  sprout(b) { b.line([0, 0, 0], [0, 5, 0], 'e', 1); for (const q of [-1, 1]) for (let i = 0; i <= 10; i++) { const t = i / 10, w = round(3 * sin(PI * t) ** .7); for (let k = -w; k <= w; k++) b.put(q * (1 + i), 5 + 3 * sin(t * 2.2) , k, k === 0 ? 'm' : q < 0 ? 'l' : 0x3fb85a); } b.orb(0, 7, 0, 1, 2, 1, 'm'); },
  spike(b) { b.box(-3, 0, -3, 3, 0, 3, 0x6a5a3a); for (let y = 1; y <= 10; y++) { const r = max(0, round((10 - y) * .3)); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (abs(x) + abs(z) <= r + (r > 1 ? 1 : 0)) b.put(x, y, z, x < 0 ? 0xf4ecd8 : z < 0 ? 0xb8ac90 : 0xe0d6bc); } },
  cape(b) {
    for (let y = -11; y <= 10; y++) { const w = round(6 + (10 - y) * .22); for (let x = -w; x <= w; x++) { if (y < -9 && (x + 40) % 4 === 0) continue; const z = -round(x * x / 34) + round(sin((y + 11) * .25) * 1.2 * (1 - (y + 11) / 26)); b.put(x, y, z, y < -8 ? 'L' : (x + 40) % 4 === 0 ? 'D' : 'C'); b.put(x, y, z - 1, 'D'); } }
    b.box(-6, 10, -1, 6, 11, 1, 'g'); for (const q of [-1, 1]) b.orb(6 * q, 11, 1, 1, 1, 1, 'y');
  },
};
