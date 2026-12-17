// 拠点の うしろの 景色：ボクセルで こまかく 作って、1回だけ 撮って ぼかす（しょーくんの 案・12/15）
// 遠くの 雪山・段々の 崖・浮き島と 滝・遺跡・木・雲の 海。箱は ぜんぶ InstancedMesh 1つ（batch）
// 撮った 絵は 画面の 大きさと ぼかし（soft うっすら／deep しっかり）ごとに おぼえる。ペンギンと 浮き島は べつに くっきり 描く
import { T, batch, makeRnd, mat } from '../engine/core.js';
import { dark, mix } from './noise.js';

let R = null, scene = null, cam = null;
const CACHE = new Map();
const C = {
  rock: 0x8e9cb2, rock2: 0x7a879c, snow: 0xf4f7fb, snow2: 0xdfe6f0, sand: 0xd29a66, sand2: 0xbb8152, sand3: 0xe4b27c,
  grass: 0x86b44e, grass2: 0x6e9e3e, grass3: 0x9cc65a, soil: 0x8a6a48, stone: 0xb8b2a4, stone2: 0x9c978a, moss: 0x6f9a44,
  trunk: 0x6e4e34, leaf: 0x6a9e3e, leaf2: 0x82b44a, leaf3: 0x5a8a36, water: 0x8fd0ec, foam: 0xf2fbff, cloud: 0xffffff, cloud2: 0xf1f5f9,
  lupine: 0x8a78d8, flower: 0xffffff, ruin: 0xa8a49a,
};

