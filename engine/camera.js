// ボクセルエンジン：カメラ（角度は固定。「1画面に全部」と「キャラについてすべる」）
import { T } from './core.js';

const v3 = new T.Vector3(), ndc = new T.Vector2(), ray = new T.Raycaster();
ray.layers.enableAll();   // まとめ描きの 箱は 描く カメラから 外してある（voxbatch.js の HIDE_LAYER）が、タップは 当てる
const ground = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();

export function createCamera(cam) {
  const C = { cam, yaw: 0, s: 40, cx: 0, cy: 0, v: { w: 1, h: 1, top: 0, ah: 1, acy: .5 }, bd: { x0: -1, x1: 1, y0: -1, y1: 1 } };

  // 横の角度・高さの角度（度）
  C.setAngles = (yawDeg, elDeg) => {
    C.yaw = yawDeg * Math.PI / 180; const el = elDeg * Math.PI / 180;
    cam.position.set(Math.sin(C.yaw) * Math.cos(el) * 60, Math.sin(el) * 60, Math.cos(C.yaw) * Math.cos(el) * 60);
    cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  };

  // 画面の大きさと、上（表示）・下（ヒント）でかくれる高さ
  C.setView = (w, h, top, bot) => { const ah = Math.max(120, h - top - bot); C.v = { w, h, top, ah, acy: top + ah / 2 }; };

  // 映してよい世界の四角（x0..x1・z0..z1）
  C.setBounds = (x0, x1, z0, z1, y0 = -.9, y1 = 1.3) => {
    cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse;
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const X of [x0, x1]) for (const Z of [z0, z1]) for (const Y of [y0, y1]) {
      v3.set(X, Y, Z).applyMatrix4(inv);
      a = Math.min(a, v3.x); b = Math.max(b, v3.x); c = Math.min(c, v3.y); d = Math.max(d, v3.y);
    }
    C.bd = { x0: a, x1: b, y0: c, y1: d };
  };

  C.frust = (cx, cy) => {
    const s = C.s, v = C.v;
    cam.left = cx - v.w / 2 / s; cam.right = cx + v.w / 2 / s;
    cam.top = cy + v.acy / s; cam.bottom = cam.top - v.h / s;
    cam.updateProjectionMatrix();
  };

  // 1画面に全部
  C.fit = (pad = 20) => {
    const b = C.bd; C.s = Math.min((C.v.w - pad) / (b.x1 - b.x0), C.v.ah / (b.y1 - b.y0));
    C.frust((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
  };

  // すべるときの大きさ（横に何マス・縦に最低何マス）
  C.zoomTiles = (across, tall) => { C.s = Math.min(C.v.w / across, C.v.h / tall); };

  // いまのまん中で映す。世界の四角の外は映しすぎない
  C.apply = () => {
    const s = C.s, v = C.v, bd = C.bd, hw = v.w / 2 / s, hh = v.ah / 2 / s, m = .3;
    const cl = (q, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, q));
    C.cx = cl(C.cx, bd.x0 + hw - m, bd.x1 - hw + m); C.cy = cl(C.cy, bd.y0 + hh - m, bd.y1 - hh + m);
    C.frust(C.cx, C.cy);
  };

  // pos についていく（k=1 ですぐ合わせる）
  C.free = false;
  C.follow = (pos, k) => {
    v3.copy(pos).applyMatrix4(cam.matrixWorldInverse);
    C.cx += (v3.x - C.cx) * k; C.cy += (v3.y - C.cy) * k; C.apply();
  };

  // 指でずらす（画面の点の数）。ずらしたあとは free（ついていかない）
  C.pan = (dx, dy) => { C.cx -= dx / C.s; C.cy += dy / C.s; C.free = true; C.apply(); };

  // pos が画面のはしに近づいたときだけ、少しずらす（まん中には戻さない）。
  // mx・my：はしから何わりの所で ずらしはじめるか。画面の外にいるとき（指で見わたしているとき）は何もしない
  C.keep = (pos, mx, my, k) => {
    const v = C.v, [sx, sy] = C.project(pos), y0 = v.top, y1 = v.top + v.ah;
    if (sx < 0 || sx > v.w || sy < y0 || sy > y1) return;
    const xl = v.w * mx, xr = v.w * (1 - mx), yt = y0 + v.ah * my, yb = y1 - v.ah * my;
    const dx = sx < xl ? sx - xl : sx > xr ? sx - xr : 0, dy = sy < yt ? sy - yt : sy > yb ? sy - yb : 0;
    if (dx || dy) { const f = C.free; C.pan(-dx * k, -dy * k); C.free = f; }
  };

  // 2本指で大きく・小さく（横に minAcross〜maxAcross マス）
  C.zoomBy = (r, minAcross = 5, maxAcross = 16) => {
    const w = C.v.w; C.s = Math.max(w / maxAcross, Math.min(w / minAcross, C.s * r)); C.apply();
  };

  // 画面の向き（右・下）を世界の向き（x・z）に
  C.screenToWorldDir = (sx, sy) => {
    const c = Math.cos(C.yaw), s = Math.sin(C.yaw);
    return [sx * c + sy * s, -sx * s + sy * c];
  };

  // 世界の点 → 画面の点
  C.project = p => { v3.copy(p).project(cam); return [(v3.x + 1) / 2 * C.v.w, (1 - v3.y) / 2 * C.v.h]; };

  // タップした物（userData.pick）か、地面の点
  C.pick = (dom, objs, cx, cy) => {
    const r = dom.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    for (const h of ray.intersectObjects(objs, true)) {
      let o = h.object; while (o && !o.userData.pick) o = o.parent;
      if (o) return o.userData.pick;
    }
    if (ray.ray.intersectPlane(ground, hit)) return { kind: 'ground', x: hit.x, z: hit.z };
    return null;
  };

  return C;
}
