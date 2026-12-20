// 48 の試作の形を部位ごとに保持。外側に見える同色のボクセルを直方体にまとめる。
const { PI, sin, cos, floor, round, min, max } = Math, T=PI*2;
const library = new Map();
export function model(name, fn) { library.set(name, fn); }
// 胴と同じ面に並ぶ関節の縁だけ、部位の中心から外側（負なら内側）へずらす。
// 単位は模型の1ボクセル。箱ごとに縮めると同じ部位の色の境目に隙間ができるので、
// 共有する面には必ず同じ補正を使う。形を初めて作る時だけ適用し、関節の軸は動かさない。
const edge = {
  head:[.02], foxHead:[.02], hareHead:[.02], mane:[.04,.02,.02],
  'horn-1':[.04,.02,.02], horn1:[.04,.02,.02], brush:[.02],
  thigh:[-.03], foxThigh:[-.03], hareThigh:[-.03],
  leg:[-.05], foxLeg:[-.05], hareLeg:[-.05], foot:[.04,0,.02],
  limb:[-.02,0,-.02], boot:[.02],
  plume0:[-.02,-.02,-.02], silk0:[-.02,-.02,-.02], spark:[.02,.02,.04],
  branch:[0,0,-.02], flower:[.02,.02,.02], prism:[0,0,.02],
  crabArm:[0,-.02], scorpArm:[0,-.02], beetleArm:[0,-.02],
  crabClaw:[0,.02], scorpClaw:[0,.02], beetleClaw:[0,.02], pincer:[-.02],
  joint:[.02], jointBand:[-.02], sting:[.04], shank:[.02], shin:[-.02],
};
function fitEdges(boxes,offset) {
  for(const box of boxes) offset.forEach((amount,i)=>{
    if(!amount) return;
    const half=box[i+3]/2;
    const left=Math.sign(box[i]-half)*amount, right=Math.sign(box[i]+half)*amount;
    box[i]+=(right+left)/2;
    box[i+3]+=right-left;
  });
}
export function shape(name) {
  const make = library.get(name);
  if (typeof make !== 'function') return make;
  const cells=new Map(), key=(x,y,z)=>x*65536+y*256+z;
  const put=(x,y,z,c)=>cells.set(key(x,y,z),[x,y,z,c]);
  function box(x,y,z,X,Y,Z,c) {
    for(let i=x;i<=X;i++) for(let j=y;j<=Y;j++) for(let k=z;k<=Z;k++) put(i,j,k,c);
  }
  function egg(x,y,z,w,h,l,c) {
    for(let i=-w;i<=w;i++) for(let j=-h;j<=h;j++) for(let k=-l;k<=l;k++)
      if((i/w)**2+(j/h)**2+(k/l)**2<=1.025) put(x+i,y+j,z+k,typeof c==='function'?c(i,j,k):c);
  }
  make(box,egg,put);
  const boxes=[], offsets=[1,-1,256,-256,65536,-65536];
  const visible=new Map([...cells].filter(([id])=>offsets.some(x=>!cells.has(id+x))));
  for(const [id,[x,y,z,c]] of visible) {
    let w=1,h=1,d=1;
    const matches=(i,j,k)=>visible.get(id+key(i,j,k))?.[3]===c;
    while(matches(w,0,0)) w++;
    height: for(;;h++) for(let i=0;i<w;i++) if(!matches(i,h,0)) break height;
    depth: for(;;d++) for(let i=0;i<w;i++) for(let j=0;j<h;j++) if(!matches(i,j,d)) break depth;
    for(let i=0;i<w;i++) for(let j=0;j<h;j++) for(let k=0;k<d;k++) visible.delete(id+key(i,j,k));
    boxes.push([x+(w-1)/2,y+(h-1)/2,z+(d-1)/2,w,h,d,c]);
  }
  if(edge[name]) fitEdges(boxes,edge[name]);
  library.set(name,boxes);
  return boxes;
}

