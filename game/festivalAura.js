// 拾い物の残り時間と同じ時計。最大8粒、独立タイマー・ライト・乱数なし。
import { T,BOX } from '../engine/core.js';
import { ctx } from './state.js';
const part=new T.Object3D(),color=new T.Color();
let mesh;
export function hideAura(){if(mesh)mesh.visible=false;}
// warm.js：出撃の ときに 先に 作る（はじめて 拾った ときに シェーダーを 作らない）
export function warmAura(){
  if(mesh)return;
  mesh=new T.InstancedMesh(BOX,new T.MeshBasicMaterial({transparent:true,opacity:.63,depthWrite:false}),8);
  mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.setColorAt(0,color.set(0xffffff));
  ctx.scene.add(mesh);
}
export function rise(t,scale,left,right){
  warmAura();
  const {x,z}=ctx.P.pos;
  mesh.visible=true;mesh.count=0;
  for(const dir of [-1,1]){
    const shade=dir<0?left:right;
    if(!shade)continue;
    color.set(shade);
    for(let j=0;j<4;j++){
      const v=(t*1.3+j/4)%1,a=j*2.4+t*1.3;
      const width=Math.sin(v*Math.PI)*scale;
      part.position.set(x+dir*(.51+.19*Math.cos(a))*scale,(.12+v*1.24)*scale,z+Math.sin(a)*.44*scale);
      part.rotation.y=a;
      part.scale.set(.085*width,.26*width,.085*width);
      part.updateMatrix();
      mesh.setColorAt(mesh.count,color);
      mesh.setMatrixAt(mesh.count++,part.matrix);
    }
  }
  mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
}
