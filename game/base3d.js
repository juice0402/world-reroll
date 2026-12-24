import { rewardChest } from './rewardChest.js';
import { makeVisit } from './pairIsland.js';
import { resultProps } from './crownResult.js';
import { atHome } from './gesture.js';
import { islandEntrance } from './uiMotion.js';
import {garden,settle} from './garden.js';
// 拠点の 3D：うしろは ボクセルの 景色を ぼかした 絵（backdrop.js）・まえに 浮き島と ペンギン（くっきり）・お店の 舞台（shop3d.js）
// 同じ レンダラーで べつの 場面を 描く。見る 所は base.js の stageRect（画面の どこに 置くか）
import { T, bx, batch, makeRnd } from '../engine/core.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';
import { ctx } from './state.js';
import { backdrop, prepareBackdrop, stopBackdrop } from './backdrop.js';
import { makeShops } from './shop3d.js';
import { SHOP_LOOK } from './data/shops.js';
import { mix } from './noise.js';

// 浮き島（設定画 04）：草の 上・ふちは 石レンガ（ずれて 積む・四角い 渦の 刻印）・たれる つた・花と ルピナス・下は 細く なる 石
export function island() {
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
        const y = -.14 - .18 * k - .09 + (((i * 2 + j * 3) % 7 + 7) % 7) * .0025, c = ST[(i * 3 + j * 5 + k) & 3];   // となりの レンガと 上下の 面を そろえない（ちらつかない）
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
  return settle(L);   // たまたま 同じ 面に そろった 箱を はなす（ちらつかない）
}

