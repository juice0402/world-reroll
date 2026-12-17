// 図鑑専用の小さな撮影台。島を除き、角や翼を含む見えている箱の範囲に合わせる。
import { T } from '../engine/core.js';
import { foeModel } from './foelook.js';
import { iconModel, spinIcon } from './icons.js';

const turn=.32, size=192, cache=new Map();
let renderer, scene, cam, focus, clock=0;
function init() {
  renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.debug.checkShaderErrors = false;   // シェーダーの 記録を 毎回 読まない（つまりを へらす）
  renderer.setSize(size,size,false);
  scene=new T.Scene();
  scene.add(new T.HemisphereLight(0xfff5ed,0x9c8b93,1.72));
  const sun=new T.DirectionalLight(0xffefd8,2.45);
  sun.position.set(-2,4,3); scene.add(sun);
  cam=new T.OrthographicCamera(-1,1,1,-1,.1,40);
  cam.position.set(0,0,16);
}
function fit(g,body,live) {
  const p=new T.Vector3(), world=new T.Matrix4(), local=new T.Matrix4();
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  const yaw=body.rotation.y;
  // 静止画と違い、回転する詳細模型は左右の端まで含めた枠を使う。
  for (const angle of live ? [-turn,0,turn] : [0]) {
    body.rotation.y=yaw+angle;
    g.updateMatrixWorld(true);
    g.traverseVisible(m=>{
      if (!m.isMesh) return;
      for (let i=0;i<(m.isInstancedMesh ? m.count : 1);i++) {
        if (m.isInstancedMesh) { m.getMatrixAt(i,local); world.multiplyMatrices(m.matrixWorld,local); }
        else world.copy(m.matrixWorld);
        for (let j=0;j<8;j++) {
          p.set((j&1)-.5,((j>>1)&1)-.5,((j>>2)&1)-.5).applyMatrix4(world);
          x0=Math.min(x0,p.x); x1=Math.max(x1,p.x); y0=Math.min(y0,p.y); y1=Math.max(y1,p.y);
        }
      }
    });
  }
  body.rotation.y=yaw;
  const scale=1.76/Math.max(x1-x0,y1-y0);
  g.scale.setScalar(scale);
  g.position.set(-(x0+x1)*scale/2,-(y0+y1)*scale/2,0);
}
function model(row,live=false) {
  if (!renderer) init();
  const foe=row.icon.startsWith('foe:') ? foeModel(row.id,'wind') : null;
  const item=foe?.g || iconModel(row.icon);
  const group=new T.Group();
  group.add(item); group.rotation.x=.27;
  if (foe) foe.anim(0);
  else spinIcon(item,0,-.38);
  if (foe) fit(group,item,live);   // 素材模型は iconModel ですでに半径を揃えている
  return {group,item,foe};
}
function paint(m,cv) {
  scene.add(m.group); renderer.render(scene,cam); scene.remove(m.group);
  const c=cv.getContext('2d'); c.clearRect(0,0,cv.width,cv.height);
  c.drawImage(renderer.domElement,0,0,cv.width,cv.height);
}
function dispose(m) {
  m?.group.traverse(o=>{ if (o.isInstancedMesh) o.dispose(); });
}
export function thumbnail(row) {
  if (!cache.has(row.icon)) {
    const m=model(row), cv=document.createElement('canvas');
    cv.width=cv.height=size/2; paint(m,cv); dispose(m); cache.set(row.icon,cv);
  }
  return cache.get(row.icon);
}
export function stopArt() { dispose(focus); focus=null; }
export function inspect(row,cv,still) {
  stopArt(); clock=0;
  focus=model(row,!still); focus.cv=cv; focus.still=still;
  cv.width=cv.height=size; paint(focus,cv);
}
export function updateArt(dt) {
  if (!focus || focus.still) return;
  clock+=dt;
  const a=Math.sin(clock*1.1)*turn;
  if (focus.foe) focus.item.rotation.y=-.55+a;
  else spinIcon(focus.item,a,-.38);
  paint(focus,focus.cv);
}
