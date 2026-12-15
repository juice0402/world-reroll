// お店の 舞台（ボクセル）：鍛冶屋の かまどと 金床・スキル屋の 本棚と 机・宝石屋の 水晶の 棚と 台・必殺技屋の 訓練場
// はじめて 開く ときに 作る。動かない 箱は 舞台ごとに InstancedMesh 1つ（batch）・動く 物（火・火花・カード）と 店主は べつ
// 光と 空気感（指南書 43）：光源に 理由を（鍛冶屋は 炉の 暖色と 外からの 涼しい 昼光）・箱の 色に 光と 接地の かげを 焼きこむ（bake）・足もとに 短く 淡い かげ（blob）
const radTex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [o, col] of stops) r.addColorStop(o, col); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
let BLOB = null, GLOW = null;
function blob(g, x, z, sx, sz, op = .45) {   // 接地の かげ（床の 上に 平たい 板）
  BLOB = BLOB || radTex([[0, 'rgba(20,16,12,1)'], [.55, 'rgba(20,16,12,.6)'], [1, 'rgba(20,16,12,0)']]);
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false, opacity: op })); m.rotation.x = -Math.PI / 2; m.position.set(x, .006, z); m.scale.set(sx, sz, 1); m.renderOrder = 1; g.add(m); return m;
}
// 色の 焼きこみ：光源の 近くは その 色を 少し まぜる・床との さかいと 角は 少し くらく（AO の かわり）
function bake(L, lights, floorY = 0) {
  for (const b of L) {
    const [w, h, , x, y, z] = b; let c = b[6];
    for (const [lx, ly, lz, col, r, k] of lights) { const d = Math.hypot(x - lx, (y - ly) * 1.3, z - lz); if (d < r) c = mix(c, col, k * (1 - d / r) ** 1.5); }
    const low = y - h / 2 - floorY; if (low < .05 && h < 1.5 && y > floorY) c = dark(c, .9 + .1 * Math.min(1, (y - floorY) / .4));   // 床に ふれる 箱の 下
    if (y < floorY && z < -1.05) c = dark(c, .86);   // 壁ぎわの 床
    b[6] = c;
  }
}
import { T, bx, batch, makeRnd } from '../engine/core.js';
import { WEAPON_MODEL } from './data/models.js';
import { buildKeeper, animKeeper } from './keepers.js';
import { dark, mix } from './noise.js';

const glowMat = (c, e) => new T.MeshStandardMaterial({ color: c, emissive: e ?? c, emissiveIntensity: 1, roughness: .7 });

