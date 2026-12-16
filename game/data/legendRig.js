// 星喰いの王。水晶洞の石をまとい、胸の心核を金の輪で守る。
import { model } from './foeRigShapes.js';
const stone=0x332b55, edge=0x615499, gold=0xe69a3c, sun=0xffec93, light=0xfffadd;
model('starKing',(b,e)=>{
  b(-9,-7,-6,9,6,6,stone);
  b(-10,4,-7,10,6,7,edge); b(-10,5,-7,10,5,7,gold);
  b(-6,7,-5,6,14,5,stone);
  b(-7,13,-6,7,15,6,gold);
  b(-1,15,4,1,19,6,sun);
  for(const q of [-1,1]){
    const x=q*6;
    b(x-1,16,-5,x+1,18,6,gold);
    b(x,19,4,x,20,5,sun);
    b(q*3-1,10,6,q*3+1,11,6,sun);
    b(q*8-1,-6,6,q*8+1,4,7,edge);
    b(q*9-2,6,-3,q*9+2,9,3,stone);
    b(q*9-2,9,-3,q*9+2,9,3,gold);
  }
  e(0,0,6,6,6,2,gold); e(0,0,8,5,5,1,stone);
  for(let i=-3;i<=3;i++){
    const w=Math.floor((3-Math.abs(i))/2);
    b(-w,i,9,w,i,9,sun); b(i,-w,9,i,w,9,sun);
  }
  b(-1,-1,10,1,1,10,light);
});
model('starFist',b=>{
  b(-4,-8,-4,4,1,4,edge); b(-5,-3,-5,5,-2,5,gold);
  b(-4,-8,4,4,-5,5,stone); b(-1,-8,5,1,-5,6,sun);
});
