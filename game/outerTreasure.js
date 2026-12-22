// 出現するときだけ歩ける床を幅優先でたどる。島の端の飛び地・水・岩は候補にしない。
import { F, walkCell, cellOf, sideDim } from './field.js';
import { DIMS } from './data/dims.js';
import { TREASURE as T, TUNE, FEST } from './data/tune.js';
import { ctx } from './state.js';

let queue=new Int32Array(0), steps=new Int32Array(0);
function paths(pos) {
  const {W,H}=F, [x,z]=cellOf(pos.x,pos.z);
  if (!walkCell(x,z)) return 0;
  if (queue.length<W*H) {
    queue=new Int32Array(W*H);
    steps=new Int32Array(W*H);
  }
  steps.fill(-1);
  queue[0]=z*W+x;
  steps[queue[0]]=0;
  let n=1;
  function visit(i,d) {
    if (steps[i]!==-1 || !walkCell(i%W,Math.floor(i/W))) return;
    queue[n++]=i;
    steps[i]=d;
  }
  for (let j=0;j<n;j++) {
    const i=queue[j], d=steps[i]+1;
    if (i%W) visit(i-1,d);
    if (i%W<W-1) visit(i+1,d);
    if (i>=W) visit(i-W,d);
    if (i<W*(H-1)) visit(i+W,d);
  }
  return n;
}

// 黄金郷だけは指定された側全体。イベントでは手が届く外側を優先して、遠方への偏りを防ぐ。
// 1個につき乱数は1回。宝箱祭りなどで同時に置く分は、1回の探索と同じ空き状況を使う。
// at：ペアでは 相手の まわりにも 出す（game/festival.js の who）
export function treasurePicker(foes,side=null,at=ctx.P.pos) {
  const p=at, {W,H,split}=F;
  const n=paths(p), lo=new Int16Array(H).fill(W), hi=new Int16Array(H).fill(-1);
  for(let j=0;j<n;j++) {
    const i=queue[j], x=i%W, z=Math.floor(i/W);
    if (x<lo[z]) lo[z]=x;
    if (x>hi[z]) hi[z]=x;
  }
  const occupied=foes.filter(e=>e.d.loot && !e.fall && e.hp>0);
  for (const o of ctx.fest?.ground||[]) if (o.id) occupied.push(o);
  const inner=[],outer=[];
  for(let j=0;j<n;j++) {
    const i=queue[j], col=i%W, row=Math.floor(i/W), cut=split[row], right=+(col>=cut);
    if (side!==null && right!==side) continue;
    const dim=sideDim(right);
    if (!DIMS[dim] || DIMS[dim].peace) continue;
    const x=col-W/2+.5, z=row-H/2+.5;
    const away=Math.abs(col+.5-cut), width=right?hi[row]+1-cut:cut-lo[row];
    const far=away>=T.seam && away>=width*T.fraction;
    const dist=(x-p.x)**2+(z-p.z)**2;
    if (dist<T.gap*T.gap || (side!==null && dist<=T.reach*T.reach)) continue;
    // 全マス分のオブジェクトを作らず、床番号と歩数だけを並べる。
    (far?outer:inner).push(i,steps[i]);
  }
  function choose(list,limit,u,extra=T.pathExtra) {
    let size=0;
    // 歩数順。空いている最短の候補から数マスの幅で抽選する。
    for (let j=0;j<list.length && list[j+1]<=limit;j+=2) {
      const x=list[j]%W-W/2+.5, z=Math.floor(list[j]/W)-H/2+.5;
      if (occupied.some(o=>(o.x-x)**2+(o.z-z)**2<T.gap*T.gap)) continue;
      if (!size && side===null) limit=Math.min(limit,list[j+1]+extra);
      queue[size++]=j;
    }
    if (!size) return;
    const j=queue[Math.floor(u*size)], col=list[j]%W, row=Math.floor(list[j]/W);
    return {x:col-W/2+.5,z:row-H/2+.5,dim:sideDim(+(col>=split[row])),steps:list[j+1]};
  }
  return (kind,roll)=>{
    const chance=T.outer[kind], far=roll<chance;
    const u=far?roll/chance:(roll-chance)/(1-chance);
    const first=far?outer:inner, next=far?inner:outer;
    // 3択で強化は消える。ゲージが残りわずかなら歩いて間に合う範囲を先に探す。
    const seconds=(1-ctx.R.gauge)*TUNE.gaugeSec/(ctx.fest?.active?.torrent?FEST.torrent:1);
    const left=(seconds-T.collectDelay)*TUNE.speed*(ctx.B?.S.mspd??100)/100;
    const limit=side!==null||kind==='rainbow'?Infinity:kind==='chest'?T.maxSteps:Math.min(T.maxSteps,left);
    let point=choose(first,limit,u)||choose(next,limit,u);
    if (!point && limit<Infinity) {
      // 間に合う候補がないときも、遠くではなく空いている最短の床に残す。
      const a=choose(first,Infinity,u,0), b=choose(next,Infinity,u,0);
      point=(!b || (a && a.steps<=b.steps))?a:b;
    }
    if (point) occupied.push(point);
    return point;
  };
}
