// 札の 挿絵：世界ごとの 小さな ドット絵（コードで 描く・20×26 点を 大きく して 見せる）
// 足す ときは ART に 世界の 名前で 1つ 足す（なければ 地面の 色だけの 絵）
import { DIMS } from './data/dims.js';

export const ART_W = 20, ART_H = 26;
const hex = c => '#' + c.toString(16).padStart(6, '0');

function sky(g, top, bot, y1) { for (let y = 0; y < ART_H; y++) { const k = Math.min(1, y / y1); g.fillStyle = mix(top, bot, k); g.fillRect(0, y, ART_W, 1); } }   // 下まで うめる（すきまを のこさない）
function mix(a, b, k) { const r = (a >> 16 & 255) * (1 - k) + (b >> 16 & 255) * k, gg = (a >> 8 & 255) * (1 - k) + (b >> 8 & 255) * k, bb = (a & 255) * (1 - k) + (b & 255) * k; return `rgb(${r | 0},${gg | 0},${bb | 0})`; }
const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = typeof c === 'number' ? hex(c) : c; g.fillRect(x, y, w, h); };
// なだらかな 丘（y0 から 上へ 波）
function hill(g, c, y0, amp, ph, f = .45) { for (let x = 0; x < ART_W; x++) { const y = Math.round(y0 - amp * (.5 + .5 * Math.sin(x * f + ph))); px(g, c, x, y, 1, ART_H - y); } }

const ART = {
  grass(g) {
    sky(g, 0x8fc3e6, 0xd8ecf2, 16);
    px(g, 0xffffff, 3, 4, 4, 1); px(g, 0xffffff, 2, 5, 6, 1); px(g, 0xf4f8fb, 13, 7, 3, 1); px(g, 0xf4f8fb, 12, 8, 5, 1);   // 雲
    hill(g, 0x9cc27a, 15, 3, 1.2, .35); hill(g, 0x86a95a, 18, 2, 3.4, .55);
    for (let y = 19; y < ART_H; y++) for (let x = 0; x < ART_W; x++) if ((x * 7 + y * 3) % 11 === 0) px(g, 0x7c9f52, x, y);
    px(g, 0x7a5638, 14, 13, 1, 5); px(g, 0x5f8f3e, 12, 9, 5, 4); px(g, 0x6a9a46, 13, 8, 3, 1); px(g, 0x7aa84e, 12, 10, 2, 1);   // 木
    for (const [x, y, c] of [[3, 21, 0xf2d36a], [6, 23, 0xe2a0a6], [9, 20, 0xf4f0e8], [16, 22, 0xf2d36a], [11, 24, 0xe2a0a6]]) { px(g, c, x, y); px(g, 0x5f8f3e, x, y + 1); }
    for (const [x, y] of [[2, 19], [8, 22], [17, 20], [13, 24]]) { px(g, 0x5f8f3e, x, y, 1, 2); px(g, 0x6d9a45, x + 1, y - 1, 1, 2); }
  },
  desert(g) {
    sky(g, 0xe9c98f, 0xf6e6c4, 17);
    px(g, 0xfff1c2, 13, 3, 4, 4); px(g, 0xffe28a, 14, 4, 2, 2);   // 日
    hill(g, 0xd2b683, 16, 3, 0, .32); hill(g, 0xe0c897, 19, 2.5, 2.2, .5);
    for (let x = 0; x < ART_W; x += 3) px(g, 0xcdb07c, x + (x % 2), 21 + (x % 4));
    px(g, 0x5f8f52, 5, 12, 2, 8); px(g, 0x5f8f52, 3, 14, 2, 1); px(g, 0x5f8f52, 3, 13, 1, 1); px(g, 0x6a9a5c, 7, 15, 2, 1); px(g, 0x6a9a5c, 8, 14, 1, 1);   // サボテン
    px(g, 0xb59a70, 15, 22, 2, 1); px(g, 0xa88d64, 11, 24, 1, 1); px(g, 0xc9a873, 16, 14, 2, 3); px(g, 0xd8bc88, 15, 13, 4, 1);   // 石と 柱
  },
  snow(g) {
    sky(g, 0xb7d3e6, 0xeef4f8, 16);
    for (let k = 0; k < 7; k++) { const x = 5 - k, w = 1 + k * 2; px(g, k < 3 ? 0xf4f7f9 : 0x99a5af, x + 2, 6 + k, w, 1); }   // 雪山
    for (let k = 0; k < 6; k++) { const w = 1 + k * 2; px(g, k < 2 ? 0xf4f7f9 : 0x8d9aa6, 15 - k, 8 + k, w, 1); }
    hill(g, 0xe6edf2, 17, 2, 1, .4); hill(g, 0xf4f7f9, 20, 1.5, 3, .6);
    px(g, 0x6a4e38, 13, 18, 1, 2); px(g, 0x3f6a52, 11, 15, 5, 3); px(g, 0x47765c, 12, 12, 3, 3); px(g, 0x4f8064, 13, 10, 1, 2); px(g, 0xf4f7f9, 12, 12, 3, 1); px(g, 0xf4f7f9, 11, 15, 5, 1);   // もみの木
    for (const [x, y] of [[2, 3], [8, 2], [17, 5], [4, 9], [18, 11], [9, 14], [3, 22], [15, 23]]) px(g, 0xffffff, x, y);   // 雪
    px(g, 0x9fd3ea, 5, 21, 1, 2); px(g, 0xb8e2f2, 6, 22, 1, 1);
  },
};

// 世界 id の 挿絵を canvas に 描く
export function paintArt(cv, id) {
  cv.width = ART_W; cv.height = ART_H; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  if (ART[id]) ART[id](g);
  else { const D = DIMS[id]; sky(g, 0xc4dcea, 0xeef4f8, 16); hill(g, D ? D.card[0] : 0x999999, 18, 2, 1); }
}