function build() {
  const L = [], CL = [], rnd = makeRnd(4242), r = (a, b) => a + rnd() * (b - a), put = (w, h, d, x, y, z, c) => L.push([w, h, d, x, y, z, c]);
  // 遠くの 雪山（段々に 細く・上は 雪・ところどころ 岩）
  const mountain = (cx, cz, H, W, st) => {
    const n = Math.ceil(H / st);
    for (let i = 0; i < n; i++) {
      const t = i / n, hw = W * Math.pow(1 - t, 1.15) + 1.5, y = i * st + st / 2, seg = Math.max(2, Math.round(hw / 5));
      for (let s = 0; s < seg; s++) {
        const x0 = cx - hw + (s + .5) * (2 * hw / seg) + r(-1.5, 1.5), w = 2 * hw / seg + r(1, 3), up = r(-.4, .9) * st;
        const snowy = t > .5 + r(-.08, .1) || (t > .35 && rnd() < .3);
        put(w, st + up, hw * .7 + r(0, 3), x0, y + up / 2, cz + r(-3, 3), snowy ? (rnd() < .8 ? C.snow : C.snow2) : (rnd() < .5 ? C.rock : C.rock2));
      }
    }
  };
  mountain(4, -230, 104, 58, 3.4); mountain(-46, -250, 76, 50, 3.2); mountain(52, -255, 84, 52, 3.2); mountain(-92, -270, 60, 46, 3); mountain(96, -280, 62, 46, 3);
  mountain(-16, -196, 46, 30, 2.6); mountain(28, -200, 40, 26, 2.6);
  // 谷の 平地と 川（雲の 海の あいだに 見える）
  for (let z = -190; z < -60; z += 6) for (let x = -70; x < 70; x += 6) {
    const k = Math.sin(x * .05 + z * .02) * .5 + .5;
    put(6.2, 1, 6.2, x, -14 + Math.sin(x * .1) * .6, z, mix(C.grass2, C.grass3, k * .7));
  }
  for (let z = -190; z < -60; z += 3) { const x = Math.sin(z * .035) * 16 + Math.sin(z * .011) * 10; put(5 - (z + 190) * .01, .6, 3.2, x, -13.2, z, C.water); put(1.2, .65, 3.2, x + 2.2, -13.15, z, C.foam); }
  // 段々の 崖（右がわ・砂岩・上に 草）
  const mesa = (cx, cz, H, W, D) => {
    for (let y = -14, i = 0; y < H; y += 2.2, i++) {
      const s = 1 - Math.max(0, (y - H * .55) / H) * .9, w = W * s + r(-.6, .6), d = D * s;
      put(w, 2.2, d, cx + r(-.4, .4), y + 1.1, cz, i % 3 === 2 ? C.sand2 : i % 3 ? C.sand : C.sand3);
      if (rnd() < .5) put(r(1, 2.4), 2.2, r(1, 2), cx + (rnd() < .5 ? -1 : 1) * w / 2, y + 1.1, cz + r(-d / 3, d / 3), C.sand2);
    }
    put(W * .45, .6, D * .45, cx, H + .3, cz, C.grass2);
  };
  mesa(30, -70, 16, 12, 10); mesa(44, -100, 24, 14, 12); mesa(22, -120, 10, 10, 9); mesa(60, -140, 30, 16, 14); mesa(36, -48, 6, 8, 8);
  // 浮き島（上は 草・下は 土と 石が 細く）と 木・滝
  const tree = (x, y, z, s) => {
    put(.5 * s, 2 * s, .5 * s, x, y + s, z, C.trunk);
    for (let i = 0; i < 9; i++) put(r(1, 1.8) * s, r(.8, 1.4) * s, r(1, 1.8) * s, x + r(-1.1, 1.1) * s, y + 2.3 * s + r(-.3, 1) * s, z + r(-1, 1) * s, [C.leaf, C.leaf2, C.leaf3][i % 3]);
  };
  const island = (cx, cy, cz, Rr, fall) => {
    for (let x = -Rr; x <= Rr; x++) for (let z = -Rr; z <= Rr; z++) {
      const d = Math.hypot(x, z * 1.2); if (d > Rr + .3) continue;
      put(1.02, .7, 1.02, cx + x, cy, cz + z, (x + z) & 1 ? C.grass : C.grass2);
      const depth = (Rr - d) * 1.6 + 1.5 + r(0, 1.5);
      put(1, depth, 1, cx + x, cy - .35 - depth / 2, cz + z, d > Rr - 1.2 ? (rnd() < .5 ? C.stone : C.stone2) : C.soil);
    }
    for (let i = 0; i < Rr; i++) tree(cx + r(-Rr * .6, Rr * .6), cy + .35, cz + r(-Rr * .6, Rr * .4), r(.7, 1.1));
    if (fall) for (let y = cy; y > cy - 26; y -= 1) { put(1.6, 1.05, .5, cx + fall, y, cz + Rr * .9, rnd() < .3 ? C.foam : C.water); put(.6, 1.05, .52, cx + fall + .4, y, cz + Rr * .9 + .02, C.foam); }
  };
  island(-8, 4, -78, 6, 1); island(10, 9, -110, 5, -1); island(-30, 2, -100, 7, 0); island(-4, 13, -150, 5, 2); island(18, -1, -62, 4, 0);
  // 遺跡の 城（遠い 島の 上）
  for (const [x, h] of [[-12, 7], [-9, 5], [-6, 8], [-3, 4], [0, 6]]) {
    put(1.6, h, 1.6, -4 + x * .6, 13.5 + h / 2, -152, C.ruin);
    for (let k = -1; k <= 1; k += 2) put(.5, .6, .5, -4 + x * .6 + k * .5, 13.5 + h + .3, -152, C.ruin);
  }
  put(6, 2, 1.2, -7, 14.5, -151, dark(C.ruin, .9));
  // 左の 大きな 木（手前の 浮き島の 上）と 石の アーチ・ルピナス
  for (let x = -26; x <= -10; x++) for (let z = -26; z <= -14; z++) {
    if (Math.hypot((x + 18) / 8, (z + 20) / 6) > 1) continue;
    put(1.02, .8, 1.02, x, -2, z, (x * 7 + z * 3) % 3 ? C.grass : C.grass3);
    put(1, 5, 1, x, -4.9, z, rnd() < .6 ? C.stone : C.stone2);
  }
  for (let y = -1.6; y < 12; y += 1) { const k = Math.max(0, 1 - (y + 1.6) / 10); put(2.4 + k * 1.6, 1, 2.4 + k * 1.2, -20 + Math.sin(y * .5) * .4, y + .5, -22, y % 2 ? C.trunk : dark(C.trunk, .88)); }
  for (const [x, y, w] of [[-17, 11, 6], [-13, 9.5, 4]]) put(w, 1, 1, x, y, -22, C.trunk);
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()); put(r(1.4, 2.6), r(1.2, 2), r(1.4, 2.6), -18 + Math.cos(a) * d * 10, 14 + Math.sin(a) * d * 5 + r(-1, 2), -22 + r(-4, 4), [C.leaf, C.leaf2, C.leaf3, C.grass3][i % 4]); }
  for (const x of [-15, -10]) { for (let y = -1.6; y < 5; y += 1) put(1.4, 1, 1.4, x, y + .5, -17, (y | 0) % 2 ? C.stone : C.stone2); put(1.2, .6, 1.3, x + .1, 2.5 + rnd(), -16.9, C.moss); }
  for (let x = -15; x <= -10; x++) put(1.02, 1, 1.4, x, 5.9 - Math.abs(x + 12.5) * .18, -17, x & 1 ? C.stone : C.stone2);
  for (let i = 0; i < 14; i++) { const x = r(-25, -12), z = r(-18, -14); put(.3, r(1, 1.8), .3, x, -.8, z, C.lupine); put(.2, .6, .2, x, -1.4, z, C.grass2); }
  for (let i = 0; i < 20; i++) put(.5, .3, .5, r(-25, -11), -1.5, r(-24, -15), rnd() < .5 ? C.flower : 0xffe27a);
  // 雲（空の 雲と、下の 雲の 海）
  const puff = (x, y, z, s, n) => { for (let i = 0; i < n; i++) CL.push([r(2, 4) * s, r(1.2, 2.2) * s, r(2, 3) * s, x + r(-2.5, 2.5) * s, y + r(-.6, .9) * s, z + r(-1.5, 1.5) * s, rnd() < .7 ? C.cloud : C.cloud2]); };
  puff(-40, 46, -180, 3, 14); puff(34, 52, -200, 3.4, 16); puff(-6, 62, -210, 2.6, 10); puff(64, 36, -170, 2.4, 10); puff(-66, 30, -160, 2.4, 10);
  for (let i = 0; i < 70; i++) puff(r(-80, 80), r(-17, -12), r(-150, -20), r(1.6, 3), 6);
  for (let i = 0; i < 40; i++) puff(r(-40, 40), r(-15, -11), r(-20, 12), r(1.2, 2.2), 7);
  return [L, CL];
}

