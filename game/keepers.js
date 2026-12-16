// お店の 店主ペン 4人（設定画 20〜22）：ペンギンに 衣装の 箱を 足す・動きは 部品の 回転だけ
// smith 鍛冶屋（帽子と 革の エプロン・金づち）／scholar スキル屋（丸めがねと むらさきの フード・本）
// jeweler 宝石屋（赤い ターバンと 青い 宝石・ベスト・宝石を かかげる）／master 必殺技屋（白い まゆと ひげ・黒い 道着・腕組み）
import { T, bx } from '../engine/core.js';
import { buildPenguin, dress, surf, attach } from './penguin.js';
import { posePenguin } from './poses.js';

export const KEEPER_IDS = ['smith', 'scholar', 'jeweler', 'master'];
const GOLD = 0xd9a441, WHITE = 0xf3f0ea, glow = c => ({ emissive: c, emissiveIntensity: .9 });
const B = (g, w, h, d, x, y, z, c, o) => bx(g, w, h, d, x, y, z, c, o || null, true);

// 衣装は 装着点（指南書 44・game/penguin.js の attach）に つける：帽子は head_top・前掛けは torso_front・めがね／まゆ／ひげは face・えりは neck・道具は wing_R_grip
// 形は 装着原点を 0,0,0 に（帽子は 下の 面・前掛けは 上の はし・道具は 握り）。大きな 服（ローブ・はかま）は torso の 座標
const on = (pg, k, fn) => attach(pg, k, fn, 'outfit');
const GI = { wear: [[.36, .43, GOLD, .06], [.12, .58, 0x2c2836, .05, 'cloth']] };   // 師範の 黒い 道着と 金の 帯（防具と 同じ 着せ方・箱を のせない）
const LOOK = {
  smith(pg) {
    on(pg, 'head_top', g => {   // 革の 帽子（ふちは 頭の まわりに 少し 下がる）
      g.rotation.set(-.1, 0, .05);
      B(g, .74, .05, .72, 0, -.09, -.02, 0x7a5232); B(g, .5, .2, .48, 0, .02, -.02, 0x86603c); B(g, .51, .05, .49, 0, -.05, -.02, 0x5a3a22);
    });
    on(pg, 'neck', g => B(g, .62, .07, .5, 0, .01, 0, 0xb2453a));   // えりの 赤い 布
    on(pg, 'torso_front', g => {   // 革の 前掛け：上の はしが 胸（目と くちばしより 下）・下は おなかの 丸みに そって 内へ
      B(g, .44, .26, .04, 0, -.13, .01, 0x8a5a36); for (const sg of [-1, 1]) B(g, .04, .07, .03, sg * .18, .02, -.01, 0x6e4628);
      const lo = new T.Group(); lo.position.set(0, -.26, .01); lo.rotation.x = .34; g.add(lo);
      B(lo, .48, .25, .04, 0, -.12, 0, 0x8a5a36); B(lo, .2, .12, .03, 0, -.09, .03, 0x6e4628);
    });
    pg.wg.clear(); B(pg.wg, .05, .44, .05, 0, .12, 0, 0x6a4a32); B(pg.wg, .26, .14, .14, 0, .36, 0, 0x5c5f66); B(pg.wg, .06, .15, .15, .13, .36, 0, 0x8a8e96);   // 金づち（握りが 0）
    pg.wg.rotation.set(Math.PI, 0, 0); pg.tip = null;
  },
  scholar(pg) {
    const P = 0x4a3f78, P2 = 0x3c3264, F = 0x2a2830;
    on(pg, 'head_top', g => { B(g, .74, .3, .56, 0, -.1, -.1, P); B(g, .5, .14, .46, 0, .05, -.1, P); B(g, .8, .46, .36, 0, -.3, -.26, P2); });   // フード
    on(pg, 'torso', g => { B(g, .96, .72, .42, 0, .36, -.2, P2); for (const sg of [-1, 1]) B(g, .1, .62, .12, sg * .37, .4, .18, P); });   // ローブ
    on(pg, 'face', g => {   // 丸めがね（目の 前・顔から 少し はなす）
      for (const sg of [-1, 1]) {
        const cx = sg * .18, y = -.03, z = .015;
        B(g, .15, .025, .02, cx, y + .065, z, F); B(g, .15, .025, .02, cx, y - .065, z, F); B(g, .025, .15, .02, cx - .065, y, z, F); B(g, .025, .15, .02, cx + .065, y, z, F);
        B(g, .03, .02, .2, sg * .31, y + .04, -.09, F);
      }
      B(g, .08, .02, .02, 0, -.005, .035, F);
    });
    on(pg, 'torso', g => {   // ひらいた 本（両方の ひれで 前に）
      const bk = new T.Group(); bk.position.set(0, .44, .56); bk.rotation.x = -.5; g.add(bk); pg.book = bk;
      for (const sg of [-1, 1]) { const h = new T.Group(); h.rotation.z = sg * .22; bk.add(h); B(h, .26, .03, .34, sg * .14, 0, 0, 0x6e3a2a); B(h, .24, .03, .3, sg * .13, .025, 0, 0xf4ecd8); }
      B(bk, .04, .05, .34, 0, .01, 0, 0x5a2e20); B(bk, .06, .015, .06, -.1, .05, 0, GOLD);
    });
    pg.noWeapon = true;
  },
  jeweler(pg) {
    const R = 0x9a2f3a, R2 = 0x7e2430;
    on(pg, 'head_top', g => {   // 赤い ターバンと 青い 宝石
      B(g, .74, .16, .7, 0, -.12, -.02, R); B(g, .62, .15, .58, 0, .01, -.03, R2); B(g, .38, .12, .38, 0, .12, -.04, R);
      B(g, .2, .18, .05, 0, -.1, .34, GOLD); B(g, .11, .12, .05, 0, -.1, .37, 0x3fa0ff, glow(0x1f6fd0));
    });
    on(pg, 'torso', g => {   // ベスト（体の 表面に そって）
      for (const sg of [-1, 1]) { const p = surf(sg * .55, .38, .02); const m = B(g, .2, .44, .04, p.x, p.y, p.z, 0x8e2a36); m.rotation.y = p.ry; const q = surf(sg * .3, .38, .04); const n = B(g, .03, .44, .03, q.x, q.y, q.z, GOLD); n.rotation.y = q.ry; }
    });
    on(pg, 'torso_front', g => { B(g, .12, .12, .04, 0, .07, .01, GOLD); B(g, .06, .06, .04, 0, .07, .03, 0x3fa0ff, glow(0x1f6fd0)); });   // 胸の ブローチ
    pg.wg.clear(); const gem = new T.Group(); gem.position.y = .14; pg.wg.add(gem); pg.gem = gem;
    B(gem, .16, .16, .16, 0, 0, 0, 0x6fc0ff, glow(0x2f80e0)).rotation.set(.6, .6, 0); B(gem, .08, .08, .08, .03, .05, .05, 0xe8f6ff, glow(0xa0d8ff));
    pg.wg.rotation.set(Math.PI, 0, 0); pg.tip = null;
  },
  master(pg) {
    const D = 0x3a3446, D2 = 0x2c2836;
    on(pg, 'torso', g => {   // 道着は 体の 丸みに そって 着せる（下の GI）。ここは 前の えり（V の 字）と 帯の 結び目だけ
      for (const sg of [-1, 1]) { const p = surf(sg * .42, .42, .06); const m = B(g, .07, .22, .04, p.x, p.y, p.z, 0x5b5570); m.rotation.set(0, p.ry, sg * .36); }
      const k = surf(0, .3, .07); B(g, .13, .09, .06, k.x, k.y, k.z, 0xf2d27a);
      for (const sg of [-1, 1]) { const m = B(g, .05, .15, .04, k.x + sg * .06, k.y - .1, k.z - .01, GOLD); m.rotation.z = sg * .22; }
    });
    on(pg, 'face', g => {   // 白い まゆ・ひげ（くちばしの 下から）・口ひげ
      for (const sg of [-1, 1]) { const m = B(g, .17, .055, .07, sg * .2, .065, -.01, WHITE); m.rotation.z = -sg * .25; B(g, .08, .1, .06, sg * .31, .025, -.06, WHITE); }
      for (const [w, h, d, y] of [[.32, .1, .1, -.115], [.28, .11, .1, -.215], [.2, .11, .09, -.315], [.11, .1, .08, -.405]]) B(g, w, h, d, 0, y, .07, WHITE);   // 道着（あつさ .05）より 前へ
      for (const sg of [-1, 1]) B(g, .14, .05, .06, sg * .08, -.075, .06, WHITE);
    });
    on(pg, 'head_top', g => { for (const [x, z] of [[0, 0], [-.14, -.06], [.14, -.05], [0, -.16]]) B(g, .14, .1, .14, x, .03, z, WHITE); });   // 白い 髪
    pg.noWeapon = true;
  },
};

