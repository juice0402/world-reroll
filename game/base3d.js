// 拠点の 3D：うしろは ボクセルの 景色を ぼかした 絵（backdrop.js）・まえに 浮き島と ペンギン（くっきり）・お店の 舞台（shop3d.js）
// 同じ レンダラーで べつの 場面を 描く。見る 所は base.js の stageRect（画面の どこに 置くか）
import { T, bx, batch, makeRnd } from '../engine/core.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';
import { backdrop } from './backdrop.js';
import { makeShops } from './shop3d.js';
import { mix } from './noise.js';

// 浮き島（設定画 04）：草の 上・ふちは 石レンガ（ずれて 積む・四角い 渦の 刻印）・たれる つた・花と ルピナス・下は 細く なる 石
function island() {
  const L = [], rnd = makeRnd(77), r = (a, b) => a + rnd() * (b - a), put = (w, h, d, x, y, z, c) => L.push([w, h, d, x, y, z, c]);
  const v = .2, N = 9, edge = (x, z) => { const a = Math.atan2(z, x); return 1.62 + Math.sin(a * 3 + 1) * .1 + Math.sin(a * 7) * .05; };
  const G = [0x86b44e, 0x7eac48, 0x92bc56, 0x78a444], ST = [0xb9b3a6, 0xaaa496, 0xc4beb0, 0x9e988b], DK = 0x8a8478;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const x = i * v, z = j * v, d = Math.hypot(x, z), e = edge(x, z); if (d > e) continue;
    const g = G[(Math.abs(i * 7 + j * 13) + (rnd() * 3 | 0)) % 4];
    put(v, .14, v, x, -.07 + (rnd() < .2 ? .02 : 0), z, g);
    if (d > e - v * 1.1) {   // ふちの 石レンガ（3段・段ごとに ずれる）
      const a = Math.atan2(z, x), out = .04;
      for (let k = 0; k < 3; k++) {
        const y = -.14 - .18 * k - .09, c = ST[(i * 3 + j * 5 + k) & 3];
        put(v + .02, .17, v + .02, x + Math.cos(a) * out, y, z + Math.sin(a) * out, c);
      }
      if ((i * 5 + j * 3) % 11 === 0) {   // 四角い 渦の 刻印（少し くらい 四角を 2重に）
        const ox = x + Math.cos(a) * (out + .11), oz = z + Math.sin(a) * (out + .11);
        put(.13, .13, .13, ox, -.32, oz, DK); put(.07, .07, .14, ox, -.32, oz, ST[2]);
      }
      if (rnd() < .45) { const len = r(.2, .9); put(.05, len, .05, x + Math.cos(a) * .15, -.18 - len / 2, z + Math.sin(a) * .15, rnd() < .5 ? 0x6a9a3e : 0x7fae4a); if (rnd() < .5) put(.08, .06, .06, x + Math.cos(a) * .16, -.18 - len, z + Math.sin(a) * .16, 0x8cbc52); }
    } else for (let k = 0; k < 3; k++) put(v, .18, v, x, -.23 - .18 * k, z, 0x7a5c40);
  }
  // 下は 段々に 細く なる 石（ところどころ 欠けて ごつごつ）
  for (let L = 0; L < 8; L++) {
    const y = -.78 - L * .2, k = Math.pow(1 - (L + 1) / 9, 1.1);
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
      const x = i * v, z = j * v, d = Math.hypot(x, z), rr = edge(x, z) * k;
      if (d > rr || (d > rr - v && rnd() < .35)) continue;
      put(v, .2, v, x, y, z, mix(ST[(i * 3 + j * 7 + L) & 3], 0x6f6a60, L / 10));
      if (d > rr - v && rnd() < .12) { const len = r(.2, .6); put(.05, len, .05, x, y - len / 2, z, 0x6a9a3e); }
    }
  }
  // 草の 上：花（白い 花びらと 黄色い まん中）・ルピナス・草の たば・石の 小片
  const flower = (x, z) => { put(.03, .14, .03, x, .07, z, 0x5f8f3e); for (const [dx, dz] of [[.05, 0], [-.05, 0], [0, .05], [0, -.05]]) put(.05, .03, .05, x + dx, .15, z + dz, 0xffffff); put(.04, .04, .04, x, .16, z, 0xf2c94a); };
  const lupine = (x, z) => { put(.035, .3, .035, x, .15, z, 0x5f8f3e); for (let k = 0; k < 4; k++) put(.08 - k * .012, .07, .08 - k * .012, x, .3 + k * .065, z, [0x7e6cc8, 0x8a78d8, 0x9c8ae0, 0xb4a4ec][k]); };
  for (const [x, z] of [[-1.15, .5], [-1.05, .75], [-.8, .95], [1.05, .85], [1.25, .4], [.6, 1.15], [-1.3, -.2], [1.3, -.4]]) flower(x, z);
  for (const [x, z] of [[-1.15, -.7], [-1, -.95], [-1.3, -.5], [1.1, -.9]]) lupine(x, z);
  for (let i = 0; i < 18; i++) { const a = r(0, 6.28), d = r(.7, 1.45); put(.035, r(.08, .18), .035, Math.cos(a) * d, .06, Math.sin(a) * d, rnd() < .5 ? 0x6a9a3e : 0x9cc65a); }
  for (const [x, z, w] of [[.55, .7, .34], [.15, 1.0, .28], [-.5, .9, .3]]) put(w, .05, w * .8, x, .02, z, 0xcfc9bb);
  return L;
}

