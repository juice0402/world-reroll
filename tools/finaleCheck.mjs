// 実際の描画前に数え、メッシュの上限で切られていても検出する。
import assert from 'node:assert/strict';
import { drawFinale } from '../game/skillFinale.js';
import { FINISH } from '../game/data/skillArt.js';
import { SPECIALS } from '../game/data/kit.js';
import { SKILL_SHOW as budget } from '../game/data/tune.js';

for(const light of [false,true]){
  const shapes=new Set();
  let maxSingle=0,maxOverlap=0;
  for(const [id,{act}] of Object.entries(SPECIALS)){
    const e={id,x:0,z:0,tx:2,tz:-3,r:act.r||0,aim:.8,count:0};
    const life=FINISH[id][0];
    function frame(t){
      const parts=[];
      drawFinale((...p)=>{
        assert(p.every(Number.isFinite),id);
        assert(p.slice(3,6).every(v=>v>=0),id);
        if(Math.min(...p.slice(3,6))>=.004)parts.push(p.slice(0,6));
      },e,t,light);
      return parts;
    }
    const shape=JSON.stringify(frame(.25));
    assert(!shapes.has(shape),id);
    shapes.add(shape);
    assert.notEqual(shape,JSON.stringify(frame(.65)),id);
    let peak=0;
    for(let i=0;i<120;i++){
      const count=frame(i/120).length;
      peak=Math.max(peak,count);
    }
    assert(peak>0 && peak<=(light?28:68),id);
    maxSingle=Math.max(maxSingle,peak);
    // 厳しめに星は8体同時、衝撃波は時間差を含めて測る。
    let overlap=act.do==='strike'?peak*act.n:peak;
    if(act.do==='multi'){
      for(let i=0;i<150;i++){
        let sum=0;
        for(e.count=0;e.count<act.n;e.count++){
          const t=(i/120-act.gap*e.count)/life;
          if(t>=0&&t<1)sum+=frame(t).length;
        }
        overlap=Math.max(overlap,sum);
      }
    }
    assert(overlap<=(light?budget.crowded:budget.boxes)-24,id);
    maxOverlap=Math.max(maxOverlap,overlap);
  }
  console.log(light?'軽量・混雑':'通常',shapes.size,'種、単発最大',maxSingle,'多段込み',maxOverlap);
}
