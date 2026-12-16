// 宝石屋の 朝の 店（指南書 45 を 1店ずつ・forge.js・study.js と 同じ 作り方）。しずかな 光の 店
// 光の 理由：手前の 入口から 入る 白い 昼の 光（中立の 光・base3d.js の LIGHT の jeweler）。かべと 棚は くらい 色に して、光るのは 石の 稜線だけ
// 手前（台座の 紫水晶・赤い 布の 台・首かざりの 台）／中景（店主）／奥（かべ・左右の 飾り棚・鏡・石の 図）
// 動き：店主が 石を みがく → 持ちあげて 見る（5秒 ごと）・てっぺんで 一度だけ きらり。棚の 石も ときどき きらり。透明の 板は 使わない
import { T, BOX, batch, makeRnd } from '../engine/core.js';
import { buildKeeper, animKeeper } from './keepers.js';
import { mix, dark } from './noise.js';
const WHITE = 0xffffff, GOLD = 0xd9a441, WAL = 0x5a382c, NUT = 0x6e4532, VEL = 0x24305a, RED = 0x9a2f3a;
const GEMS = [0x3fa0ff, 0xe0405a, 0x46c47a, 0xa07af0, 0xffc93a, 0x5fe0e0];
// 入口の 光：手前 左ほど 明るい（0..1）
const litAt = (x, z) => Math.max(0, Math.min(1, .55 + z * .22 - x * .08));
const CX = .1, CZ = .62;   // 手前の 台の まん中
const underCounter = (x, z) => Math.abs(x - CX - .08) < 1.08 && z > CZ - .3 && z < CZ + .42;   // 台の かげ（光が 左手前から なので 少し 右おく）
export function gemshop() {
  const g = new T.Group(), pg = buildKeeper('jeweler'), rng = makeRnd(611), L = [], lit = [], spots = [];
  const put = (x, y, z, w, h, d, c) => L.push([w, h, d, x, y, z, c]);
  const glow = (x, y, z, w, h, d, c) => lit.push([w, h, d, x, y, z, c]);
  const pick = a => a[Math.floor(rng() * a.length)];
  // カットした 石：下は くらく・まん中・上は 明るく。上の 前の 稜線だけ 光る（spots は きらりの 場所）
  const gem = (x, y, z, s, c) => {
    put(x, y + s * .12, z, s * .5, s * .24, s * .5, dark(c, .55)); put(x, y + s * .32, z, s, s * .16, s * .62, c);
    put(x, y + s * .48, z, s * .66, s * .16, s * .44, mix(c, WHITE, .3));
    glow(x, y + s * .565, z + s * .225, s * .5, s * .03, .012, mix(c, WHITE, .75)); glow(x - s * .29, y + s * .4, z + s * .315, s * .06, s * .06, .012, WHITE);
    spots.push([x - s * .2, y + s * .56, z + s * .24, s]);
  };
  // 原石（とがった 柱）：上へ 細く・光の 来る 左の 縁だけ 明るい
  const crystal = (x, y, z, h, c) => {
    for (const [dx, dz, k] of [[0, 0, 1], [-.075, .03, .62], [.07, .025, .74]]) { const hh = h * k; let y0 = y;
      for (const [w, f, cc] of [[.1, .55, c], [.072, .28, mix(c, WHITE, .18)], [.038, .17, mix(c, WHITE, .4)]]) { const ww = w * (.7 + .3 * k); put(x + dx, y0 + hh * f / 2, z + dz, ww, hh * f + .002, ww, cc); y0 += hh * f; }
      glow(x + dx - .052 * (.7 + .3 * k), y + hh * .3, z + dz + .052 * (.7 + .3 * k), .012, hh * .5, .012, mix(c, WHITE, .7)); }
    spots.push([x, y + h, z + .06, .14]);
  };
  // 床：白と 灰の 石の 市松（目地の 下は くらい 下地）。入口の 光と 家具の かげを 色に 焼く
  put(0, -.16, 2.85, 12, .18, 9.1, 0x2a2630); put(0, -.165, 7.41, 12, .17, .04, 0x8b8890);   // 床の 前の はしの 面も shell の 色   // 床と かべは 12 の はば・床は 手前 7.3 まで（よこに 広い 画面でも 店の 中が つづく・その 外は shell）
  for (let i = 0; i < 40; i++) for (let j = 0; j < 30; j++) {
    const x = (i - 19.5) * .3, z = (j - 5) * .3; let c = (i + j) & 1 ? pick([0xa7a6b2, 0xa2a1ae, 0xacaab5]) : pick([0xd6cfc3, 0xd0c9bd, 0xd9d2c7]);
    c = dark(c, .72 + .28 * litAt(x, z));
    for (const [cx, cz, r, k] of [[-1.6, -1.15, .7, .5], [1.6, -1.15, .7, .5], [.02, -.22, .55, .5], [-1.75, .78, .32, .45], [1.68, .58, .36, .4]]) c = mix(c, 0x1e1a24, k * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r)));
    if (underCounter(x, z)) c = dark(c, .62);
    if (z < -1.1) c = dark(c, .82);   // かべぎわ
    if (z > 4.6) c = mix(c, 0x8b8890, Math.min(1, (z - 4.6) / 2));   // 手前の はしは shell の 床の 色へ（つぎめを 目立たせない）
    put(x, -.05, z, .29, .1, .29, c);
  }
  // 奥の かべ：下は くるみの 腰板（板の 中に 一段 前の 鏡板）・上は 紺の しま（光から 遠い 右ほど くらい）
  put(0, 1.7, -1.7, 12, 3.8, .04, 0x14121a);   // 目地の 奥を ふさぐ 下地（床の 下まで）
  for (let i = 0; i < 27; i++) { const x = (i - 13) * .45, k = Math.max(.75, .92 - x * .04);
    put(x, .46, -1.62, .44, .92, .08, dark(WAL, k)); put(x, .46, -1.565, .3, .66, .03, dark(NUT, k));
    for (let j = 0; j < 13; j++) for (const s of [-1, 1]) put(x + s * .1125, 1.035 + j * .22, -1.63, .224, .22, .06, dark(s < 0 ? 0x41657a : 0x3b5d70, k * (j > 6 ? .9 : 1)));
  }
  put(0, .95, -1.55, 12.2, .06, .1, NUT); put(0, .985, -1.53, 12.2, .02, .08, GOLD); put(0, 2.84, -1.5, 12.2, .2, .26, WAL);
  // 左の 飾り棚（紺の ビロードの 奥に カットした 石）
  const cab = (cx, fill) => {
    put(cx, .2, -1.2, 1.4, .4, .62, WAL); for (const a of [-.35, .35]) { put(cx + a, .22, -.885, .58, .26, .02, NUT); put(cx + a, .24, -.87, .14, .03, .02, GOLD); }   // 下の 引き出し
    put(cx, 1.21, -1.48, 1.25, 1.62, .04, VEL);
    for (const s of [-1, 1]) put(cx + s * .67, 1.21, -1.2, .08, 1.62, .6, NUT);
    put(cx, 2.07, -1.18, 1.48, .1, .66, NUT); put(cx, 2.13, -1.14, 1.4, .03, .6, GOLD);
    for (let s = 0; s < 3; s++) { const y = .45 + s * .54; put(cx, y, -1.2, 1.24, .04, .54, NUT); put(cx, y + .014, -.92, 1.24, .015, .015, GOLD); fill(y + .02, s); }
  };
  cab(-1.6, (y, s) => { for (let i = 0; i < 3; i++) { const x = -2.0 + i * .4; put(x, y + .04, -1.08, .07, .06, .07, GOLD); put(x, y + .08, -1.08, .2, .02, .14, GOLD); gem(x, y + .09, -1.08, .24 + rng() * .04, GEMS[(i + s * 2) % 6]); } });
  cab(1.6, (y, s) => { for (let i = 0; i < 3; i++) { const x = 1.17 + i * .42 + (rng() - .5) * .04; put(x, y + .04, -1.12, .26, .04, .18, 0x5b5560); crystal(x, y + .06, -1.12, .28 + rng() * .14, GEMS[(i + s + 3) % 6]); } });
  // 鏡（左・だ円は 細い 行で ふちに 沿わせる）と 石の 図（右）
  const MX = -.62, MY = 1.6, RX = .22, RY = .32, DY = .04;
  for (let y = -RY; y < RY - .001; y += DY) { const m = y + DY / 2, a = RX * Math.sqrt(Math.max(0, 1 - (m / RY) ** 2));
    put(MX, MY + m, -1.57, a * 2 + .08, DY + .004, .04, GOLD); if (a > .04) put(MX, MY + m, -1.545, a * 2, DY, .02, mix(0x9fb3c6, 0xd8e4ee, (m + RY) / RY / 2)); }
  put(.72, 1.62, -1.57, .56, .62, .04, GOLD); put(.72, 1.62, -1.545, .48, .54, .02, 0xe6dcc6);
  put(.72, 1.7, -1.53, .16, .05, .012, 0x4a7fc0); put(.72, 1.64, -1.53, .24, .06, .012, 0x3a6fb0); put(.72, 1.58, -1.53, .14, .05, .012, 0x2a5490); put(.72, 1.53, -1.53, .06, .04, .012, 0x2a5490);
  for (let i = 0; i < 3; i++) put(.72, 1.43 - i * .03, -1.53, .3 - i * .08, .012, .012, 0x8a7f70);
  // 手前の 台：くるみの 箱（前の 鏡板）・赤い 布（前へ たれて 金の ふさ）・ビロードの 盆・ルーペ
  put(CX, .25, CZ, 2.0, .5, .5, WAL); for (const a of [-.62, 0, .62]) { put(CX + a, .25, CZ + .255, .5, .34, .02, NUT); put(CX + a, .25, CZ + .27, .3, .2, .012, dark(NUT, .85)); }
  put(CX, .03, CZ, 2.06, .06, .56, dark(WAL, .7)); put(CX, .53, CZ, 2.08, .06, .58, NUT);
  put(CX, .567, CZ, 1.3, .014, .6, RED); put(CX, .48, CZ + .302, 1.3, .16, .012, dark(RED, .9));
  for (let i = 0; i < 13; i++) put(CX - .6 + i * .1, .39, CZ + .31, .05, .03, .012, GOLD);
  put(CX - .32, .59, CZ - .02, .42, .035, .28, VEL); for (let i = 0; i < 3; i++) gem(CX - .45 + i * .13, .607, CZ - .02, .1, GEMS[[1, 0, 2][i]]);
  for (let y = -.07; y < .07; y += .02) { const a = Math.sqrt(Math.max(0, .0049 - (y + .01) ** 2)); for (const s of [-1, 1]) put(CX + .32 + s * a, .65 + y + .01, CZ + .05, .02, .024, .02, GOLD); }
  put(CX + .32, .6, CZ + .05, .02, .05, .02, GOLD); put(CX + .5, .59, CZ + .12, .2, .03, .03, WAL);
  // 左手前：石の 台座と 紫水晶の かたまり
  put(-1.75, .04, .78, .5, .08, .5, 0x6c6872); put(-1.75, .32, .78, .34, .48, .34, 0x85818c); put(-1.75, .58, .78, .44, .06, .44, 0x6c6872);
  put(-1.75, .65, .78, .38, .08, .32, 0x4a3a5a);
  for (const [dx, dz, h] of [[0, -.04, .44], [-.06, .08, .26]]) crystal(-1.75 + dx, .69, .78 + dz, h, 0xa07af0);
  // 右手前：首かざりの 台（小さな 卓の 上）
  put(1.68, .42, .58, .5, .05, .44, NUT); for (const a of [-.2, .2]) put(1.68 + a, .2, .72, .05, .4, .05, WAL); put(1.68, .08, .72, .45, .04, .04, WAL);
  put(1.68, .51, .54, .26, .12, .2, 0x2e2a36); put(1.68, .72, .54, .2, .3, .16, 0x2e2a36); put(1.68, .91, .54, .1, .08, .12, 0x2e2a36);
  for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; put(1.68 + Math.cos(a) * .1, .84 - Math.sin(a) * .13, .63, .03, .03, .02, GOLD); }
  gem(1.68, .62, .64, .09, 0x3fa0ff);
  // 光の 焼きこみ：入口（左手前）から 遠い 右奥を 一段 くらく
  for (const b of L) if (b[4] > -.1) b[6] = dark(b[6], .86 + .14 * litAt(b[3], b[5] + .4));
  const solid = batch(L, g); solid.castShadow = false;
  const bright = batch(lit, g); bright.material = new T.MeshBasicMaterial({ color: WHITE }); bright.castShadow = bright.receiveShadow = false;
  // 店主（台の うしろ・石を みがいて 持ちあげる）
  pg.g.position.set(.02, 0, -.22); pg.g.scale.setScalar(1.5); pg.g.rotation.y = .1; g.add(pg.g);
  // きらり（不透明な 白い 十字・3つを 使いまわす）
  const stars = Array.from({ length: 3 }, () => { const s = new T.Group(), m = new T.MeshBasicMaterial({ color: WHITE });
    for (const [w, h] of [[1, .14], [.14, 1]]) { const b = new T.Mesh(BOX, m); b.scale.set(w, h, .02); s.add(b); }
    const c = new T.Mesh(BOX, new T.MeshBasicMaterial({ color: 0xfff6c8 })); c.scale.set(.3, .3, .03); c.rotation.z = .785; s.add(c);
    s.visible = false; s.userData.age = 9; g.add(s); return s; });
  let si = 0; const v = new T.Vector3();
  const flash = (x, y, z, s) => { const st = stars[si++ % 3]; st.position.set(x, y, z + .02); st.userData.age = 0; st.userData.s = s; st.visible = true; };
  let lifted = false, next = 1.6, P = 5;
  function update(dt, t) {
    animKeeper(pg, t, dt);
    // 0〜3.1秒：むねの 前で みがく（左の ひれで こする）／3.1〜4.6：持ちあげて 見る／のこり：おろす
    const p = t % P, up = p < 3.1 ? 0 : p < 3.6 ? (p - 3.1) / .5 : p < 4.4 ? 1 : p < 4.9 ? 1 - (p - 4.4) / .5 : 0, e = up * up * (3 - 2 * up);
    const rub = (1 - e) * Math.sin(t * 7);
    pg.fr.rotation.set(-1.15 - 1.3 * e, 0, -.3 + .12 * e); pg.fl.rotation.set(-1.1 + .5 * e + rub * .1, -.45 + rub * .12, .25);
    pg.body.rotation.x = .08 * (1 - e); pg.body.rotation.z = -.04 * e;
    if (pg.gem) pg.gem.rotation.y = t * (e > .5 ? 1.2 : .3);
    if (e > .98 && !lifted) { lifted = true; pg.gem.updateWorldMatrix(true, false); g.worldToLocal(v.setFromMatrixPosition(pg.gem.matrixWorld)); flash(v.x, v.y, v.z + .1, .3); }
    if (p < 3) lifted = false;
    if (t > next) { const s = spots[Math.floor(rng() * spots.length)]; flash(s[0], s[1], s[2], .7 * s[3] + .05); next = t + 1.8 + rng() * 1.6; }   // 棚の 石が ときどき
    for (const st of stars) if (st.visible) { const a = (st.userData.age += dt) / .45; if (a >= 1) { st.visible = false; continue; }
      st.scale.setScalar(st.userData.s * Math.sin(a * Math.PI)); st.rotation.z = a * .6; }
  }
  // 解放：ぴょん・台の 盆の まん中の 石が 大きく 一度 光る
  return { g, pg, fx: {}, update, react() { pg.hop = .6; flash(CX - .32, .68, CZ + .04, .5); } };
}