// 奥行きの 層（37）：遠景 far（山・谷・遠い 雲）・中景 mid（浮き島・崖・遺跡）・近景 near（左の 大木と 石の 門・手前の 雲）
const layerOf = z => z < -150 ? 0 : z < -45 ? 1 : 2;
const LAYERS = [];
function init() {
  R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });   // すけない 絵だけ（すけた 層を 重ねると iPad で 色の ちりが 出た）
  R.debug.checkShaderErrors = false;   // シェーダーの 記録を 毎回 読まない（つまりを へらす）
  R.setPixelRatio(1);
  scene = new T.Scene();
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256; const g = sky.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256);
  l.addColorStop(0, '#4f8fcf'); l.addColorStop(.42, '#8fc0e6'); l.addColorStop(.62, '#d4e6f2'); l.addColorStop(1, '#eef4f8'); g.fillStyle = l; g.fillRect(0, 0, 2, 256);
  const t = new T.CanvasTexture(sky); t.colorSpace = T.SRGBColorSpace; scene.userData.sky = t;
  scene.fog = new T.Fog(0xc2d9eb, 70, 430);   // 遠いほど 青白く かすむ（大気遠近）
  scene.add(new T.HemisphereLight(0xeef4fb, 0xb8b0a0, 1.5));
  const sun = new T.DirectionalLight(0xffe6c4, 2.2); sun.position.set(-60, 90, 140); scene.add(sun);
  const [L, CL] = build(), cmat = mat(0xffffff, { roughness: 1, emissive: 0x8492a6 });   // 雲は 白く ふわっと（自分で 少し 光る）
  for (let k = 0; k < 3; k++) {
    const grp = new T.Group(); scene.add(grp);
    const im = batch(L.filter(b => layerOf(b[5]) === k), grp); im.castShadow = im.receiveShadow = false;
    const cm = batch(CL.filter(b => layerOf(b[5]) === k), grp); cm.material = cmat; cm.castShadow = cm.receiveShadow = false;
    LAYERS.push(grp);
  }
  cam = new T.PerspectiveCamera(60, 1, .5, 600);
}