function stage(id) {
  const L = [], rnd = makeRnd(id.length * 31 + 7), r = (a, b) => a + rnd() * (b - a), put = (w, h, d, x, y, z, c) => L.push([w, h, d, x, y, z, c]);
  const g = new T.Group(), fx = {}, pick = (a, n) => a[((n % a.length) + a.length) % a.length];   // マイナスでも 色を えらべる
  const ST = [0xb9b3a6, 0xa9a397, 0xc2bcae, 0x9d978a], WD = [0x8a5a34, 0x7a4e2e, 0x95653c], GR = [0x86b44e, 0x7aa846, 0x92bc56];
  const tiles = (cols, x0, x1, z0, z1, s = .4) => {   // 目地（すきま）の 下に くらい 床を しく（空が すけて 白い 線に ならない）
    put(x1 - x0, .08, z1 - z0, (x0 + x1) / 2, -.09, (z0 + z1) / 2, dark(cols[0], .55));
    for (let x = x0; x < x1 - .01; x += s) for (let z = z0; z < z1 - .01; z += s) put(s - .02, .12, s - .02, x + s / 2, -.06, z + s / 2, pick(cols, Math.round(x / s) * 3 + Math.round(z / s) * 5 + (rnd() * 2 | 0)));
  };
  const bricks = (x0, x1, y0, y1, z, d = .22) => { let row = 0; for (let y = y0; y < y1 - .01; y += .22, row++) for (let x = x0 - (row & 1) * .2; x < x1 - .01; x += .4) { const a = Math.max(x, x0), b = Math.min(x + .4, x1); if (b - a > .05) put(b - a - .02, .2, d, (a + b) / 2, y + .11, z, ST[(row * 3 + Math.round(x * 5)) & 3]); } };
  const plinth = () => { for (let x = -2.4; x < 2.4; x += .4) for (let k = 0; k < 3; k++) put(.38, .16, .3, x + .2, -.2 - k * .17, 1.25, ST[(Math.round(x * 5) + k) & 3]); };
  const sword = (x, y, z, rz) => { const s = new T.Group(); s.position.set(x, y, z); s.rotation.z = rz; s.scale.setScalar(1.4); for (const b of WEAPON_MODEL.sword) bx(s, ...b, null, true); g.add(s); };
  if (id === 'smith') {
    tiles(ST, -2.4, 2.4, -1.4, 1.4); plinth();
    bricks(-2.4, .3, 0, 2.6, -1.4);
    // かまど（石の 箱・前に アーチの 口・中で 火）と えんとつ
    for (let y = 0; y < 1.3; y += .22) for (let x = -2.2; x < -.8; x += .4) { const mouth = y < .8 && x > -1.9 && x < -1.1; if (!mouth) put(.38, .2, .9, x + .2, y + .11, -.85, ST[(Math.round(y * 9) + Math.round(x * 5)) & 3]); }
    put(.8, .1, .8, -1.5, .9, -.85, ST[1]); put(.7, .8, .3, -1.5, .4, -1.15, 0x2a2220);
    put(.7, 1.4, .7, -1.5, 2.0, -1.0, ST[3]); put(.8, .12, .8, -1.5, 2.72, -1.0, ST[0]);
    // 火：おき火（赤）→ ほのお（こはく）→ 先（うすい 黄）の 3層・口の 奥の 赤い 光・口の 光（ふわっと）・炉の あかりは 近くの 石と 床と 店主に だけ とどく
    fx.fire = []; const fm = [glowMat(0xe8731e, 0xd85a10), glowMat(0xf6ad50, 0xf08a20), glowMat(0xffd890, 0xffc060)];
    for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), fm[i % 3]); const k = i % 3; m.scale.set(r(.1, .17) * (1 - k * .2), r(.15, .3), .1); m.position.set(-1.8 + (i / 9) * .62 + .04, .12, -.72 + k * .05); m.userData.k = k; g.add(m); fx.fire.push(m); }
    fx.fireMat = fm;
    const coal = new T.Mesh(new T.BoxGeometry(.62, .06, .26), glowMat(0x9a3a18, 0x8a2a08)); coal.position.set(-1.5, .04, -.78); g.add(coal);
    GLOW = GLOW || radTex([[0, 'rgba(255,214,150,.95)'], [.35, 'rgba(246,173,80,.5)'], [1, 'rgba(246,140,60,0)']]);
    const glo = new T.Sprite(new T.SpriteMaterial({ map: GLOW, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .55 })); glo.position.set(-1.5, .38, -.5); glo.scale.set(1.5, 1.1, 1); g.add(glo); fx.glo = glo;
    const fl = new T.PointLight(0xf6ad50, 7, 3.6, 1.4); fl.position.set(-1.5, .5, -.45); g.add(fl); fx.fl = fl;
    fx.embers = Array.from({ length: 6 }, (_, i) => { const m = new T.Mesh(new T.BoxGeometry(.035, .035, .035), glowMat(0xffc070, 0xff9a30)); m.position.set(-1.5, .3 + i * .25, -.7); m.userData.ph = i / 6; g.add(m); return m; });
    // 金床（店主の 右の ひれの 前・金づちが とどく 所）と 赤い 鉄
    const AX = -.62, AZ = .5; fx.anvil = [AX, .52, AZ + .02];
    put(.4, .14, .32, AX, .07, AZ, 0x4a4c52); put(.2, .2, .2, AX, .24, AZ, 0x55585e); put(.7, .14, .28, AX, .4, AZ, 0x5c5f66); put(.2, .08, .14, AX + .43, .42, AZ, 0x5c5f66);
    const hot = new T.Mesh(new T.BoxGeometry(.32, .04, .08), glowMat(0xffa050, 0xff6a10)); hot.position.set(AX - .1, .49, AZ + .02); g.add(hot);
    blob(g, AX, AZ, .95, .6, .5); blob(g, -1.85, .75, .7, .7, .45); blob(g, 1.65, -.95, 1.2, .35, .35); blob(g, 0, -.05, 1.0, .8, .4);
    // 赤い 旗（金づちの しるし）・武器の 台・たる・はり
    put(.56, .8, .03, -.4, 1.95, -1.27, 0x9a3a32); put(.6, .05, .05, -.4, 2.37, -1.26, 0x6a4a32); put(.06, .36, .04, -.44, 1.95, -1.24, 0xe8d9b8); put(.22, .1, .04, -.4, 2.08, -1.24, 0xe8d9b8);
    put(.08, 1.4, .08, 1.2, .7, -1.0, WD[0]); put(.08, 1.4, .08, 2.1, .7, -1.0, WD[0]); put(1.0, .08, .12, 1.65, 1.35, -1.0, WD[1]); put(1.0, .08, .12, 1.65, .35, -1.0, WD[1]);
    sword(1.45, .5, -.92, 0); sword(1.85, .5, -.92, .05);
    for (let y = .05; y < .6; y += .12) put(.48 - Math.abs(y - .3) * .3, .11, .48 - Math.abs(y - .3) * .3, -1.85, y, .75, WD[(y * 10 | 0) % 3]); put(.5, .04, .5, -1.85, .3, .75, 0x5c5f66);
    put(4.8, .14, .18, 0, 2.75, -.6, WD[1]); put(.16, 2.8, .16, 2.25, 1.4, -.6, WD[0]);
    fx.sparks = Array.from({ length: 12 }, () => { const m = new T.Mesh(new T.BoxGeometry(.05, .05, .05), glowMat(0xffd070, 0xffa030)); m.visible = false; g.add(m); return m; });
    // 右の 壁の 窓（外の 涼しい 昼光が 入る 理由）
    put(.9, .06, .1, 1.65, 2.25, -1.32, WD[1]); put(.06, .9, .1, 1.22, 1.8, -1.32, WD[1]); put(.06, .9, .1, 2.08, 1.8, -1.32, WD[1]); put(.8, .84, .02, 1.65, 1.8, -1.36, 0xbcd6ea);
    bake(L, [[-1.5, .4, -.6, 0xf6ad50, 2.4, .42], [-.6, .5, .5, 0xffb070, .8, .2]]);
  } else if (id === 'scholar') {
    put(4.8, .08, 2.8, 0, -.09, 0, dark(WD[1], .5));
    for (let x = -2.4; x < 2.4; x += .3) for (let z = -1.4; z < 1.4; z += .6) put(.29, .1, .58, x + .15, -.05, z + .3, pick(WD, Math.round(x * 7) + Math.round(z * 3))); plinth();
    bricks(-2.4, 2.4, 0, .5, -1.4);
    // 本棚（木の わく・4段に 本）
    const BK = [0x9a3a32, 0x3f6a9a, 0x4a7a44, 0xc8a050, 0x6a4a8a, 0x2f5a5a, 0xb86a3a];
    put(2.2, 2.5, .08, -1.1, 1.25, -1.36, WD[1]); for (const x of [-2.2, 0]) put(.08, 2.5, .4, x, 1.25, -1.2, WD[0]);
    for (let s = 0; s < 4; s++) { const y = .25 + s * .58; put(2.2, .06, .4, -1.1, y - .04, -1.2, WD[0]); for (let x = -2.1; x < -.12;) { const w = r(.07, .13), h = r(.32, .48); put(w - .01, h, .3, x + w / 2, y + h / 2, -1.2, BK[(rnd() * BK.length) | 0]); x += w; if (rnd() < .08) x += .12; } }
    // はしご・窓の アーチと 花
    for (const x of [.3, .62]) put(.05, 2.4, .05, x, 1.2, -1.05, WD[2]); for (let y = .2; y < 2.4; y += .3) put(.34, .04, .05, .46, y, -1.05, WD[2]);
    for (const x of [1.2, 2.2]) { for (let y = 0; y < 2.3; y += .22) put(.3, .2, .3, x, y + .11, -1.3, ST[(Math.round(y * 9) + (x > 2 ? 1 : 0)) & 3]); }
    for (let k = 0; k < 5; k++) put(.3, .2, .3, 1.3 + k * .2, 2.3 + Math.sin(k / 4 * Math.PI) * .2, -1.3, ST[k & 3]);
    put(.18, .26, .18, 1.75, .66, -1.1, 0xbfe0ea); for (let i = 0; i < 6; i++) put(.08, .08, .08, 1.75 + r(-.15, .15), .9 + r(0, .15), -1.1 + r(-.1, .1), i & 1 ? 0xffffff : 0xffe27a);
    put(1.0, .06, .4, 1.75, .5, -1.1, WD[1]);
    // 机（前）と 本の 山・巻物・地球儀・インクと 羽
    put(2.0, .1, .66, 0, .46, .62, WD[1]); for (const [x, z] of [[-.9, .37], [.9, .37], [-.9, .87], [.9, .87]]) put(.08, .42, .08, x, .21, z, WD[0]);
    for (let i = 0; i < 4; i++) put(.36 - i * .02, .07, .26, -.75 + r(-.02, .02), .54 + i * .07, .62, BK[i]);
    for (const [x, z] of [[.55, .77], [.68, .69]]) put(.1, .1, .4, x, .56, z, 0xf2e6c8);
    put(.1, .1, .1, .82, .56, .47, 0x2a2830); put(.02, .3, .06, .84, .74, .47, 0xf4f0ea);
    const globe = new T.Group(); globe.position.set(-.35, .76, .42); g.add(globe); fx.globe = globe;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; bx(globe, .04, .04, .04, Math.cos(a) * .16, Math.sin(a) * .16, 0, 0xd9a441, null, false); bx(globe, .04, .04, .04, Math.cos(a) * .16, 0, Math.sin(a) * .16, 0xd9a441, null, false); }
    bx(globe, .14, .14, .14, 0, 0, 0, 0x5a9ad0, null, false); put(.05, .2, .05, -.35, .56, .42, 0xd9a441);
    put(.5, .7, .03, 2.05, 1.6, -.5, 0x4a3f78); put(.2, .14, .04, 2.05, 1.65, -.48, 0xf2e6c8);
    // 浮かぶ 光の カード（いなずま・ほし）
    fx.cards = [[-1.0, 1.75, .3, 0xffd25a, 'bolt'], [1.0, 1.95, .1, 0xd8c8ff, 'star']].map(([x, y, z, c, k]) => {
      const cg = new T.Group(); cg.position.set(x, y, z); g.add(cg); cg.userData.y = y;
      const card = new T.Mesh(new T.BoxGeometry(.36, .46, .03), new T.MeshStandardMaterial({ color: 0xfff6dc, emissive: c, emissiveIntensity: .55, transparent: true, opacity: .85 })); cg.add(card);
      const m = glowMat(c);
      const pts = k === 'bolt' ? [[.04, .1, .06, .1], [-.02, .02, .06, .08], [.03, -.06, .06, .1], [-.03, -.14, .05, .06]] : [[0, 0, .3, .05], [0, 0, .05, .3], [0, 0, .12, .12]];
      for (const [px, py, w, h] of pts) { const b = new T.Mesh(new T.BoxGeometry(w, h, .04), m); b.position.set(px, py, .02); if (k === 'star' && w === h) b.rotation.z = .785; cg.add(b); }
      return cg;
    });
  } else if (id === 'jeweler') {
    tiles(ST, -2.4, 2.4, -1.4, 1.4); plinth(); for (let z = -1.2; z < 1.2; z += .4) put(.9, .13, .38, 0, -.05, z + .2, z > .3 ? 0x9a2f3a : 0x8a2a34);
    bricks(-2.4, 2.4, 0, .6, -1.4);
    for (const x of [-1.0, 1.0]) for (let y = .6; y < 2.6; y += .22) put(.3, .2, .3, x, y + .11, -1.35, ST[(Math.round(y * 9) + (x > 0 ? 1 : 0)) & 3]);
    for (let k = 0; k < 9; k++) put(.3, .2, .3, -.8 + k * .2, 2.55 + Math.sin(k / 8 * Math.PI) * .35, -1.35, ST[k & 3]);
    // 左の 棚と 水晶
    put(.1, 2.2, .5, -2.25, 1.1, -.95, WD[0]); put(.1, 2.2, .5, -1.25, 1.1, -.95, WD[0]);
    const CR = [[0xa98af0, 0x6a4ad0], [0x6fc0ff, 0x2f80e0], [0xffd86a, 0xd8a020]];
    for (const y of [.5, 1.2, 1.9]) { put(1.0, .06, .5, -1.75, y, -.95, WD[1]); for (let i = 0; i < 4; i++) { const [c, e] = CR[(rnd() * 3) | 0], h = r(.18, .38), m = new T.Mesh(new T.BoxGeometry(.1, h, .1), glowMat(c, e)); m.material.emissiveIntensity = .35; m.position.set(-2.1 + i * .22 + r(-.03, .03), y + h / 2, -.95 + r(-.1, .1)); m.rotation.z = r(-.3, .3); g.add(m); } }
    // 宝箱（左前・ひらいて 水晶）
    put(.7, .32, .46, -1.55, .16, .55, WD[1]); put(.74, .05, .5, -1.55, .3, .55, 0xd9a441); put(.7, .32, .06, -1.55, .5, .32, WD[0]);
    for (let i = 0; i < 5; i++) { const [c, e] = CR[i % 3], m = new T.Mesh(new T.BoxGeometry(.12, r(.15, .3), .12), glowMat(c, e)); m.material.emissiveIntensity = .45; m.position.set(-1.8 + i * .12, .4, .55 + r(-.1, .1)); m.rotation.set(r(-.4, .4), 0, r(-.5, .5)); g.add(m); }
    // 台（前）と 赤い 布・右の 首かざりの 台
    put(1.9, .5, .5, .2, .25, .6, WD[1]); put(2.0, .06, .56, .2, .52, .6, WD[0]); put(1.2, .04, .58, .2, .56, .6, 0x9a2f3a); put(.12, .05, .6, -.4, .58, .6, 0xd9a441); put(.12, .05, .6, .8, .58, .6, 0xd9a441);
    put(.2, .14, .16, .85, .66, .55, 0x5c5f66); put(.06, .14, .06, .85, .78, .55, 0x5c5f66);
    put(.14, .7, .14, 1.7, .35, -.25, WD[0]); put(.36, .14, .3, 1.7, .76, -.25, 0x3a3640); put(.26, .4, .2, 1.7, 1.02, -.25, 0x3a3640); put(.14, .14, .16, 1.7, 1.28, -.25, 0x3a3640);
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; put(.04, .04, .04, 1.7 + Math.cos(a) * .15, 1.1 - Math.sin(a) * .2, -.13, 0xe8c25a); }
    const pend = new T.Mesh(new T.BoxGeometry(.1, .1, .06), glowMat(0x3fa0ff, 0x1f6fd0)); pend.position.set(1.7, .86, -.13); pend.rotation.z = .785; g.add(pend);
  } else {
    tiles(GR, -2.4, 2.4, -1.4, 1.4, .3); plinth(); for (let z = -1.2; z < 1.3; z += .4) put(.6, .13, .36, .1 + Math.sin(z * 3) * .06, -.04, z + .2, ST[(Math.round(z * 5) + 4) & 3]);
    for (const [x0, x1] of [[-2.4, -.9], [.9, 2.4]]) bricks(x0, x1, 0, .9, -1.35, .3);
    for (const x of [-.8, .8]) for (let y = 0; y < 2.2; y += .22) put(.3, .2, .3, x, y + .11, -1.35, ST[(Math.round(y * 9) + (x > 0 ? 1 : 0)) & 3]);
    for (let k = 0; k < 8; k++) put(.3, .2, .3, -.7 + k * .2, 2.2 + Math.sin(k / 7 * Math.PI) * .3, -1.35, ST[k & 3]);
    for (let i = 0; i < 6; i++) { const len = r(.3, .8); put(.06, len, .06, r(-.9, .9), 2.3 - len / 2, -1.18, 0x6a9a3e); }
    // 的（右）
    for (const [x, z] of [[1.35, -.5], [2.0, -.15]]) { put(.08, .9, .08, x, .45, z, WD[0]); const RG = [[.56, 0xc94a3a], [.42, 0xf4f0ea], [.28, 0xc94a3a], [.13, 0xf4f0ea]]; RG.forEach(([s, c], i) => put(s, s, .05, x, 1.0, z + .05 + i * .012, c)); put(.6, .6, .04, x, 1.0, z + .03, WD[1]); }
    // 旗（左・交差した 剣）
    put(.06, 2.2, .06, -1.9, 1.1, -.6, WD[0]); put(.5, .74, .03, -1.6, 1.75, -.6, 0x8e2a36); put(.06, .5, .04, -1.62, 1.75, -.58, 0xe8d9b8); put(.5, .06, .04, -1.6, 2.1, -.58, 0xd9a441);
    // 巻物の 台（右前・金の 光）
    put(.6, .36, .44, 1.25, .18, .65, ST[2]); put(.66, .06, .5, 1.25, .38, .65, ST[0]); put(.46, .12, .3, 1.25, .46, .65, WD[1]); put(.1, .1, .36, 1.0, .5, .65, 0xf2e6c8);
    const burst = new T.Group(); burst.position.set(1.32, .62, .65); g.add(burst); fx.burst = burst; const bm = glowMat(0xffe27a, 0xffb020);
    for (let i = 0; i < 8; i++) { const m = new T.Mesh(new T.BoxGeometry(.04, i & 1 ? .26 : .4, .04), bm); m.rotation.z = i / 8 * Math.PI * 2; m.position.set(Math.sin(-m.rotation.z) * .12, Math.cos(m.rotation.z) * .12 + .08, 0); burst.add(m); }
  }
  if (id === 'scholar') put(.7, .2, .5, 0, .1, -.08, WD[2]);   // 店主の 台（机の うしろでも 見えるように）
  const im = batch(L, g); im.receiveShadow = true; im.castShadow = false;   // 動かない 箱は 影を 受けるだけ（自分どうしの 影の しまもようを さける）
  const pg = buildKeeper(id); pg.g.position.set(0, id === 'scholar' ? .2 : 0, id === 'scholar' ? -.05 : id === 'smith' ? -.05 : -.1); g.add(pg.g);
  pg.g.scale.setScalar(1.18);   // 店主を 少し 大きく（顔と 衣装が わかる 大きさ・指南書 44）
  if (id === 'smith') pg.g.rotation.y = -.3;   // 金床の 方を 少し 向く
  if (id !== 'smith') blob(g, 0, pg.g.position.z, 1.0, .8, .38);
  return { g, pg, fx, sparkT: [] };
}

