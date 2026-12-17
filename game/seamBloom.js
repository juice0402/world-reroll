// 同じ組み合わせでも、新しい側の組み立て完了時に一度だけ。常設の境界線とは独立。
import { bit } from './bits.js';
import { budget } from './festivalBudget.js';
import { ctx } from './state.js';
import { F } from './field.js';
const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let left,right;
export function clearSeamBloom(){ left=right=null; }
export function meeting(a,b){
  const has=k=>a===k||b===k;
  if(has('home'))return;
  if(a===b)return 'gold';
  if(has('volcano')&&(has('snow')||has('star')))return 'steam';
  if(has('star')||has('gem')||has('crystal'))return 'prism';
  if(has('volcano'))return 'ash';
  if(has('snow'))return 'frost';
  if(has('desert')||has('gold'))return 'sand';
  return 'leaf';
}
const hues={
  steam:[0xe6f8ff,0xffffff],prism:[0x9ff6ff,0xffc8fb],ash:[0xffce74,0xc48152],
  frost:[0xc7edff,0xfdfbff],leaf:[0x97d979,0xffefa7],sand:[0xffd584,0xffebcd],gold:[0xffbc53,0xffefa4],
};
export function seamBloom(){
  const [l,r]=F.sides;
  if(!l||!r||l.state!=='ok'||r.state!=='ok'||l===left&&r===right)return;
  left=l;right=r;
  const kind=meeting(l.dim,r.dim);
  if(!kind||still?.matches||ctx.R?.phase==='practice')return;
  const steam=kind==='steam',fall=kind==='leaf'||kind==='frost',wind=kind==='sand';
  const step=ctx.lite||budget.busy?5:2;
  for(let row=1;row<F.H-1;row+=step){
    const col=F.split[row],k=row*F.W+col;
    if(l.blocked[k-1]===2||r.blocked[k]===2)continue;
    const x=col-F.W/2,z=row+.5-F.H/2,sign=row%4<2?1:-1;
    const count=step>2?1:steam?4:2;
    for(let i=0;i<count;i++){
      const u=(i+row%3*.35)/count,dir=i%2?-sign:sign;
      bit(x,fall?1.2:.16,z+u,wind?2:dir*(.35+u),steam?1.5+u:fall?.4:1+u,dir*.38,
        hues[kind][(row+i)%2],steam?.28+u*.16:.14+u*.07,.65+u*.33,steam?.6:fall?3:4);
    }
  }
}
