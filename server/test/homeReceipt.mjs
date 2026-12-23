import test from 'node:test';
import assert from 'node:assert/strict';
import {newRoom,join,drop,end,ready,view,go} from '../src/logic.js';

const player=i=>({key:'receipt-player-key-'+i,ver:'p21',ready:true});
const start={seed:1,start:0};
function run(){
  const r=newRoom('ABCDE',0);
  for(const i of [0,1])join(r,player(i),1);
  assert(go(r,0,start,2).ok);
  return r;
}
for(const i of [0,1]){
  test('切断中の本人だけに帰還を再通知、次の冒険では無効 '+i,()=>{
    const r=run();
    drop(r,i,3);
    end(r,1-i,1,4,true);
    const saved=JSON.parse(JSON.stringify(r));
    join(saved,player(i),5);
    assert.equal(view(saved,i).home,1);
    assert(!JSON.stringify(view(saved,i)).includes(player(i).key));
    assert(!view(saved,1-i).home);
    end(saved,i,1,6,true);
    for(const seat of [0,1])ready(saved,seat,true,7);
    assert(go(saved,0,start,8).ok);
    end(saved,i,1,9,true);
    assert(!view(saved,i).home && !view(saved,1-i).home);
    assert.equal(saved.seats[i].run,2);
  });
  test('入場者が圏外の間に完了した帰還を復帰時に通知 '+i,()=>{
    const r=run();
    drop(r,i,3);
    join(r,{...player(i),done:1,home:1},4);
    assert.equal(view(r,1-i).home,1);
  });
}
test('別人の着席、通常終了、古い帰還で成功扱いにしない',()=>{
  const r=run();
  drop(r,1,3);
  end(r,0,1,4,true);
  join(r,player(2),5);
  assert(!view(r,1).home);
  const ordinary=run();
  end(ordinary,0,1,3);
  end(ordinary,0,1,4,true);
  assert(!view(ordinary,1).home);
});