// 大角イノシシ。指南書48付属 boar/model.js の形状定義
const dark=0x342130,deep=0x4a2932,brown=0x93452d,fur=0xb65b32,rust=0xd97b3c,honey=0xffbb57,gold=0xe49a39,shine=0xffdf85,coal=0x29202a,hoof=0x493748;
model('body',(b,e,v)=>{
 e(0,0,-3,9,8,14,(x,y,z)=>y<-4?0x713531:y>4?fur:brown);
 e(0,1,4,10,9,9,(x,y,z)=>y<-5?deep:y>4?0xc56835:fur);
 for(let q of [-1,1]){
 for(let i=0;i<3;i++){let z=-10+4*i;b(q*8,0,z,q*8,4,z+1,0x773131);b(q*9,1,z+1,q*9,5,z+2,0x7c352c)}
 for(let k=0;k<3;k++)b(6*q,6-k,-12+k*3,6*q,6-k,-11+k*3,rust);
 }
 for(let z=6;z<=8;z++){
 for(let a=0;a<T;a+=.025){let x=round(10*cos(a)),y=round(1+9*sin(a));v(x,y,z,z===7?deep:dark)}
 }
 for(let q of [-1,1]){
 b(q*10,0,5,q*10,4,9,deep);b(q*11,0,5,q*11,4,9,gold);b(q*11,4,5,q*11,4,9,shine);
 b(q*12,1,6,q*12,3,8,0x126473);v(q*12,3,7,0x8affee);v(q*12,2,7,0x39d6d5);
 for(let y of [-3,7])v(q*9,y,7,shine)
 }
});
model('mane',(b,e)=>{
 for(let n=0;n<6;n++){
 let z=8-4*n,y=[8,9,8,7,6,4][n],h=8-n;
 for(let j=0;j<h;j++){let w=max(1,5-floor(j*.75)-floor(n*.4)),k=z-floor(j*.75);b(-w,y+j,k-2,w,y+j,k+1,j===h-1?rust:j>=h-3?0x8f3929:j<2?dark:0x60303a)}
 }
});
model('head',(b,e,v)=>{
 e(0,0,4,9,8,8,(x,y,z)=>y<-4?0x6c3231:y>3?fur:brown);
 b(-6,-4,6,6,4,9,brown);b(-4,-3,8,4,3,10,fur);
 b(-3,3,9,3,5,9,rust);b(-2,4,10,2,5,10,honey);b(-1,2,10,1,3,10,rust);
 for(let q of [-1,1]){
  let B=(x,y,z,X,Y,Z,c)=>b(q===1?x:-X,y,z,q===1?X:-x,Y,Z,c);
  B(5,-5,5,8,-1,9,0x82352c);B(6,-4,7,9,-2,9,rust);
  B(7,-3,3,9,1,6,brown);B(8,-3,2,10,-1,4,0x853a2b);
  B(3,0,10,6,2,10,dark);B(3,0,11,6,2,12,0xffae29);B(4,0,13,5,2,13,0x2b1721);v(5*q,2,13,0xfffbab);v(6*q,1,12,0xffd451);
  B(2,2,11,4,3,13,deep);B(5,3,10,7,4,12,deep);B(7,4,8,8,5,10,deep);
  B(3,4,10,4,4,11,0xed9d51);B(5,5,9,7,5,10,0xf3ae5a);
 }
 b(-4,-6,8,4,-3,12,0xe09352);b(-4,-6,10,4,-5,13,0x66302c);
 b(-3,-7,9,3,-7,12,0xc4753d);b(-4,-5,11,4,-1,14,0x9b493d);b(-3,-5,15,3,-1,15,0xf18b74);
 b(-4,-4,14,4,-2,15,0xe97b66);b(-3,-1,14,3,-1,15,0xffaf84);
 for(let q of [-1,1]){b(2*q,-4,16,2*q,-2,16,deep);v(2*q,-2,16,0x562536);v(3*q,-3,16,0x87383b)}
});
for(let q of [-1,1]){
 model('horn'+q,(b,e,v)=>{
 let path=[[5,-5,10,2],[6,-5,11,2],[7,-5,12,2],[8,-5,13,2],[9,-4,14,2],[10,-3,14,2],[11,-2,15,2],[12,-1,15,1],[12,0,16,1],[13,1,16,1],[13,2,16,1],[13,3,16,1],[13,4,16,1],[13,5,16,0],[13,6,16,0],[12,7,16,0]];
 for(let [x,y,z,w] of path)for(let a=-w;a<=w;a++)for(let k=-w;k<=w;k++)for(let l=-w;l<=w;l++)if(a*a+k*k+l*l<=(w+.45)**2)v(q*(x+a),y+k,z+l,x<7?gold:k<0&&l<1?0xe3c288:l>0||w===0?0xfffbe4:0xffebbd)
 });
 model('ear'+q,(b,e,v)=>{
 for(let j=0;j<7;j++){let w=j<4?2:6-j,x=q*floor(.75*j);
 b(x-w,j,-1,x+w,j,1,deep);if(w>0&&j>0)b(x-w+1,j,2,x+w-1,j,2,j<3?0xb94c47:0xff9269)}
 });
}
model('tail',(b,e)=>{b(-1,-1,-4,1,1,0,brown);b(-1,0,-6,1,3,-4,fur);e(0,4,-6,2,2,2,deep)});
model('thigh',(b,e)=>{e(0,-2,0,4,5,4,(x,y,z)=>y<-3?deep:y>1?fur:brown);b(-2,-6,-2,2,-4,2,0x753333)});
model('leg',(b,e)=>{b(-2,-6,-2,2,0,2,deep);b(-2,-4,-2,2,-3,2,0x915036);b(-2,-5,-2,2,-5,2,0xda9443)});
model('foot',(b,e)=>{b(-2,0,-2,2,1,2,coal);for(let x of [-2,1]){b(x,0,2,x+1,1,3,hoof);b(x,1,3,x+1,1,3,0x84655a)}});

