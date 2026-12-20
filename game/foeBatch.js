// 通常敵は種類が違っても同じ箱・材質・影。全種を1回の描画にまとめる。
// 弾・関節つきの大型は材質や動かし方が違うので別に描く。
import { T, BOX } from '../engine/core.js';
import { FOES, FOE_IDS, foeFrames } from './data/foes.js';
import { foeParts } from './foelook.js';

const models = new Map();
const largest = Math.max(...FOE_IDS.filter(k => !FOES[k].boss)
  .flatMap(k => foeFrames(FOES[k]).map(f => f.length)));

// 元の部品順と重なりを保つ。表示する部品と色は初登場時に一度だけ解決。
function model(d) {
  const parts = foeParts(d);
  const frames = foeFrames(d).map((_,i) => parts.filter(b => b[7] == null || (b[7] >> i & 1)));
  const palettes = new WeakMap();
  const colors = new Map();
  function color(h) {
    if (!colors.has(h)) colors.set(h, new T.Color(h));
    return colors.get(h);
  }
  const m = { frames, palette(pal) {
    if (!palettes.has(pal)) palettes.set(pal, frames.map(frame => frame.map(b =>
      color(typeof b[6] === 'string' ? pal[b[6]] ?? 0xff00ff : b[6]))));
    return palettes.get(pal);
  }};
  models.set(d,m);
  return m;
}

export function makeFoeBatch(scene, cap) {
  const mat = new T.MeshStandardMaterial({ roughness:.8 });
  const p = new T.Vector3(), s = new T.Vector3(), q = new T.Quaternion();
  const eu = new T.Euler(0,0,0,'YXZ'), base = new T.Matrix4();
  const white = new T.Color(1,1,1), tmp = new T.Color();
  let im, used = 0;
  function begin(count) {
    used = 0;
    if (!count || (im && count * largest <= im.instanceMatrix.count)) return;
    // ホームでは確保しない。強制召喚で通常上限を超えた場合だけ拡張する。
    const size = Math.max(count * largest, im ? im.instanceMatrix.count * 2 : cap * largest);
    if (im) { scene.remove(im); im.dispose(); }
    im = new T.InstancedMesh(BOX,mat,size);
    im.renderOrder = 2;   // 宝箱も拾い物と同じく、縁のあとに本体を描く
    im.castShadow = true;
    im.frustumCulled = false;
    im.setColorAt(0,white);
    scene.add(im);
  }
  function put(d,x,y,z,ry,sx,sy,pal,fl,rx,rz,fr) {
    const m = models.get(d) || model(d);
    const parts = m.frames[fr], colors = m.palette(pal)[fr];
    eu.set(rx,ry,rz);
    base.compose(p.set(x,y,z),q.setFromEuler(eu),s.set(sx,sy,sx));
    const a = base.elements, out = im.instanceMatrix.array;
    // 部品のローカル変換は拡大と平行移動だけ。回転済みの3軸を全箱で使い回す。
    for (let j = 0; j < parts.length; j++, used++) {
      const b = parts[j], at = used * 16;
      for (let i = 0; i < 3; i++) {
        out[at+i] = a[i]*b[0];
        out[at+4+i] = a[4+i]*b[1];
        out[at+8+i] = a[8+i]*b[2];
        out[at+12+i] = a[i]*b[3] + a[4+i]*b[4] + a[8+i]*b[5] + a[12+i];
      }
      // 第4行は InstancedMesh 初期値の (0,0,0,1) のまま
      im.setColorAt(used, fl > 0 ? tmp.copy(colors[j]).lerp(white,fl) : colors[j]);
    }
  }
  function end() {
    if (!im) return;
    im.count = used;
    im.visible = used > 0;
    if (!used) return;
    for (const attr of [im.instanceMatrix,im.instanceColor]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,used * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
  return { begin, put, end };
}
