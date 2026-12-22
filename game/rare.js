// カードで予告した一体は群れから独立。出現上限・通常の編成抽選には頼らない。
import { ctx } from './state.js';
import { RARE as R, TUNE } from './data/tune.js';
import { DIMS, SPECIAL_MATS } from './data/dims.js';
import { RARITIES } from './data/rare.js';
import { FOES } from './data/foes.js';
import { F, sideDim, sideOf, free } from './field.js';
import { spawnFoe, foes } from './enemies.js';
import { spawnItem } from './drops.js';
import { ring } from './fx3d.js';
import { bit } from './bits.js';
import { quiet, reveal, track, cue, tickShow, clearShow } from './rareShow.js';

const active=[];
export function clearRare() {
  for (const e of active) e.marker?.remove();
  active.length=0; clearShow();
}
export function spawnRare(id,side) {
  const dim=sideDim(side), ds=RARITIES[id]?.[1];
  if (!ds?.includes(dim) || (ds.length===2 && ds.find(k=>k!==dim)!==sideDim(1-side))) return;
  const p=ctx.P.pos, r=FOES[id].r;
  let best=Infinity, spot;
  for (let x=.5-F.W/2;x<F.W/2;x++) for(let z=.5-F.H/2;z<F.H/2;z++) {
    if (sideOf(x,z)!==side) continue;
    const d=Math.hypot(x-p.x,z-p.z);
    let score=Math.abs(d-R.target);
    if (d<R.distance || score>=best || !free(x,z,r)) continue;
    if (foes.some(e=>e.hp>0 && Math.hypot(e.x-x,e.z-z)<r+e.d.r+1)) score+=R.target;
    if (score<best) { best=score; spot=[x,z]; }
  }
  if (!spot) return;
  const e=spawnFoe(id,dim,...spot,null,R.landing-.45,true);
  if (!e) return;   // ペアの 写しの 側は わかせない
  beginEncounter(e); return e;
}
export function beginEncounter(e) {
  // 予告した個体だけ。深層では上乗せ分が膨らみ続けないよう、出現時の倍率に上限を設ける。
  if (e.big?.reso || e.d.rareRank) {
    const extra = e.big?.reso ? R.resoHp : R.extraHp[e.d.rareRank];
    e.max += extra * TUNE.enemyHp * Math.min(e.level.hp, R.scaleLimit);
    e.hp = e.max;
    e.cd = Math.min(e.cd, e.d.act === 'shoot' ? R.firstShot : R.firstMelee);
  }
  e.enc = 1; showEncounter(e);
}
// 登場の 見せ方だけ（ペアの 写しは HP を 足さずに ここから）
export function showEncounter(e) { active.push(e); reveal(e); }
export function victory(e) {
  cue('fall',e.big.boss?1:.7);
}
export function rareLoot(e) {
  spawnItem(e.x,e.z,DIMS[e.dim].rare,true,R.reward[e.d.rareRank]);
  if (e.k==='lantern') spawnItem(e.x,e.z,SPECIAL_MATS.starShard,true);
  ring(e.x,e.z,.3,3,.5,0xffd573,.95); cue('rare');
}
function land(e) {
  const big=e.big?.boss || e.k==='lantern', color=e.d.rareRank?0xffd767:0xff9461;
  if (e.big || big) cue('land',big?1:.6);
  ring(e.x,e.z,.25,big?5:2.5,.65,color,.8);
  if (quiet()) return;
  if (big) ctx.shake=Math.max(ctx.shake||0,.17);
  ring(e.x,e.z,.35,big?3.6:1.8,.44,0xfff2bf,.9);
  const n=big?24:12;
  for(let i=0;i<n;i++) {
    const a=2*Math.PI*i/n, v=big?5:3;
    bit(e.x,.25,e.z,v*Math.cos(a),2+i%4,v*Math.sin(a),i%2?color:0xfff6dc,.11,.65,-9);
  }
}
export function updateNames(hidden){
  for(const e of active){
    if(hidden || e.drop>0){ if(e.marker)e.marker.hidden=true; }
    else if(e.d.rareRank || e.big) track(e);
  }
}
export function updRare(dt) {
  for (let i=active.length-1;i>=0;i--) {
    const e=active[i];
    if (e.hp<=0 || e.fall) { e.marker?.remove(); active.splice(i,1); continue; }
    if (e.drop>0) continue;
    if (!e.landed) { e.landed=true; land(e); e.pulse=R.pulse; }
    if (e.d.rareRank) {
      if (!quiet() && (e.pulse-=dt)<=0) {
        e.pulse=R.pulse; ring(e.x,e.z,.3,1.2,.55,0xffcb57,.72);
      }
    } else if (e.mode!==e.lastMode || e.shotAt!==e.lastShot) {
      if ((e.mode==='hit' || e.mode==='dash' || e.shotAt!==e.lastShot) &&
          Math.hypot(e.x-ctx.P.pos.x,e.z-ctx.P.pos.z)<10) cue('strike',e.big.boss?1:.65);
      e.lastMode=e.mode; e.lastShot=e.shotAt;
    }
  }
  tickShow(dt);
}