// 森・砂・氷の獣。顔は +Z。耳と尾はそれぞれの付け根が原点。
const white=0xffffe8, ice=0x7ee4ff, teal=0x128890, aqua=0x68ffe5, pink=0xf68886, navy=0x233451;
const sides=[-1,1];
function face(b,v,z,y,x=3) {
  for (const s of sides) {
    b(s*x-1,y-1,z,s*x+1,y+2,z,dark); v(s*x,y+2,z+1,white);
    b(s*(x+2)-1,y-2,z-1,s*(x+2)+1,y-2,z-1,pink);
  }
}
for(const rabbit of [false,true]) {
  const k=rabbit?'hare':'fox', coat=rabbit?0xd5edff:0xed9542, trim=rabbit?0xbf2844:teal;
  model(k+'Body',(b,e)=>{
    e(0,0,-3,7,7,11,(x,y)=>y<-3?white:coat);
    e(0,0,4,8,7,5,trim); b(-3,-5,8,3,-1,9,gold); b(-1,-4,10,1,-2,10,aqua);
    if(rabbit) e(0,1,-13,4,4,4,white);
  });
  model(k+'Head',(b,e,v)=>{
    e(0,0,3,9,8,7,(x,y)=>y<0?white:coat);
    b(-6,-3,7,6,3,9,coat); face(b,v,10,1,4);
    e(0,-2,10,4,3,3,white); b(-1,-1,13,1,0,13,rabbit?pink:dark);
    b(0,-3,13,0,-2,13,dark);
    if(!rabbit){b(-2,5,8,2,6,9,gold);b(-1,4,10,1,6,10,aqua);}
    else for(const s of sides) e(s*8,0,1,3,4,3,ice);
  });
  model(k+'Ear',(b,e)=>{
    e(0,rabbit?7:5,0,3,rabbit?9:7,2,coat);
    b(-1,2,2,1,rabbit?13:9,2,pink);
    b(-1,rabbit?14:10,-1,1,rabbit?16:12,1,rabbit?ice:dark);
    if(!rabbit) b(-3,3,-2,3,4,2,gold);
  });
  model(k+'Thigh',(b,e)=>e(0,-2,0,3,5,3,coat));
  model(k+'Leg',(b)=>{b(-2,-6,-2,2,0,2,coat);b(-2,-6,-2,2,-5,2,trim);});
  model(k+'Foot',(b)=>b(-2,0,-2,2,1,3,rabbit?ice:white));
}
model('brush',(b,e)=>{e(0,1,-5,3,4,7,fur);e(0,4,-11,4,5,6,0xf9aa4a);e(0,7,-15,3,4,4,white);});
model('scarf',b=>{b(-2,-1,-11,2,1,0,0xd13250);b(-2,-1,-10,2,1,-9,white);});