// ぼかして 描く：自分で 箱ぼかしを 3回（どの ブラウザでも 同じ 見た目・canvas の filter は 使わない）
function boxBlur(d, w, h, r, t, acc) {
  const n = r * 2 + 1, W = w * 4, last = w - 1, bottom = h - 1;
  // 横：行ごとに（はしは はしの 色を のばす）
  for (let j = 0; j < h; j++) {
    const row = j * W;
    for (let c = 0; c < 3; c++) {
      const o = row + c; let acc = 0;
      for (let k = -r; k <= r; k++) acc += d[o + Math.min(last, Math.max(0, k)) * 4];
      for (let i = 0; i < w; i++) { t[o + i * 4] = acc / n; acc += d[o + Math.min(last, i + r + 1) * 4] - d[o + Math.max(0, i - r) * 4]; }
    }
  }
  // たて：列ごとの 合計を 持って、行の 順に 進む（たてに とぶと おそい。起動の ときに 100万点を 3回 通る）
  acc.fill(0);
  for (let k = -r; k <= r; k++) { const row = Math.min(bottom, Math.max(0, k)) * W; for (let x = 0; x < W; x++) acc[x] += t[row + x]; }
  for (let i = 0; i < h; i++) {
    const row = i * W, add = Math.min(bottom, i + r + 1) * W, sub = Math.max(0, i - r) * W;
    for (let x = 0; x < W; x += 4) {
      d[row + x] = acc[x] / n; d[row + x + 1] = acc[x + 1] / n; d[row + x + 2] = acc[x + 2] / n; d[row + x + 3] = 255;
      acc[x] += t[add + x] - t[sub + x]; acc[x + 1] += t[add + x + 1] - t[sub + x + 1]; acc[x + 2] += t[add + x + 2] - t[sub + x + 2];
    }
  }
}
function blurDraw(o, src, bw, bh, px, scratch) {
  o.drawImage(src, 0, 0, bw, bh);
  const r = Math.round(px); if (r < 1) return;
  const im = o.getImageData(0, 0, bw, bh);
  for (let k = 0; k < 3; k++) boxBlur(im.data, bw, bh, r, scratch.rgb, scratch.acc);
  o.putImageData(im, 0, 0);
}

// 朝の 大きい 絵の うっすら ぼかし：半分に ちぢめて 戻す（点を 読み出さない・100万点の 箱ぼかしを しない）
let HALF = null;
function softDraw(o, src, bw, bh) {
  const hw = Math.ceil(bw / 2), hh = Math.ceil(bh / 2);
  if (!HALF) HALF = document.createElement('canvas');
  HALF.width = hw; HALF.height = hh;
  HALF.getContext('2d').drawImage(src, 0, 0, hw, hh);
  o.drawImage(HALF, 0, 0, hw, hh, 0, 0, bw, bh);
  HALF.width = HALF.height = 1;
}

