// 拠点の 見本：小さな 浮き島に 装備を つけた ペンギン（同じ レンダラーで べつの 場面を 描く）
import { T, bx } from '../engine/core.js';
import { buildPenguin, dress } from './penguin.js';

export function makeBase3d(bg) {
  const scene = new T.Scene(); scene.background = bg;
  scene.add(new T.HemisphereLight(0xdde8f3, 0x8c8068, 1.15));
  const sun = new T.DirectionalLight(0xffe8c8, 2.6); sun.position.set(-3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -3; sc.right = sc.top = 3; sc.near = 1; sc.far = 20; sc.updateProjectionMatrix();
  scene.add(sun); scene.add(sun.target);
  // 浮き島（草の 上・土・下に 少し 細く）
  const isl = new T.Group(); scene.add(isl);
  const R = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];   // 3×3 の 小さな 島
  R.forEach(([x, z], i) => {
    bx(isl, 1, .3, 1, x, -.15, z, i % 2 ? 0x86a95a : 0x7ea052, null, true);
    bx(isl, .96, .6, .96, x, -.6, z, 0x8a6a48, null, false);
    if (Math.abs(x) + Math.abs(z) < 2) bx(isl, .8, .5, .8, x * .8, -1.1, z * .8, 0x7a5c3e, null, false);
  });
  bx(isl, .1, .3, .1, -1.2, .15, .5, 0x6d9a45, null, true); bx(isl, .1, .22, .1, -1.1, .11, .62, 0x7aa84e, null, true);
  bx(isl, .2, .1, .2, 1.1, .05, -.6, 0xf2d36a, null, true); bx(isl, .1, .24, .1, 1.1, .12, -.6, 0x5f8f3e, null, false);
  isl.scale.setScalar(.5);
  const pg = buildPenguin(true); pg.g.scale.setScalar(1.25); scene.add(pg.g);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60); cam.position.set(0, 3.6, 9.5); cam.lookAt(0, .8, 0);
  let t = 0;
  return {
    scene, cam,
    // 画面の 大きさと、ペンギンを 置きたい 画面の 点（cy：上からの 点・hh：その 高さ）
    view(w, h, cy, hh, cw = w * .5) {   // 正射影：ペンギンが 画面で 大きく（hh の 4わり・まん中の はば cw に おさまる）、見る 点が 画面の cy に
      const ppu = Math.max(40, Math.min(hh * .42 / 1.7, cw / 1.12, 150));
      cam.left = -w / 2 / ppu; cam.right = w / 2 / ppu; cam.top = cy / ppu; cam.bottom = cam.top - h / ppu; cam.updateProjectionMatrix();
    },
    upd(dt, gear, show = true) {
      t += dt; dress(pg, gear); pg.g.visible = isl.visible = show;
      pg.g.rotation.y = Math.sin(t * .45) * .7; pg.body.position.y = Math.abs(Math.sin(t * 2)) * .03;
      pg.fl.rotation.set(0, 0, -.25 - Math.max(0, Math.sin(t * 2.2)) * .15); pg.fr.rotation.set(-1.25 + Math.max(0, Math.sin(t * 2.2 + 1)) * .12, 0, .22);   // 武器を 前へ（地面に ささらない）
      isl.position.y = Math.sin(t * .8) * .04; pg.g.position.y = isl.position.y;
    },
  };
}