export function buildKeeper(id, shadow = true) {
  const pg = buildPenguin(shadow); dress(pg, id === 'master' ? { weapon: 'ironSword', armor: 'keeperGi', acc: [], look: GI } : { weapon: 'ironSword', armor: 'none', acc: [] }, id === 'master' ? 'hai' : 'kuro');
  LOOK[id](pg); pg.id = id; pg.hop = 0; return pg;
}

// 動き（t：時間・hit：金づちが 当たった しゅんかんに true を 返す）
export function animKeeper(pg, t, dt) {
  posePenguin(pg, { t, dt });
  const { fr, fl, body } = pg; let hit = false;
  if (pg.hop > 0) { pg.hop = Math.max(0, pg.hop - dt); body.position.y += Math.sin((1 - pg.hop / .6) * Math.PI) * .22; }
  if (pg.id === 'smith') {
    const p = (t % 1.2) / 1.2, up = p < .7 ? p / .7 : 1 - (p - .7) / .3, prev = ((t - dt) % 1.2) / 1.2;
    fr.rotation.set(-1.0 - up * 1.7, 0, -.15); fl.rotation.set(-.6, 0, .35); body.rotation.x = .05 + (1 - up) * .08;
    hit = prev < .999 && p < prev;   // こまが 1周した とき（金づちが いちばん 下）
  } else if (pg.id === 'scholar') {
    fr.rotation.set(-1.05, .35, -.2); fl.rotation.set(-1.05, -.35, .2); body.rotation.x = .1 + Math.sin(t * .7) * .03;
    if (pg.book) pg.book.rotation.z = Math.sin(t * .5) * .05;
  } else if (pg.id === 'jeweler') {
    fr.rotation.set(-2.5 + Math.sin(t * 1.3) * .08, 0, -.35); fl.rotation.set(-.4, 0, .3); body.rotation.z = Math.sin(t * .9) * .04;
    if (pg.gem) pg.gem.rotation.y = t * 1.6;
  } else {
    fr.rotation.set(-1.35, -.75, 0); fl.rotation.set(-1.35, .75, 0); body.rotation.x = Math.max(0, Math.sin(t * .8)) * .1;
  }
  return hit;
}

// 似顔絵（アイコン用）：頭と 肩が 枠に 入る ように
export function keeperPortrait(id) {
  const g = new T.Group(), pg = buildKeeper(id, false); animKeeper(pg, id === 'smith' ? .3 : .5, .016);
  // 似顔絵：顔が わくの まん中に 来るよう、向きは 少しだけ ななめ・顔の 向く 方（左）へ よらない ぶん 右へ ずらす（12/16 しょーくん「左に 寄ってる」）
  pg.g.position.set(.075, -.9, -.045); pg.g.rotation.y = .1; g.add(pg.g); return g;
}
