import { studyGesture } from './gesture.js';
// スキル屋の 朝の 書斎（指南書 45 を 1店ずつ・鍛冶屋の forge.js と 同じ 作り方）。火の ない 静かな 店
// 光の 理由：右の アーチ窓から 朝日（床と 机に 窓の 形の 明るい 所を 焼く・紙は 明るく）。左の 本棚は 窓から 遠いので 一段 くらい
// 手前（机・地球儀・本の 山）／中景（店主）／奥（本棚・窓・星図）。動き：店主が 本を めくる（めくり終わりに 紙の 端が 一瞬 光る）・日だまりの ほこり・地球儀
// 透明の 板は 使わない（光の すじは 床の 色と 不透明な ほこりの 粒で）
import { T, BOX, batch, makeRnd } from '../engine/core.js';
import { buildKeeper, animKeeper } from './keepers.js';
import { mix, dark } from './noise.js';
const SUN = 0xffe2a8, PAPER = 0xf3e8cf;
// 日だまり：窓から 左下へ のびる 床の 明るい 所（x, z → 0..1）
const DX = 1.15, DZ = .78;   // 手前の 机の まん中
const underDesk = (x, z) => Math.abs(x - (DX - .25)) < .82 && Math.abs(z - (DZ + .12)) < .38;   // 机の かげ（日が 右うしろから なので 少し 左手前へ）
const sunAt = (x, z) => { const u = x - .3 + (z - .35) * .62; return Math.max(0, 1 - (u / .95) ** 2) * Math.max(0, Math.min(1, (z + 1.2) / .5)) * Math.max(0, Math.min(1, (1.45 - z) / .4)); };
export function study() {
  const g = new T.Group(), pg = buildKeeper('scholar'), rng = makeRnd(517), L = [], lit = [];
  const put = (x, y, z, w, h, d, c) => L.push([w, h, d, x, y, z, c]);
  const glow = (x, y, z, w, h, d, c) => lit.push([w, h, d, x, y, z, c]);
  const pick = a => a[Math.floor(rng() * a.length)], wood = 0x7a4a2c, oak = 0xa8703f, gold = 0xd9a441;
  // 床：板（目地の 下は くらい 下地）。日だまりと 家具の 接地かげを 色に 焼く
  put(0, -.16, .75, 5.4, .18, 4.9, 0x3b2a24);   // 床は 手前へ 長く（はしの 暗い 帯や うしろが 板の 上・角に 出ない）
  for (let i = 0; i < 9; i++) for (let j = 0; j < 16; j++) {
    const x = (i - 4) * .6, z = (j - 5) * .3; let c = pick([0x8e5f3d, 0x96663f, 0x87583a, 0x9c6b44]);
    for (const [cx, cz, r] of [[.05, -.1, .62], [1.05, .72, .62], [-1.75, .62, .45], [-1.9, -1.1, .7]]) c = mix(c, 0x2a1d1c, .62 * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r)));
    c = underDesk(x + ((j & 1) ? .15 : 0), z) ? dark(c, .72) : mix(c, SUN, .55 * sunAt(x, z)); if (x < -1.2) c = dark(c, .86);
    put(x + ((j & 1) ? .15 : 0), -.05, z, .58, .1, .286, c);
  }
  // 奥の 壁：下は 木の 腰板・上は しっくい（窓から 遠い 左ほど くらい）
  put(0, 1.7, -1.7, 5.4, 3.8, .04, 0x2e2026);   // 目地の 奥を ふさぐ 下地（空が すけて 白い 線に ならない・床の 下まで）
  for (let i = 0; i < 18; i++) { const x = (i - 8.5) * .3, k = x < -.6 ? .8 : x < .6 ? .92 : 1;
    put(x, .5, -1.6, .29, 1.0, .12, dark(pick([0x6a4430, 0x734a33]), k));
    for (let j = 0; j < 12; j++) put(x, 1.11 + j * .22, -1.62, .3, .22, .1, dark(pick([0xd8c7a8, 0xd2c0a0, 0xdccbae]), k * (j > 5 ? .9 : 1)));   // 上の 方まで（空が のぞかない）
  }
  put(0, 1.02, -1.52, 5.4, .06, .08, oak); put(0, 2.84, -1.45, 5.4, .2, .26, wood);
  for (const x of [-2.55, -.75, .52, 2.55]) put(x, 1.8, -1.42, .16, 3.6, .2, wood);
  // 左の 本棚（5段・一段 くらい）と はしご
  const BK = [0x8a342e, 0x37608c, 0x43703e, 0xb48f48, 0x5e4380, 0x2c5454, 0xa45e34];
  put(-1.65, 1.35, -1.32, 1.66, 2.7, .1, dark(wood, .7)); for (const x of [-2.46, -.84]) put(x, 1.35, -1.1, .09, 2.7, .5, wood);
  for (let s = 0; s < 5; s++) { const y = .12 + s * .54; put(-1.65, y, -1.1, 1.62, .06, .48, oak);
    for (let x = -2.4; x < -.92;) { const w = .07 + rng() * .07, h = .3 + rng() * .14; put(x + w / 2, y + .03 + h / 2, -1.12, w - .012, h, .34, dark(pick(BK), .72 + .1 * (x + 2.4) / 1.5)); x += w; if (rng() < .07) x += .1; } }
  for (const x of [-.98, -.7]) put(x, 1.2, -.62, .05, 2.4, .05, oak); for (let y = .25; y < 2.4; y += .3) put(-.84, y, -.62, .3, .04, .05, oak);
  // 右の アーチ窓：空・遠い 山と 木・木わく。窓台に 植木ばちと 紙
  const WX = 1.3, SP = 1.6, RI = .5, RO = .58,   // アーチの 上が「素材」の ボタンの 下に 見える 高さ
        DY = .04, half = (r, y) => Math.sqrt(Math.max(0, r * r - y * y));
  glow(WX, (1.1 + SP) / 2, -1.5, RI * 2, SP - 1.1, .04, 0xbfe4ff);
  for (let y = 0; y < RO - .001; y += DY) {
    if (y < RI) glow(WX, SP + y + DY / 2, -1.5, half(RI, y + DY / 2) * 2 + .01, DY + .004, .04, mix(0xbfe4ff, 0xe2f3ff, y / RI));
    const a = half(RI, y + DY), b = half(RO, y);   // この 行の わく：内（上の はし）から 外（下の はし）まで
    if (a < .02) put(WX, SP + y + DY / 2, -1.4, b * 2, DY + .004, .1, oak); else for (const s of [-1, 1]) put(WX + s * (a + b) / 2, SP + y + DY / 2, -1.4, b - a, DY + .004, .1, oak);
  }
  for (let i = 0; i < 7; i++) { const h = .14 + .16 * Math.sin(i * .9) ** 2; glow(WX - RI + .074 + i * .148, 1.13 + h / 2, -1.48, .148, h, .03, 0x8fb4c6); }
  glow(WX + .33, 1.4, -1.47, .2, .3, .03, 0x6f9a74); glow(WX + .33, 1.58, -1.47, .32, .22, .03, 0x7fae7c);
  for (const s of [-1, 1]) put(WX + s * (RI + RO) / 2, (1.1 + SP) / 2, -1.4, RO - RI, SP - 1.1, .1, oak);   // 左右の わく
  put(WX, (1.1 + SP + RI) / 2, -1.4, .05, SP + RI - 1.1, .1, oak); put(WX, 1.35, -1.4, RI * 2, .05, .1, oak); put(WX, SP, -1.4, RI * 2, .05, .1, oak);   // 十字の 桟と アーチの 下の 桟
  put(WX, 1.03, -1.3, RO * 2 + .2, .08, .36, oak); put(WX - .45, 1.16, -1.28, .18, .18, .18, 0xa65a3a); put(WX - .45, 1.32, -1.28, .26, .16, .22, 0x5f9a4c); put(WX - .48, 1.44, -1.26, .12, .12, .12, 0x7ab85a);
  for (let i = 0; i < 3; i++) put(WX + .12 + i * .17, 1.075 + i * .005, -1.25, .22, .012, .28, mix(PAPER, SUN, .55));
  // 星図（窓の 左の 壁）
  put(-.1, 1.78, -1.5, .8, .5, .04, 0x2d3660); put(-.1, 1.78, -1.48, .86, .04, .03, gold); for (let i = 0; i < 9; i++) put(-.42 + rng() * .64, 1.58 + rng() * .38, -1.47, .03, .03, .02, i % 3 ? 0xf4e7b0 : 0xffffff);
  // 手前の 机（右・窓の 光が あたる）：紙・本の 山・インクと 羽ペン
  const dx = DX, dz = DZ;
  put(dx, .5, dz, 1.4, .08, .6, oak); for (const [a, b] of [[-.6, -.22], [.6, -.22], [-.6, .22], [.6, .22]]) put(dx + a, .23, dz + b, .1, .46, .1, wood);
  put(dx, .42, dz + .27, 1.3, .08, .04, wood); for (const b of [-.22, .22]) put(dx, .1, dz + b, 1.2, .05, .05, wood); for (const a of [-.6, .6]) put(dx + a, .1, dz, .05, .05, .44, wood);   // 前の 幕板・下の 横木
  for (let i = 0; i < 4; i++) put(dx - .32 + i * .2, .548, dz + .02 - i * .05, .26, .012, .34, mix(PAPER, SUN, .5 * sunAt(dx - .3 + i * .2, dz)));
  for (let i = 0; i < 3; i++) put(dx + .46, .58 + i * .07, dz - .05, .3 - i * .03, .065, .22, BK[(i * 2) % 7]);
  put(dx + .1, .58, dz + .2, .08, .08, .08, 0x26232c); put(dx + .12, .72, dz + .2, .02, .26, .05, 0xf6f0e4);
  // 左手前：地球儀の 台・本の 山
  put(-1.75, .28, .66, .14, .56, .14, wood); put(-1.75, .04, .66, .4, .08, .4, wood);
  for (let i = 0; i < 4; i++) put(-1.12 + (i & 1) * .03, .06 + i * .1, .98, .42 - i * .03, .095, .3, pick(BK));
  const globe = new T.Group(); globe.position.set(-1.75, .78, .66); globe.rotation.z = .4; g.add(globe);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const m = new T.Mesh(BOX, new T.MeshStandardMaterial({ color: gold, roughness: .5 })); m.scale.setScalar(.045); m.position.set(Math.cos(a) * .2, Math.sin(a) * .2, 0); globe.add(m); }
  const ball = new T.Mesh(BOX, new T.MeshStandardMaterial({ color: 0x4f8fc4, roughness: .8 })); ball.scale.setScalar(.22); globe.add(ball);
  for (const [x, y, z] of [[.06, .05, .1], [-.07, -.03, .1], [.1, -.06, -.08]]) { const m = new T.Mesh(BOX, new T.MeshStandardMaterial({ color: 0x6fa75a, roughness: .8 })); m.scale.set(.1, .07, .05); m.position.set(x, y, z); globe.add(m); }
  const solid = batch(L, g); solid.castShadow = false;
  const bright = batch(lit, g); bright.material = new T.MeshBasicMaterial({ color: 0xffffff }); bright.castShadow = bright.receiveShadow = false;
  // 店主（まん中・本を 読む）。めくる 紙は 本の 背を 軸に 回る・終わりに 端が 光る
  pg.g.position.set(-.05, 0, -.25); pg.g.scale.setScalar(1.5); pg.g.rotation.y = .12; g.add(pg.g);
  const spine = new T.Group(); spine.position.y = .05; pg.book.add(spine);
  const page = new T.Mesh(BOX, new T.MeshStandardMaterial({ color: PAPER, roughness: .9 })); page.scale.set(.24, .012, .29); page.position.x = .13; spine.add(page);
  const edge = new T.Mesh(BOX, new T.MeshBasicMaterial({ color: 0xfff6d8 })); edge.scale.set(.02, .02, .29); edge.position.x = .255; edge.visible = false; spine.add(edge);
  // 日だまりの ほこり（不透明な 小さな 粒・ゆっくり 上下）
  const dust = Array.from({ length: 14 }, (_, i) => { const m = new T.Mesh(BOX, new T.MeshBasicMaterial({ color: i & 1 ? 0xfff3cf : 0xffe7a8 })); m.scale.setScalar(.022); m.userData = { a: rng() * 6.3, x: .2 + rng() * 1.5, y: .5 + rng() * 1.7, z: -.9 + rng() * 1.4 }; g.add(m); return m; });
  let flip = -1, next = 2.4;
  function update(dt, t) {
    animKeeper(pg, t, dt); studyGesture(pg,t,flip);
    globe.rotation.y = t * .35;
    if (flip < 0 && t > next) flip = 0;
    if (flip >= 0) { flip += dt / .7; const u = Math.min(1, flip), e = u * u * (3 - 2 * u); spine.rotation.z = .22 + (Math.PI - .44) * e;
      edge.visible = u > .82 && flip < 1.25; if (flip >= 1.25) { flip = -1; spine.rotation.z = .22; next = t + 3.2 + rng() * 1.6; } }   // めくり終わりに 一瞬 光る → 新しい 紙が 右に もどる
    for (const m of dust) { const d = m.userData, s = Math.sin(t * .4 + d.a); m.position.set(d.x + s * .08 + (d.y - 1.4) * .45, d.y + Math.sin(t * .25 + d.a * 2) * .12, d.z); }
  }
  return { g, pg, fx: {}, update, react() { pg.hop = .6; next = 0; }, turn() { next = 0; } };   // 解放：ぴょん・すぐ めくる
}