// 景色を 撮って ぼかした 絵（w・h は 画面の 点）
// level：soft（ホーム・出撃：遠くほど ぼける 被写界深度）／deep（装備・お店：しっかり ぼかす）／dusk（成績：夕方の 色）
const BLUR = { morning:[1,0,0], soft: [2, 1, 0], deep: [3, 3, 4] };
export function backdrop(w, h, level) {
  w = Math.max(64, Math.round(w)); h = Math.max(64, Math.round(h));
  const key = w + 'x' + h + level;
  if (CACHE.has(key)) {
    const hit = CACHE.get(key);
    CACHE.delete(key); CACHE.set(key, hit);
    return hit;
  }
  // 夕景は通常の遠景と同じ構図・ぼかし。別のキャンバスで色だけを重ねる。
  if (level === 'dusk') {
    const src = backdrop(w, h, 'soft').image;
    const out = document.createElement('canvas'); out.width = src.width; out.height = src.height;
    const o = out.getContext('2d');
    o.drawImage(src, 0, 0);
    dusk(o, out.height);
    return remember(key, out);
  }
  if (!R) init();
  const morning=level==='morning'; const sc = morning?Math.min(1.8,1450/h):.5, bw = Math.round(w * sc), bh = Math.round(h * sc), asp = bw / bh;
  if (R.domElement.width !== bw || R.domElement.height !== bh) R.setSize(bw, bh, false);
  cam.aspect = asp; cam.fov = Math.min(68, Math.max(38, 2 * Math.atan(Math.tan(17 * Math.PI / 180) / asp) * 180 / Math.PI)); cam.updateProjectionMatrix();
  cam.position.set(-2, 10, 30); cam.lookAt(0, morning?-14:-2, -90);
  scene.fog.near=morning?25:70; scene.fog.far=morning?370:430;
  scene.fog.color.setHex(morning?0x95c4fa:0xc2d9eb);
  LAYERS[2].position.x=morning?-14:0;
  LAYERS[1].position.y=morning?10:0;
  LAYERS[0].scale.y=morning?.56:1;
  LAYERS[0].position.x=morning?18:0;
  const out = document.createElement('canvas'); out.width = bw; out.height = bh; const o = out.getContext('2d');
  // 遠い 層から 順に 撮る：前の 層を ぼかした 絵を うしろに して 次の 層を 重ね、また ぼかす（遠い 層ほど 何度も ぼける）
  // ぼかさない 層は 次の 層と いっしょに 1回で 撮る（朝は 遠景 → 中景＋近景 の 2回）
  const px = BLUR[level]; let scratch = null;
  const back = new T.CanvasTexture(out); back.colorSpace = T.SRGBColorSpace;
  try {
    for (let k = 0; k < 3; k++) {
      let e = k; while (e < 2 && px[e] === 0) e++;
      LAYERS.forEach((g, j) => { g.visible = j >= k && j <= e; });
      scene.background = k ? back : scene.userData.sky;
      if (k) back.needsUpdate = true;
      R.render(scene, cam);
      if (morning && px[e] === 1) softDraw(o, R.domElement, bw, bh);
      else {
        if (px[e] >= 1 && !scratch) scratch = { rgb: new Uint8ClampedArray(bw * bh * 4), acc: new Int32Array(bw * 4) };   // 作業の 入れ物は 全層で 1つ
        blurDraw(o, R.domElement, bw, bh, px[e], scratch);
      }
      k = e;
    }
  } finally {
    scene.background = scene.userData.sky;
    back.dispose();
  }
  if (morning) R.setSize(4, 4, false);   // 朝の 絵は 大きい（約 100万点）：撮りおわったら 描く 面を 手放す
  if (level === 'deep') { o.fillStyle = 'rgba(28,36,50,.2)'; o.fillRect(0, 0, bw, bh); }
  if(morning){
    const wash=o.createLinearGradient(0,0,0,bh);
    wash.addColorStop(0,'rgba(16,71,183,.45)');wash.addColorStop(.32,'rgba(87,162,254,0)');
    wash.addColorStop(.58,'rgba(105,152,206,.09)');wash.addColorStop(1,'rgba(28,69,119,.8)');
    o.fillStyle=wash;o.fillRect(0,0,bw,bh);
  }
  return remember(key, out);
}

function dusk(o, bh) {
  const bw = o.canvas.width;
  const gr = o.createLinearGradient(0, 0, 0, bh); gr.addColorStop(0, 'rgba(80,70,150,.26)'); gr.addColorStop(.45, 'rgba(255,140,100,.16)'); gr.addColorStop(1, 'rgba(255,190,120,.06)');
  o.globalCompositeOperation = 'multiply'; o.fillStyle = 'rgb(255,228,204)'; o.fillRect(0, 0, bw, bh); o.globalCompositeOperation = 'source-over'; o.fillStyle = gr; o.fillRect(0, 0, bw, bh);
}

function remember(key, out) {
  const tex = new T.CanvasTexture(out); tex.colorSpace = T.SRGBColorSpace;
  if (CACHE.size > 6) { const k0 = CACHE.keys().next().value; CACHE.get(k0).dispose(); CACHE.delete(k0); }
  CACHE.set(key, tex); return tex;
}
