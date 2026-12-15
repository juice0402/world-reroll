// お店の 店主ペン 4人（設定画 20〜22）：ペンギンに 衣装の 箱を 足す・動きは 部品の 回転だけ
// smith 鍛冶屋（帽子と 革の エプロン・金づち）／scholar スキル屋（丸めがねと むらさきの フード・本）
// jeweler 宝石屋（赤い ターバンと 青い 宝石・ベスト・宝石を かかげる）／master 必殺技屋（白い まゆと ひげ・黒い 道着・腕組み）
import { T, bx } from '../engine/core.js';
import { buildPenguin, dress, surf } from './penguin.js';
import { posePenguin } from './poses.js';

export const KEEPER_IDS = ['smith', 'scholar', 'jeweler', 'master'];
const GOLD = 0xd9a441, WHITE = 0xf3f0ea, glow = c => ({ emissive: c, emissiveIntensity: .9 });
const B = (g, w, h, d, x, y, z, c, o) => bx(g, w, h, d, x, y, z, c, o || null, true);

// 衣装（pg.skin に 足す＝体と いっしょに ゆれる）
const LOOK = {
  smith(pg, s) {
    const hat = new T.Group(); hat.position.set(0, 1.0, -.02); hat.rotation.set(-.12, 0, .06); s.add(hat);
    B(hat, .74, .05, .72, 0, 0, 0, 0x7a5232); B(hat, .52, .22, .5, 0, .13, -.02, 0x86603c); B(hat, .53, .05, .51, 0, .04, -.02, 0x5a3a22);
    const a = surf(0, .3, .02); B(s, .5, .54, .04, 0, a.y, a.z, 0x8a5a36); B(s, .2, .13, .03, 0, a.y - .08, a.z + .03, 0x6e4628);
    for (const sg of [-1, 1]) B(s, .05, .3, .04, sg * .15, .66, .33, 0x6e4628);
    B(s, .62, .07, .5, 0, .61, 0, 0xb2453a);   // えりの 赤い 布
    pg.wg.clear(); B(pg.wg, .05, .44, .05, 0, .12, 0, 0x6a4a32); B(pg.wg, .26, .14, .14, 0, .36, 0, 0x5c5f66); B(pg.wg, .06, .15, .15, .13, .36, 0, 0x8a8e96);
    pg.wg.rotation.set(Math.PI, 0, 0);
  },
  scholar(pg, s) {
    const P = 0x4a3f78, P2 = 0x3c3264;
    B(s, .74, .3, .56, 0, 1.0, -.1, P); B(s, .8, .46, .36, 0, .8, -.26, P2); B(s, .5, .14, .46, 0, 1.15, -.1, P);
    B(s, .96, .72, .42, 0, .36, -.2, P2); for (const sg of [-1, 1]) B(s, .1, .62, .12, sg * .37, .4, .18, P);
    const F = 0x2a2830;
    for (const sg of [-1, 1]) {
      const cx = sg * .18, y = .755, z = .37;
      B(s, .15, .025, .02, cx, y + .065, z, F); B(s, .15, .025, .02, cx, y - .065, z, F); B(s, .025, .15, .02, cx - .065, y, z, F); B(s, .025, .15, .02, cx + .065, y, z, F);
      B(s, .03, .02, .2, sg * .31, y + .04, .26, F);
    }
    B(s, .08, .02, .02, 0, .78, .39, F);
    const bk = new T.Group(); bk.position.set(0, .44, .56); bk.rotation.x = -.5; s.add(bk); pg.book = bk;
    for (const sg of [-1, 1]) { const h = new T.Group(); h.rotation.z = sg * .22; bk.add(h); B(h, .26, .03, .34, sg * .14, 0, 0, 0x6e3a2a); B(h, .24, .03, .3, sg * .13, .025, 0, 0xf4ecd8); }
    B(bk, .04, .05, .34, 0, .01, 0, 0x5a2e20); B(bk, .06, .015, .06, -.1, .05, 0, GOLD);
    pg.noWeapon = true;
  },
  jeweler(pg, s) {
    const R = 0x9a2f3a, R2 = 0x7e2430;
    B(s, .74, .16, .7, 0, .98, -.02, R); B(s, .62, .15, .58, 0, 1.11, -.03, R2); B(s, .38, .12, .38, 0, 1.22, -.04, R);
    B(s, .2, .18, .05, 0, 1.0, .34, GOLD); B(s, .11, .12, .05, 0, 1.0, .37, 0x3fa0ff, glow(0x1f6fd0));
    for (const sg of [-1, 1]) { const p = surf(sg * .55, .38, .02); const m = B(s, .2, .44, .04, p.x, p.y, p.z, 0x8e2a36); m.rotation.y = p.ry; const q = surf(sg * .3, .38, .04); const n = B(s, .03, .44, .03, q.x, q.y, q.z, GOLD); n.rotation.y = q.ry; }
    const c = surf(0, .52, .03); B(s, .12, .12, .04, 0, c.y, c.z, GOLD); B(s, .06, .06, .04, 0, c.y, c.z + .02, 0x3fa0ff, glow(0x1f6fd0));
    pg.wg.clear(); const gem = new T.Group(); gem.position.y = .14; pg.wg.add(gem); pg.gem = gem;
    B(gem, .16, .16, .16, 0, 0, 0, 0x6fc0ff, glow(0x2f80e0)).rotation.set(.6, .6, 0); B(gem, .08, .08, .08, .03, .05, .05, 0xe8f6ff, glow(0xa0d8ff));
    pg.wg.rotation.set(Math.PI, 0, 0);
  },
  master(pg, s) {
    const D = 0x3a3446, D2 = 0x2c2836;
    B(s, .9, .34, .8, 0, .2, 0, D2); B(s, .86, .08, .78, 0, .42, 0, GOLD); B(s, .1, .1, .05, 0, .42, .4, 0xf2d27a);
    for (const sg of [-1, 1]) { B(s, .26, .1, .34, sg * .38, .64, 0, D); B(s, .27, .025, .35, sg * .38, .69, 0, GOLD); const p = surf(sg * .28, .45, .03); const m = B(s, .14, .34, .04, p.x, p.y, p.z, D); m.rotation.y = p.ry; }
    for (const sg of [-1, 1]) { const m = B(s, .17, .055, .07, sg * .2, .85, .35, WHITE); m.rotation.z = -sg * .25; B(s, .08, .1, .06, sg * .31, .81, .3, WHITE); }
    for (const [w, h, d, y] of [[.32, .1, .1, .67], [.28, .11, .1, .57], [.2, .11, .09, .47], [.11, .1, .08, .38]]) B(s, w, h, d, 0, y, .38, WHITE);
    for (const sg of [-1, 1]) B(s, .14, .05, .06, sg * .08, .71, .42, WHITE);
    for (const [x, z] of [[0, 0], [-.14, -.06], [.14, -.05], [0, -.16]]) B(s, .14, .1, .14, x, 1.13, z, WHITE);
    pg.noWeapon = true;
  },
};

export function buildKeeper(id, shadow = true) {
  const pg = buildPenguin(shadow); dress(pg, { weapon: 'ironSword', armor: 'none', acc: [] }, id === 'master' ? 'hai' : 'kuro');
  LOOK[id](pg, pg.skin); pg.id = id; pg.hop = 0; return pg;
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
  pg.g.position.y = -.9; pg.g.rotation.y = -.25; g.add(pg.g); return g;
}