// 翼のある中ボス。軸は左右共通、翼端は +X。
model('owl',(b,e,v)=>{
  e(0,0,0,9,11,7,0x654033); e(0,-3,4,6,7,4,0xffe4b0);
  for(const s of sides) {b(s*3-2,-11,0,s*3+2,-10,4,gold);e(s*4,4,5,5,5,3,white);}
  face(b,v,8,4,4); b(-1,1,9,1,3,10,gold);
  b(-9,-1,-7,9,0,7,navy);b(-2,-2,8,2,1,9,gold);v(0,0,10,aqua);
  b(-11,9,-8,11,10,8,navy); b(-7,11,-6,7,12,6,gold);
  for(let i=0;i<5;i++) b(-7,i*2+13,-5+i,6-i*2,i*2+14,5-i,navy);
  e(-8,20,0,2,2,2,shine);
});
model('queen',(b,e,v)=>{
  e(0,0,-5,8,7,11,(x,y,z)=>floor((z+12)/4)%2?dark:honey); b(-1,-1,-18,1,1,-15,dark);
  e(0,1,5,9,8,7,honey); b(-6,-4,9,6,4,11,honey);
  face(b,v,12,2,4); b(-2,-2,12,2,-2,12,dark);
  b(-6,8,2,6,10,8,gold);
  for(const x of [-5,0,5]) {b(x-1,11,3,x+1,13,7,shine);e(x,14,5,1,2,2,0xf34591);}
  e(0,10,9,2,2,1,0xff4d86);
  for(const s of sides){e(s*4,-6,4,3,2,3,0xe53772); b(5*s,-8,-1,5*s,-5,0,dark);}
});
for(const bee of [true,false]) for(let i=0;i<3;i++) {
  model((bee?'silk':'plume')+i,(b,e)=>{
    const c=bee?[ice,0xbdffff,white][i]:[navy,0x4e4696,gold][i];
    e(4,0,0,6,2,5,c); b(1,-1,4,7,1,5,bee?white:gold);
    if(!bee) for(let j=0;j<3;j++) b(1+3*j,-2,-9+j,3+3*j,0,-3,i===2?milkGold:0x8064c5);
  });
}
const milkGold=0xffe499;
model('spark',(b,e)=>e(0,0,0,1,1,1,shine));
model('gem',(b,e)=>{e(0,0,0,2,3,2,aqua);b(0,1,2,1,2,2,white);});

// 岩と樹の巨体
model('giant',(b,e,v)=>{
  b(-10,-7,-6,10,6,6,0x52627b); b(-11,5,-7,11,7,7,white);
  b(-6,7,-5,6,13,5,navy); b(-7,13,-6,7,14,6,white);
  for(const s of sides) {
    b(s*3-1,10,6,s*3+1,11,6,aqua);
    for(let i=0;i<3;i++) {const x=s*(3+i*3);b(x-1,7,-5,x+1,19-i*2,-2,ice);v(x,20-i*2,-3,white);}
    b(s*8-1,-6,6,s*8+1,4,7,navy);
  }
  e(0,0,6,6,6,2,navy);e(0,0,8,4,4,1,ice);e(0,0,9,2,2,1,white);
});
model('limb',b=>b(-3,-8,-3,3,1,3,navy));
model('fist',(b,e)=>{b(-4,-8,-4,4,1,4,0x647796);b(-5,-3,-5,5,-2,5,ice);b(-4,-8,4,4,-5,5,navy);});
model('boot',b=>{b(-4,0,-4,4,5,6,0x485571);b(-4,4,-4,4,5,6,ice);});
model('grove',(b,e,v)=>{
  e(0,0,0,12,11,10,(x,y)=>y>4?0x40823d:0x75b144);
  e(0,-1,6,9,7,4,0xffebbe);b(-6,-4,9,6,3,9,0xffebbe); face(b,v,10,0,4);
  b(-1,-3,10,1,-3,10,deep); e(0,8,-1,12,4,9,0x519838);
  for(const s of sides){e(7*s,9,5,4,3,4,0x9bd846);e(s*5,-10,1,4,2,4,0x67412c);}
});
model('branch',(b,e)=>{
  b(-1,0,-1,1,8,1,deep); b(0,5,-1,6,7,1,brown);b(5,6,-1,7,11,1,brown);
  e(6,11,0,4,2,4,0x8adc46);e(0,9,0,3,2,3,0x64b12c);
});
model('flower',(b,e)=>{e(0,0,0,3,3,2,0xff79a8);e(0,0,2,1,1,1,gold);});
model('bough',(b,e)=>{e(0,-4,0,4,6,4,brown); b(-4,-5,-4,4,-4,4,rust);e(0,0,0,5,4,5,0x8bce40);});

