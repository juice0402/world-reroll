// 必殺技と自動技の箱を一括描画。ゲームの時刻で進行し、戦闘の乱数・判定には触れない。
import { CLARITY as C } from './data/battle/tune.js';
import { uploadInstances } from './instanceUpload.js';
import { T, BOX } from '../engine/core.js';
import { ctx } from './state.js';
import { audio } from './sound.js';
import { budget } from './festivalBudget.js';
import { SKILL_SHOW as H } from './data/tune.js';
import { FINISH, SIGNS } from './data/skillArt.js';
import { drawSign } from './skillSigns.js';
import { drawBuffs, drawFinale, guardian } from './skillFinale.js';

const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const quiet=()=>ctx.lite||reduce?.matches;
const matrix=new T.Object3D(), colors=new Map(), signs=[], finales=[], last=new Map();
let mesh, warnings, limit, echo, lastNote, giant;
export function makeSkillStage(){
  if(mesh) {mesh.removeFromParent(); mesh.dispose(); mesh.material.dispose();}
  mesh=new T.InstancedMesh(BOX,new T.MeshStandardMaterial({emissive:0x29221f}),H.boxes);
  if(T.DynamicDrawUsage)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.name='skillArt';
  ctx.scene.add(mesh);
  clearSkillStage();
  return mesh;
}
export function clearSkillStage(){
  signs.length=finales.length=0;
  last.clear(); lastNote=-Infinity; echo=giant=null;
  if(mesh) {mesh.count=0;mesh.visible=false;}
}
function box(x,y,z,w,h,d,color,ry=0,rx=0,rz=0){
  if(mesh.count>=limit||Math.min(w,h,d)<.004)return;
  // 大きな箱は中心だけでなく端も予兆の内側に入れない。
  for(const f of warnings){
    const margin=f.r1+H.warningMargin+Math.hypot(w,h,d)*.5;
    if((x-f.x)**2+(z-f.z)**2<margin*margin)return;
  }
  // 回転のない粒・柱は姿勢の再計算を省く。色は技の固定パレットで共用。
  if(!rx&&!ry&&!rz)matrix.matrix.set(w,0,0,x,0,h,0,y,0,0,d,z,0,0,0,1);
  else{
    matrix.position.set(x,y,z);
    matrix.rotation.set(rx,ry,rz,'YXZ');
    matrix.scale.set(w,h,d);
    matrix.updateMatrix();
  }
  mesh.setMatrixAt(mesh.count,matrix.matrix);
  let tint=colors.get(color);
  if(!tint){tint=new T.Color(color);colors.set(color,tint);}
  mesh.setColorAt(mesh.count++,tint);
}
function note(key,f,f2,d,volume,type='sine'){
  audio.tone(key,{f,f2,d,type},volume,H.noteGap);
}
export function sign(id,target,count=0,r=0){
  const link=id.startsWith('link_');
  if(!mesh||(!link&&!SIGNS[id])||ctx.t-(last.get(id)??-Infinity)<H.signGap)return;
  if(signs.length>=(budget.busy||quiet()?H.quietMarks:H.marks))return;
  const p=ctx.P, origin=p.pos, at=target||origin;
  const shape=link?'link':SIGNS[id][0], pitch=link?1175:SIGNS[id][4];
  const center=shape==='soul'||shape==='drain'?origin:at;
  last.set(id,ctx.t);
  signs.push({id,link,x:center.x,z:center.z,tx:at.x,tz:at.z,aim:p.aim,r,
    age:0,life:H.signLife*(quiet()||budget.busy?1:C.duration),count});
  if(ctx.t-lastNote>=H.noteGap && !echo && !budget.busy){
    note('skillSign',pitch,pitch*(shape==='shards'?1.9:1.25),.13,.042);
    lastNote=ctx.t;
  }
}
export function flourish(id,r=0,target=null,count=0){
  if(!mesh||!FINISH[id]||finales.length>=H.specials)return;
  const {pos,aim}=ctx.P;
  const at=id==='starfall'&&target?target:pos;
  finales.push({id,x:at.x,z:at.z,tx:target?.x??pos.x,tz:target?.z??pos.z,
    r,aim,count,life:FINISH[id][0],age:0});
}
export function releaseSound(id){
  const [,,f,end,tail]=FINISH[id];
  note('skillRoot',f,end,.42,.18,'triangle');
  note('skillTop',f*1.5,tail,.26,.09);
  echo={age:0,tail};
}
export function giantPose(x,y,z,a,s,t){if(mesh)giant={x,y,z,a,s,t};}
function frame(list,draw,dt,light){
  for(let i=list.length-1;i>=0;i--){
    const e=list[i];
    e.age+=dt;
    if(e.age>=e.life){list.splice(i,1);continue;}
    // 連続発動では直近の技を優先。先に出た技は輪郭を残しながら退場。
    if(mesh.count>=limit)continue;
    const simple=light || (list===signs && list.length-1-i>=C.detailed);
    draw(box,e,e.age/e.life,simple);
  }
}
export function updateSkillStage(dt,areas){
  if(!mesh)return;
  if(echo && (echo.age+=dt)>=H.chordGap){
    note('skillTail',echo.tail,echo.tail*1.5,.38,.085);
    echo=null;
  }
  warnings=areas;
  const light=quiet()||budget.busy;
  limit=budget.busy?H.crowded:light?H.light:H.boxes;
  mesh.count=0;
  if(giant){guardian(box,giant);giant=null;}
  drawBuffs(box,ctx.P,ctx.t,light);
  frame(finales,drawFinale,dt,light);
  frame(signs,drawSign,dt,light);
  mesh.visible=mesh.count>0;
  uploadInstances(mesh);
}
// 通常ポーズの計算後だけ胴に重ねる。手元と武器は同じ親の下に保つ。
export function finishPose(p,wind){
  if(quiet()||p.down||(!wind&&p.spR>=H.poseTime))return;
  const kind=FINISH[ctx.B.special]?.[1];
  const t=Math.min(1,p.spR/H.poseTime), k=wind||Math.sin(Math.PI*t)*(1-t);
  const b=p.body;
  switch(kind){
    case 'spin': b.rotation.y+=wind?-wind*.7:t*Math.PI*2;break;
    case 'slam': b.rotation.x+=wind?-wind*.34:k*.75;b.position.y-=k*.1;break;
    case 'rise': b.position.y+=wind?.09*wind:.42*k;b.rotation.x-=k*.24;break;
    case 'cast': b.rotation.y+=wind?-wind*.55:k*.92;b.rotation.x+=k*.19;break;
    case 'brace': b.scale.x+=k*.13;b.position.y-=k*.08;break;
  }
}