export function makeBase3d() {
  const scene = new T.Scene();
  const hemi = new T.HemisphereLight(0xe4eef8, 0x8c8068, 1.2); scene.add(hemi);
  const sun = new T.DirectionalLight(0xffe8c8, 2.6); sun.position.set(-3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -3.2; sc.right = sc.top = 3.2; sc.near = 1; sc.far = 20; sc.updateProjectionMatrix();
  scene.add(sun); scene.add(sun.target);
  const isl = new T.Group(); scene.add(isl); batch(island(), isl);
  const pg = buildPenguin(true); pg.g.scale.setScalar(1.25); isl.add(pg.g);
  const shops = makeShops(scene);
  // ゆっくり 流れる 雲（ふわっと した 板・島の うしろと 下）
  const ct = document.createElement('canvas'); ct.width = ct.height = 128; { const g = ct.getContext('2d');
    for (const [x, y, r] of [[40, 74, 30], [64, 60, 38], [90, 72, 28], [64, 82, 34]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.6, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } }
  const ctex = new T.CanvasTexture(ct); ctex.colorSpace = T.SRGBColorSpace;
  const clouds = [[-3.2, -2.6, -3, 3.2, .05], [2.6, -2.2, -2, 2.6, .08], [0, -3.4, -1, 4, .04], [3.8, 1.6, -6, 2.2, .03], [-4, 2.4, -7, 2.6, .025]].map(([x, y, z, s, v]) => {
    const m = new T.Sprite(new T.SpriteMaterial({ map: ctex, transparent: true, opacity: .85, depthWrite: false })); m.position.set(x, y, z); m.scale.set(s * 1.6, s, 1); m.userData.v = v; scene.add(m); return m;
  });
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60);
  let t = 0, mode = 'pen', bgKey = '', lit = '';
  // 場所ごとの 光（指南書 43）：[空の 色, 地面の 色, 環境光, 主光源の 色, 強さ, 向き]。鍛冶屋は 炉（game/shop3d.js の 点の 光）と 右の 窓からの 涼しい 昼光
  const LIGHT = {
    pen: [0xe4eef8, 0x8c8068, 1.2, 0xffe8c8, 2.6, [-3, 6, 4]],
    smith: [0xcad8e6, 0x6e5444, .8, 0xd8e9f6, 1.7, [3, 6, 3]],
    scholar: [0xf2e8da, 0x7a6252, 1.05, 0xffe6c4, 2.1, [2.5, 6, 4]],
    jeweler: [0xeaeef4, 0x6c6672, 1.05, 0xf6f4f0, 2.2, [-2, 6, 4]],
    master: [0xe8f2fb, 0x8c8068, 1.25, 0xfff0d6, 2.7, [-3, 7, 3]],
  };
  function light(id) {
    if (lit === id) return; lit = id; const L = LIGHT[id] || LIGHT.pen;
    hemi.color.setHex(L[0]); hemi.groundColor.setHex(L[1]); hemi.intensity = L[2]; sun.color.setHex(L[3]); sun.intensity = L[4]; sun.position.set(...L[5]);
  }
  return {
    scene, cam, pg,
    // うしろの 景色（画面の 大きさと ぼかし）
    bg(w, h, level) { const k = w + 'x' + h + level; if (k !== bgKey) { bgKey = k; scene.background = backdrop(w, h, level); } },
    // 画面の 大きさと、置く 所（cy：上からの 点・hh：高さ・cw：はば）・m：'pen' ペンギン／'shop:〇〇' お店／'none'
    view(w, h, cy, hh, cw, m = 'pen') {
      mode = m; const shop = m.startsWith('shop:');
      light(shop ? m.slice(5) : 'pen');
      isl.visible = m === 'pen'; shops.show(shop ? m.slice(5) : null);
      const [W, H, ty, dist, elev] = shop ? [5.2, 3.3, .75, 10, 3.2] : [3.7, 4.1, -.3, 9.5, 3.2];
      const ppu = Math.max(30, Math.min(cw * (shop ? .96 : .88) / W, hh * .98 / H, shop ? 400 : 170));
      cam.position.set(0, ty + elev, dist); cam.lookAt(0, ty, 0);
      cam.left = -w / 2 / ppu; cam.right = w / 2 / ppu; cam.top = cy / ppu; cam.bottom = cam.top - h / ppu; cam.updateProjectionMatrix();
    },
    // pose：'' ふつう／'tired' 冒険の あと（すわって ひとやすみ）／'cheer' 帰還（武器を かかげる）
    upd(dt, gear, pose = '') {
      t += dt;
      for (const c of clouds) { c.visible = mode === 'pen'; c.position.x += c.userData.v * dt; if (c.position.x > 6) c.position.x = -6; }
      if (mode === 'pen') {
        dress(pg, gear);
        // まばたき・首かしげ・持ち直しは game/poses.js。冒険の あとは すわる（tired）／ぴょんと はねて かかげる（cheer）
        pg.g.rotation.y = pose ? -.2 : Math.sin(t * .45) * .55 - .15; posePenguin(pg, { t, dt, hold: !pose, pose: pose === 'tired' ? 'sit' : pose });
        pg.g.position.y = pose === 'tired' ? -.04 : 0;
        isl.position.y = Math.sin(t * .8) * .05;
      } else if (mode.startsWith('shop:')) shops.upd(dt, t);
    },
    react() { shops.react(); },
  };
}
