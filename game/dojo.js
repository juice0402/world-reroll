// 必殺技屋の 朝の 稽古場（指南書 45 を 1店ずつ・forge.js・study.js と 同じ 作り方）。外の 明るい 店
// 光の 理由：左上からの 朝日（base3d.js の LIGHT の master）。砂は 左ほど 明るく・物の かげは 右おくへ 少し ずらして 砂の 色に 焼く
// 手前（石の 灯ろう・試し割りの 板と 腰かけ）／中景（店主・打ちこみ台）／奥（石垣・旗・武具の 棚・的・垣の 向こうの 木）
// 動き：店主が 構えて → 踏みこんで 突く（3.2秒 ごと）・踏みこみで 砂が 少し 立つ・打ちこみ台が ゆれる。透明の 板は 使わない
import { T, BOX, batch, makeRnd } from '../engine/core.js';
import { buildKeeper, animKeeper } from './keepers.js';
import { mix, dark } from './noise.js';
const SUN = 0xfff0d0, SAND = 0xd9c08e, WD = 0x8a5a34, OAK = 0xb07a48, RED = 0x8e2a36, GOLD = 0xd9a441, ST = [0xa9a397, 0x9d978a, 0xb6b0a3, 0x948e82];
const sunAt = (x, z) => Math.max(0, Math.min(1, .6 - x * .1 + z * .12));   // 左手前ほど 明るい
const KX = -.12, KZ = -.18, DX = .96, DZ = -.2;   // 店主と 打ちこみ台
// 物の かげ（日が 左上 手前から なので 右おくへ ずらす）：[x, z, はば, おく, こさ]
const SHADE = [[KX + .18, KZ - .08, .45, .3, .45], [DX + .1, DZ - .06, .17, .14, .5], [-1.38, -.98, .5, .2, .4], [1.62, -1.02, .3, .16, .35], [-1.68, .72, .2, .2, .45], [1.62, .66, .42, .22, .4]];
export function dojo() {
  const g = new T.Group(), pg = buildKeeper('master'), rng = makeRnd(733), L = [], lit = [];
  const put = (x, y, z, w, h, d, c) => L.push([w, h, d, x, y, z, c]);
  const glow = (x, y, z, w, h, d, c) => lit.push([w, h, d, x, y, z, c]);
  const pick = a => a[Math.floor(rng() * a.length)];
  // 地面：ふみ固めた 砂（目地の 下は くらい 下地）・石垣の 足もとは 草。12 の はば・手前 7.3 まで（よこに 広い 画面でも つづく・その 外は shell）
  put(0, -.16, 2.85, 12, .18, 9.1, 0xa48c62);   // 下地は 砂に 近い 色（板の 目地に 見えない）
  for (let i = 0; i < 40; i++) for (let j = 0; j < 30; j++) {
    const x = (i - 19.5) * .3, z = (j - 5) * .3, grass = z < -1.15 || (z < -.85 && rng() < .4);
    let c = grass ? pick([0x7aa846, 0x86b44e, 0x709e40]) : pick([SAND, 0xd3b986, 0xdcc596, 0xcfb482]);
    c = mix(dark(c, .84 + .16 * sunAt(x, z)), SUN, .22 * sunAt(x, z));
    if (!grass) c = mix(c, 0x9c8058, .3 * Math.exp(-((x - KX) ** 2 / .5 + (z - KZ) ** 2 / .25)));   // 店主が いつも 踏む 所は 少し こい
    for (const [sx, sz, w, d, k] of SHADE) if (Math.abs(x - sx) < w && Math.abs(z - sz) < d) c = dark(c, 1 - k * .7);
    if (z > 4.6) c = mix(c, 0xc4ab7c, Math.min(1, (z - 4.6) / 2));   // 手前の はしは shell の 床の 色へ
    put(x, -.05, z, .296, .1, .296, c);
  }
  for (let i = 0; i < 34; i++) { const x = -5.6 + rng() * 11.2, z = -1.35 + rng() * .5, h = .06 + rng() * .08; put(x, h / 2, z, .05, h, .05, pick([0x6a9a3e, 0x7aa846])); put(x + .04, h * .35, z + .02, .04, h * .7, .04, 0x86b44e); }   // 草の 芽
  // 石垣（大小の 石・すきまの 奥は くらい 下地・床の 下まで）と 瓦の かさ木
  put(0, .5, -1.62, 12, 1.4, .06, 0x4a4540);
  for (let row = 0, y = 0; row < 6; row++, y += .2) for (let x = -6 + (row & 1) * .17; x < 6;) {
    const w = Math.min(.26 + rng() * .24, 6 - x); if (w > .04) put(x + w / 2, y + .1, -1.55, w - .02, .19, .14, dark(pick(ST), (.86 + .1 * sunAt(x, 0)) * (row ? 1 : .9))); x += w; }
  for (let i = 0; i < 18; i++) put(-5.6 + rng() * 11.2, .1 + rng() * .9, -1.475, .1 + rng() * .14, .06, .02, pick([0x6f8f44, 0x5f7f3a]));   // こけ
  put(0, 1.25, -1.5, 12, .1, .34, 0x4f5462); put(0, 1.33, -1.5, 12, .07, .22, 0x5c6272); put(0, 1.385, -1.5, 12, .05, .1, 0x434756);
  for (let x = -5.9; x < 6; x += .2) put(x, 1.21, -1.325, .1, .05, .03, 0x3e4250);
  // 空（舞台の 中に 持つ・上ほど 青い）・遠い 山・朝の 雲（光らない 色の 箱・透明に しない）
  for (let y = .6; y < 5.2; y += .2) glow(0, y + .1, -3.6, 24, .2, .04, mix(0xe4f2fb, 0x86c0ec, Math.min(1, (y - .6) / 2.6)));
  for (let i = 0; i < 24; i++) { const h = .25 + .35 * Math.sin(i * .7) ** 2 + .15 * Math.sin(i * 1.9) ** 2; glow(-11.5 + i, 1.0 + h / 2, -3.5, 1, h, .04, mix(0x9cc0cf, 0xb9d6e2, (i & 1) * .4)); }
  for (const [x, y, w] of [[-2.9, 2.35, 1.1], [-.2, 2.6, .8], [1.9, 2.25, 1.2], [4.2, 2.5, .9], [-5.3, 2.5, 1]]) { glow(x, y, -3.45, w, .14, .04, 0xffffff); glow(x + w * .1, y + .12, -3.44, w * .55, .12, .04, 0xffffff); glow(x - w * .05, y - .1, -3.435, w * .8, .07, .04, 0xeef5fb); }
  // 垣の 向こうの 木（日の あたる 左上が 明るい）
  for (const [tx, tz, s] of [[-5.4, -2.6, 1.1], [-3.3, -2.5, 1], [-1.1, -2.8, 1.25], [.9, -2.6, .95], [2.7, -2.5, 1.15], [4.4, -2.7, 1], [6.2, -2.6, 1.2]]) {
    put(tx, 1.2, tz, .18, .9, .18, 0x5a4232);
    for (const [ox, oy, w, d] of [[0, 1.75, .9, .6], [-.3, 1.5, .6, .7], [.32, 1.55, .64, .66], [.05, 2.12, .58, .52]]) { const k = .82 + .18 * Math.max(0, -ox * 2 + (oy - 1.5)); put(tx + ox * s, oy * (.85 + .15 * s), tz, w * s, w * s * .7, d * s, dark(pick([0x5f9a48, 0x6aa650, 0x568e42]), Math.min(1, k))); }
  }
  // 左：旗（赤い 布に 金の しるし・タイトルの 下に 見える 高さ）と 武具の 棚
  put(-1.95, 1.0, -1.1, .07, 2.0, .07, WD); put(-1.72, 1.86, -1.1, .56, .05, .05, WD); put(-1.95, 2.03, -1.1, .1, .07, .1, GOLD);
  for (let i = 0; i < 9; i++) { const y = 1.8 - i * .09, w = i < 8 ? .44 : .3; put(-1.7, y - .045, -1.06, w, .09, .02, dark(RED, .92 + .08 * (i & 1))); }
  put(-1.7, 1.02, -1.06, .14, .07, .02, dark(RED, .92)); put(-1.7, 1.46, -1.045, .2, .2, .012, GOLD); put(-1.7, 1.46, -1.035, .1, .1, .01, RED); put(-1.7, 1.24, -1.045, .26, .03, .012, GOLD);
  for (const x of [-1.42, -.82]) put(x, .48, -1.0, .07, .96, .08, WD);
  for (const y of [.18, .78]) put(-1.12, y, -.97, .68, .06, .1, OAK); put(-1.12, .78, -.9, .64, .02, .04, dark(OAK, .8));
  for (let i = 0; i < 4; i++) { const x = -1.32 + i * .14, h = .96 + (i & 1) * .14; put(x, .22 + h / 2, -1.04, .045, h, .045, i === 2 ? 0x6a4a32 : OAK); if (i === 1) put(x, .32, -1.04, .06, .14, .06, 0x3a3446); }
  // 右：わらの 的（丸は 細い 行で ふちに 沿わせる・輪は 前へ 少し ずつ）
  const target = (cx, cy, cz, R) => {   // 輪は 前へ 0.012 ずつ（面が かさならない）
    put(cx, cy / 2, cz - .05, .07, cy, .07, WD);
    const RG = [[1, 0xc9a65a], [.82, RED], [.6, 0xf2ead8], [.38, RED], [.16, 0xf2ead8]], DY = .04;
    RG.forEach(([f, c], k) => { const r = R * f; for (let y = -r; y < r - .001; y += DY) { const m = y + DY / 2, a = Math.sqrt(Math.max(0, r * r - m * m)); if (a > .01) put(cx, cy + m, k ? cz + .014 + k * .012 : cz, a * 2, DY + .004, k ? .012 : .04, c); } });
  };
  target(1.58, 1.2, -1.02, .3); target(2.3, 1.02, -.92, .22);
  // 手前 左：石の 灯ろう（日の あたる 左の 面が 明るい）
  put(-1.68, .05, .72, .4, .1, .4, ST[3]); put(-1.68, .3, .72, .16, .42, .16, ST[0]); put(-1.68, .55, .72, .34, .08, .34, ST[3]);
  put(-1.68, .7, .72, .28, .22, .28, ST[2]); put(-1.68, .7, .862, .12, .1, .01, 0xffe9a8); put(-1.68, .86, .72, .44, .08, .44, ST[1]); put(-1.68, .93, .72, .24, .07, .24, ST[1]); put(-1.68, 1.0, .72, .08, .08, .08, ST[0]);
  // 手前 右：腰かけと 試し割りの 板・手ぬぐい
  put(1.62, .34, .66, .8, .06, .32, OAK); for (const a of [-.32, .32]) put(1.62 + a, .155, .66, .06, .31, .28, WD); put(1.62, .14, .66, .58, .05, .05, WD);
  for (let i = 0; i < 4; i++) put(1.42 + (i & 1) * .02, .385 + i * .035, .66, .3, .03, .22, i & 1 ? 0xd8b57e : 0xc9a46c);
  put(1.86, .38, .68, .26, .03, .24, 0xf2ead8); put(1.86, .295, .815, .26, .13, .012, 0xe8dcc4); put(1.86, .3, .83, .26, .02, .006, 0x3f6aa8);
  // 日の 焼きこみ：左ほど あたたかく・右おくは 一段 くらく
  for (const b of L) if (b[4] > .05) b[6] = mix(dark(b[6], .9 + .1 * sunAt(b[3], b[5])), SUN, .12 * sunAt(b[3], b[5] + .5));
  const solid = batch(L, g); solid.castShadow = false;
  const bright = batch(lit, g); bright.material = new T.MeshBasicMaterial({ color: 0xffffff }); bright.castShadow = bright.receiveShadow = false;
  // 打ちこみ台（ゆれる ので べつの まとまり・足もとが 軸）
  const dummy = new T.Group(); dummy.position.set(DX, 0, DZ); g.add(dummy); const D = [];
  const dp = (x, y, z, w, h, d, c) => D.push([w, h, d, x, y, z, c]);
  dp(0, .04, 0, .34, .08, .34, dark(WD, .8)); for (let y = .1; y < 1.12; y += .12) dp(0, y + .06, 0, .17, .12, .17, ((y * 8 | 0) & 1) ? 0x9a6a3e : 0x8f6038);
  for (const y of [.45, .8]) dp(0, y, 0, .2, .05, .2, 0xc9a65a);
  for (const [y, s] of [[.92, 1], [.66, -1]]) { dp(-.2 * s, y, .02, .3, .07, .07, OAK); dp(-.36 * s, y, .02, .05, .08, .08, dark(OAK, .85)); }
  dp(0, 1.23, 0, .22, .1, .22, 0x8f6038); batch(D, dummy).castShadow = false;
  // 店主（構えて 突く・打ちこみ台の 方を 少し 向く）
  pg.g.position.set(KX, 0, KZ); pg.g.scale.setScalar(1.5); pg.g.rotation.y = .3; g.add(pg.g);
  // 砂けむり（不透明な 小さな 粒・踏みこみの 足もとから 横へ ひろがって 落ちる）
  const puff = Array.from({ length: 10 }, (_, i) => { const m = new T.Mesh(BOX, new T.MeshBasicMaterial({ color: [0xe6d3a8, 0xd9c08e, 0xf0e2bf][i % 3] })); m.visible = false; g.add(m); return m; });
  let ph = .4, age = 9, px = 0, pz = 0, shake = 0, struck = false; const P = 3.2;
  function update(dt, t) {
    animKeeper(pg, t, dt); ph += dt;
    // 0〜2秒：構え（息で 少し 上下）／2〜2.22：踏みこんで 突く／2.22〜2.6：止める／2.6〜3.2：もどる
    const p = ph % P, e = p < 2 ? 0 : p < 2.22 ? ((p - 2) / .22) ** 2 : p < 2.6 ? 1 : p < 3.2 ? 1 - ((p - 2.6) / .6) ** 2 * (3 - 2 * (p - 2.6) / .6) : 0;
    const br = Math.sin(t * 1.6) * .04 * (1 - e);
    pg.g.position.x = KX + .16 * e; pg.body.rotation.x = .06 + .04 * e + br; pg.body.rotation.y = .3 * e; pg.body.rotation.z = -.05 * e;
    pg.fl.rotation.set(-1.1 - .55 * e + br, .2 - .1 * e, .35 - .25 * e); pg.fr.rotation.set(-.95 + .35 * e, -.35, -.25 - .15 * e);
    if (e >= 1 && !struck) { struck = true; age = 0; shake = 1; px = pg.g.position.x + .5; pz = KZ + .5; }
    if (p < 2) struck = false;
    shake = Math.max(0, shake - dt * 1.6); dummy.rotation.z = -.12 * shake * Math.sin((1 - shake) * 18);
    age += dt;
    puff.forEach((m, i) => { m.visible = age < .5; if (!m.visible) return; const u = age / .5, a = i / 10 * Math.PI * 2;
      m.scale.setScalar(.085 * (1 - u * .6)); m.position.set(px + Math.cos(a) * (.1 + .36 * u), .04 + (1.3 + (i & 1) * .3) * u - u * u, pz + Math.sin(a) * (.08 + .16 * u)); });
  }
  // 解放：すぐ 踏みこんで 突く（砂けむりも）
  return { g, pg, fx: {}, update, react() { ph = 2; struck = false; } };
}