export function makeShops(scene) {
  const S = {}; let cur = null;
  return {
    show(id) {
      if (id && !S[id]) { S[id] = stage(id); scene.add(S[id].g); }
      for (const k in S) S[k].g.visible = k === id; cur = id && S[id];
    },
    upd(dt, t) {
      if (!cur) return;
      const { pg, fx } = cur, hit = animKeeper(pg, t, dt);
      if (fx.fire) {   // 火は 小さく おだやかに ゆらぐ・まわりの 光も 少し 連動・火の粉は 少しだけ
        const fk = .9 + Math.sin(t * 7.3) * .06 + Math.sin(t * 13.1) * .04;
        fx.fire.forEach((m, i) => { const k = m.userData.k; m.scale.y = (.14 + Math.abs(Math.sin(t * (5 + i * .7) + i * 2)) * .18) * (1 + k * .35); m.position.y = .07 + m.scale.y / 2 + k * .04; });
        fx.fireMat[1].emissiveIntensity = .85 * fk; fx.fl.intensity = 7 * fk; fx.glo.material.opacity = .45 + .12 * fk;
        for (const m of fx.embers) { const u = (t * .22 + m.userData.ph) % 1; m.position.set(-1.5 + Math.sin(u * 9 + m.userData.ph * 20) * .25, .3 + u * 1.9, -.68 + Math.cos(u * 7) * .1); m.scale.setScalar(1 - u); }
      }
      if (fx.sparks) {
        if (hit) for (const m of fx.sparks) { m.visible = true; m.position.set(...fx.anvil); m.userData.v = [(Math.random() - .5) * 2.4, 1.4 + Math.random() * 1.8, (Math.random() - .2) * 1.6]; m.userData.life = .35 + Math.random() * .3; }
        for (const m of fx.sparks) { if (!m.visible) continue; const v = m.userData.v; v[1] -= dt * 6; m.position.x += v[0] * dt; m.position.y += v[1] * dt; m.position.z += v[2] * dt; if ((m.userData.life -= dt) <= 0) m.visible = false; }
      }
      if (fx.cards) fx.cards.forEach((c, i) => { c.position.y = c.userData.y + Math.sin(t * 1.4 + i * 2) * .08; c.rotation.y = Math.sin(t * .8 + i) * .5; });
      if (fx.globe) fx.globe.rotation.y = t * .6;
      if (fx.burst) { fx.burst.rotation.z = t * .5; fx.burst.scale.setScalar(1 + Math.sin(t * 3) * .12); }
    },
    react() { if (cur) cur.pg.hop = .6; },
  };
}