// 結晶と火の外周は中心に対して回転
for(const fire of [false,true]){
  const c=fire?0xff7027:0x9253d8, light=fire?0xffcb32:0xe7bbff;
  model(fire?'sun':'moon',(b,e,v)=>{
    e(0,0,0,9,9,8,c); b(-6,-3,6,6,4,7,c);face(b,v,8,1,4);
    b(-2,-3,8,2,-2,8,deep);
    for(let i=0;i<3;i++){const w=6-i*2;b(-w,7+i*3,-w,w,10+i*3,w,fire?light:gold);}
    if(fire){e(1,16,0,3,4,3,0xff7825);b(2,19,0,3,22,1,shine);}
    else {b(-6,8,4,6,10,7,gold);for(const s of sides){b(5*s-1,10,4,5*s+1,15,6,shine);e(5*s,16,5,1,2,1,ice);}}
    e(0,9,6,2,3,2,fire?white:0xff54bf); e(0,-7,0,6,3,6,light);
    if(!fire)for(const s of sides)b(6*s-1,8,-2,6*s+1,14,2,gold);
  });
  model(fire?'flare':'prism',(b,e)=>{
    e(0,0,0,3,8,3,c);b(-1,-4,3,1,5,3,light);b(-1,6,-1,1,10,1,fire?light:ice);
    b(0,9,0,0,11,0,white);
  });
}

// 甲殻の節
for(const [k,c,trim] of [['beetle',0x472135,0xff6c1a],['crab',0x326494,ice],['scorp',0x912f2e,gold]]){
  model(k,(b,e,v)=>{
    e(0,0,0,11,6,k==='beetle'?13:9,c);const z=k==='beetle'?13:9;
    b(-7,-3,z-3,7,2,z,navy);
    for(const s of sides){b(s*4-1,0,z+1,s*4+1,1,z+1,trim);v(4*s,1,z+2,white);
      for(let i=0;i<3;i++) b(5*s-1,4,-7+i*5,5*s+1,5,-6+i*5,trim);}
    b(-1,4,-7,1,6,6,trim);
    if(k==='beetle') {b(-2,1,9,2,7,12,c);b(-1,6,10,1,10,12,trim);b(-1,10,8,1,12,10,gold);for(const s of sides){b(6*s-1,3,-6,6*s+1,8,-3,0xe84919);b(6*s,9,-5,6*s,10,-4,shine);}}
    if(k==='crab')for(const s of sides){b(6*s-1,2,6,6*s+1,7,8,c);e(6*s,8,7,2,2,2,dark);v(6*s,9,9,white);}
  });
  model(k+'Arm',(b,e)=>{e(0,0,4,3,3,6,c);b(-3,-3,5,3,3,6,trim);});
  model(k+'Claw',(b,e)=>{e(0,0,3,4,4,6,trim);b(-3,-3,6,3,-1,10,c);});
}
for(const name of ['joint','jointBand']) model(name,(b,e)=>{e(0,0,2,3,3,4,0x792d30);b(-2,-2,3,2,2,4,gold);});
model('sting',(b,e)=>{e(0,0,1,3,3,3,gold);b(-1,-1,3,1,1,7,shine);});
model('pincer',(b,e)=>e(0,0,3,2,2,5,milkGold));
for(const name of ['shank','shin']) model(name,b=>{b(-1,-1,0,1,1,7,navy);b(-1,-2,6,1,1,8,deep);});
