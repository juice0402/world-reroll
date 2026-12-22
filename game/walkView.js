// 歩くときに静止した地面の輪郭と影がちらつかないよう、描画位置だけを画素に合わせる。
import { drawGrass } from './grassView.js';
import { WALK_VIEW as V, TUNE } from './data/tune.js';

export function createWalkView(stage, cam) {
  const {sun,renderer}=stage, canvas=renderer.domElement;
  const [dx,dy,dz]=V.sun;
  // 光から見た横軸 (a,b)、縦軸 (-b,a) の地面への投影。
  const len=Math.hypot(dx,dz), a=dz/len, b=-dx/len, tilt=dy/Math.hypot(len,dy);
  sun.shadow.mapSize.set(V.map,V.map);
  let sin, span;

  function fit() {
    sin=Math.sin(TUNE.camEl*Math.PI/180);
    const x=cam.v.w/(2*cam.s), z=cam.v.h/(2*cam.s*sin);
    // タブレットでは画面外の影を絞って密度を保つ。縦長の画面では端まで広げる。
    const extent=Math.max(a*x+b*z,tilt*(b*x+a*z));
    const radius=Math.min(V.max,Math.max(V.min,Math.ceil(extent+V.pad)));
    stage.shadowBox(radius);
    span=2*radius;
  }

  // 等速で歩くときの追従の遅れを従来の60fps時と揃える。
  // 追従後の遅れ時間 = dt * (1 - k) / k。長いこまでも急に追いつかない。
  function follow(target,dt) {
    const lag=Math.max(0,1/TUNE.camK-1/V.followHz);
    cam.follow(target,dt>0 ? dt/(lag+dt) : 0);
  }

  function align(shakeX=0,shakeY=0) {
    const {v,s,cx,cy}=cam;
    // 自動画質の切り替え後も実際の描画面を使う。追従の小数部分は cx,cy に残す。
    const px=s*canvas.width/v.w, py=s*canvas.height/v.h;
    cam.frust(Math.round((cx+shakeX)*px)/px, Math.round((cy+shakeY)*py)/py);

    // 追従・揺れ・画素合わせが終わった視野を使う。
    drawGrass(stage.cam);

    // 影の中心は視野の中央。光の向きは固定し、影の画像が整数画素ずつずれるようにする。
    const z=-(cy+(v.acy-v.h/2)/s)/sin;
    const u=span/sun.shadow.mapSize.x, w=span/sun.shadow.mapSize.y/tilt;
    const right=Math.round((a*cx+b*z)/u)*u, up=Math.round((-b*cx+a*z)/w)*w;
    const tx=a*right-b*up, tz=b*right+a*up;
    sun.target.position.set(tx,0,tz);
    sun.position.set(tx+dx,dy,tz+dz);
  }
  return {fit,follow,align};
}