export function makeBase3d() {
  const scene = new T.Scene();
  const hemi = new T.HemisphereLight(0xe4eef8, 0x8c8068, 1.2); scene.add(hemi);
  const sun = new T.DirectionalLight(0xffe8c8, 2.6); sun.position.set(-3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -3.2; sc.right = sc.top = 3.2; sc.near = 1; sc.far = 20; sc.updateProjectionMatrix();
  scene.add(sun); scene.add(sun.target);
  let sunY = 6; const isl = new T.Group(); scene.add(isl); batch(island(), isl);
  const pg = buildPenguin(true); pg.g.scale.setScalar(1.25); isl.add(pg.g);
  const props=resultProps(pg);
  let treasure;
  const visit=makeVisit(isl,pg); let pixels=0, roomEl;
  const shops = makeShops(scene);
  const gardenFrame = garden(isl);
  let generation = 0, lastPage = '';
  function planBackground(w, h, page, level) {
    const id = generation;
    let upload;
    const schedule = () => requestAnimationFrame(() => {
      if (id !== generation) return;
      if (window.requestIdleCallback) window.requestIdleCallback(next);
      else setTimeout(next, 0);
    });
    function next(deadline) {
      if (id !== generation) return;
      const el = ctx.stageEl;
      if (document.hidden || ctx.mode !== 'base' ||
          el.clientWidth !== w || el.clientHeight !== h) {
        stopBackdrop();
        return;
      }
      // 先にボタンが押されたら、次の bg が途中の絵を引き継ぐ。
      if (document.getElementById('base').dataset.p !== page) return;
      if (deadline && deadline.timeRemaining() <= 0) return schedule();
      if (upload) {
        ctx.stage.renderer.initTexture(upload);
        return;
      }
      const part = prepareBackdrop(w, h, level);
      if (part.done && !part.value) return; // すでに保存済み
      upload = part.value; // 転送も生成と別のこまへ
      schedule();
    }
    schedule();
  }
  let active = false;   // ホームの ときだけ 朝の 島（石門・木・花・光の 粒・朝の 光と 遠景・指南書 45）
  // 雲：丸い かたまりを いくつか 重ねて 箱に する（上も 下も 段々・奥行き 5れつ）。不透明な 箱を まとめて 描く（すきとおった 板を 重ねない＝虹色や ちらつきを さける）
  // 光は 当てないので、上の 面は 白・胴は うすい 青白・下は 青灰と 色で 立体に 見せる
  const cloudMat=new T.MeshBasicMaterial({color:0xffffff});
  const clouds=[[-1.9,-2.55,-3.3,.92,.037],[1.65,-3.03,-4.55,1.24,.054],[-4.4,-3.63,-5.8,1.5,.043]].map(([x,y,z,size,v],n)=>{
    const rnd=makeRnd(31+n*17),r=(a,b)=>a+rnd()*(b-a),c=.15,q=u=>Math.round(u/.075)*.075,pieces=[];
    const puffs=[[-.62,.02,0,.5,.24,.3],[-.12,.13,-.04,.52,.36,.36],[.42,.06,.03,.5,.28,.32],[.86,-.02,0,.36,.17,.24]].map(([px,py,pz,rx,ry,rz])=>[px+r(-.1,.1),py+r(-.04,.04),pz+r(-.05,.05),rx*r(.88,1.14),ry*r(.85,1.2),rz]);
    for(let i=-9;i<=9;i++)for(let k=-2;k<=2;k++){
      const cx=i*c,cz=k*c;let top=-9,bot=9;
      for(const [px,py,pz,rx,ry,rz] of puffs){const d=1-((cx-px)/rx)**2-((cz-pz)/rz)**2;if(d<=0)continue;const h=ry*Math.sqrt(d);top=Math.max(top,py+h);bot=Math.min(bot,py-h*.5);}
      top=q(top);bot=q(bot);if(top-bot<.15)continue;
      pieces.push([c,.075,c,cx,top-.0375,cz,0xffffff],[c,top-bot-.15,c,cx,(top+bot)/2,cz,k>0?0xe6eefa:0xeef4fc],[c,.075,c,cx,bot+.0375,cz,0xcbdbf0]);
    }
    const m=batch(pieces.filter(b=>b[1]>.001),scene);
    m.material=cloudMat; m.castShadow=m.receiveShadow=false;
    m.position.set(x,y,z);m.scale.setScalar(size);m.userData.v=v;return m;
  });
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60);
  let t = 0, mode = 'pen', bgKey = '', lit = '';
  // 場所ごとの 光（指南書 43）：[空の 色, 地面の 色, 環境光, 主光源の 色, 強さ, 向き]。鍛冶屋は 炉（game/forge.js の 点の 光）と 右の 窓からの 涼しい 昼光
  const LIGHT = {
    morning: [0xf1f6ff, 0xb6a5aa, 1.73, 0xffebbd, 3.0, [4, 5, 2.6]],
    pen: [0xe4eef8, 0x8c8068, 1.2, 0xffe8c8, 2.6, [-3, 6, 4]],
    smith: [0xfff5ee, 0xb48f88, 1.55, 0xd7ecff, 2.05, [3, 4, 3]],
    scholar: [0xfff3e4, 0x9a7b66, 1.35, 0xffe4b8, 2.3, [4, 4.6, 1.2]],   // 右の 窓から 朝日（study.js）
    jeweler: [0xf2f4f8, 0x7a7680, 1.5, 0xffffff, 2.4, [-3, 5, 5]],   // 左手前の 入口から 白い 昼の 光（gemshop.js）
    master: [0xe8f2fb, 0x9a8a68, 1.4, 0xfff0d6, 2.7, [-3, 7, 3]],   // 左上からの 朝日（dojo.js）
  };
  function light(id) {
    if (lit === id) return; lit = id; const L = LIGHT[id] || LIGHT.pen;
    hemi.color.setHex(L[0]); hemi.groundColor.setHex(L[1]); hemi.intensity = L[2]; sun.color.setHex(L[3]); sun.intensity = L[4]; sun.position.set(...L[5]); sunY = L[5][1];
  }
  return {
    scene, cam, pg,
    // うしろの 景色（画面の 大きさと ぼかし）
    bg(w, h, level) {
      const page = document.getElementById('base').dataset.p;
      active = page === 'home';
      if (active) level = 'morning';
      const k = w + 'x' + h + level;
      if (k === bgKey && page === lastPage) return;
      generation++;
      if (k !== bgKey) scene.background = backdrop(w, h, level);
      else stopBackdrop();
      bgKey = k; lastPage = page;
      if (active) planBackground(w, h, page, 'soft');
      // 初回装備から直接出撃すると、帰還時に初めて朝の島を見る。
      if (page === 'res') planBackground(w, h, page, 'morning');
    },
    // 画面の 大きさと、置く 所（cy：上からの 点・hh：高さ・cw：はば）・m：'pen' ペンギン／'shop:〇〇' お店／'none'
    view(w, h, cy, hh, cw, m = 'pen') {
      mode = m; const shop = m.startsWith('shop:');
      if (active) { const wide = w > h * 1.1; cy = h * (wide ? .63 : .59); hh = h * (wide ? .64 : .75); cw = Math.min(w, h * .62) * 1.29; }   // 朝の 島は 少し 下・大きく（横長は 木が ロゴに かからない 大きさ）
      const settle = active ? islandEntrance() : 0;
      cy += h * .054 * settle;
      hh *= 1 - .12 * settle; cw *= 1 - .12 * settle;
      pg.g.scale.setScalar(active?1.19:1.25);
      sun.shadow.normalBias=active?.009:.03;
      light(active?'morning':shop ? m.slice(5) : 'pen');
      isl.visible = m === 'pen'; shops.show(shop ? m.slice(5) : null);
      const [W, H, ty, dist, elev] = shop && SHOP_LOOK[m.slice(5)].stage ?   // 45 の 朝の 舞台は どれも 鍛冶屋と 同じ わく（data/shops.js）
        [5.08, 3.47, 1.03, 10, 2.75] : shop ? [5.2, 3.3, .75, 10, 3.2] : [3.7, 4.1, -.3, 9.5, active?2.55:3.2];
      // 小さい画面でも頭上の称号とヘッダーの間を空ける。
      roomEl=m==='pen' && !active && document.getElementById('st3d');
      if (roomEl?.dataset?.room) hh=Math.min(hh,Math.max(120,(hh*.56-44)*2));
      const ppu = Math.max(30, Math.min(cw * (shop ? .96 : .88) / W, hh * .98 / H, shop ? 400 : 170));
      pixels=ppu;
      cam.position.set(-.75 * settle, ty + elev + .6 * settle, dist); cam.lookAt(0, ty, 0);
      cam.left = -w / 2 / ppu; cam.right = w / 2 / ppu; cam.top = cy / ppu; cam.bottom = cam.top - h / ppu; cam.updateProjectionMatrix();
    },
    // pose：'' ふつう／'tired' 冒険の あと（すわって ひとやすみ）／'cheer' 帰還（武器を かかげる）
    upd(dt, gear, pose = '') {
      t += dt; gardenFrame(active, t);
      for (const c of clouds) { c.visible = mode === 'pen'; c.position.x += c.userData.v * dt; if (c.position.x > 6) c.position.x = -6; }
      const loot=mode==='pen' && pose==='reward';
      if (loot) treasure ||= rewardChest(isl);
      treasure?.(loot,dt); pg.g.visible=!loot;
      if (loot) {isl.position.y=0;return;}
      if (mode === 'pen') {
        dress(pg, gear);
        // まばたき・首かしげ・持ち直しは game/poses.js。冒険の あとは すわる（tired）／ぴょんと はねて かかげる（cheer）
        pg.g.rotation.y = active ? -.39+.14*Math.sin(t*.6) : pose ? -.2 : Math.sin(t * .45) * .55 - .15; posePenguin(pg, { t, dt, hold: !pose, pose: pose === 'tired' ? 'sit' : pose });
        props(pose,gear,dt);
        if (active) atHome(pg,dt); else pg.homeTime=pg.reply=0;
        pg.g.position.y = pose === 'tired' ? -.04 : 0;
        isl.position.y = Math.sin(t * .8) * .05;
        visit(dt,t,pixels,roomEl);
        sun.position.y = sunY + isl.position.y; sun.target.position.y = isl.position.y;   // 光も 島と いっしょに 上下（影の 目が 島の 上で ずれない＝つたや 草の 影が ちらつかない）
      } else if (mode.startsWith('shop:')) shops.upd(dt, t);
    },
    greet() {
      if (!active || pg.reply>0) return false;
      pg.reply=1; return true;
    },
    react() { shops.react(); }, turn() { shops.turn(); },
  };
}
