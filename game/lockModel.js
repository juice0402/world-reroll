// 鎖と錠前の箱組み。奥行きのある面を正投影し、小さな部品だけ初回に焼き付ける。
// 横向きの環は奥半分と手前半分を別々に描き、正面の環に通す。WebGLの画面は増やさない。
const brass = ['#54301b','#97511f','#d78a32','#ffcc64','#ffedaa','#fffadd'];
const bronze = ['#24161b','#573225','#985631','#c67d35','#f4b44f','#ffde87'];
const gold = ['#824419','#bf7022','#efab3d','#ffdc75','#fff2ae','#ffffeb'];
const ink = ['#100f19','#1d1921','#26222b','#383039','#59444a','#936c4c'];

function part(w, h, paint) {
  const pic = document.createElement('canvas');
  pic.width = w * 3; pic.height = h * 3;
  const c = pic.getContext('2d');
  c.scale(3,3); c.translate(w/2,h/2); paint(c);
  // 落ち影も部品に焼き、毎フレームのぼかし処理を避ける。
  c.resetTransform(); c.globalCompositeOperation='destination-over';
  c.shadowColor='rgba(22,9,20,.55)'; c.shadowBlur=w>40?8:3;
  c.shadowOffsetY=w>40?10:4;
  c.drawImage(pic,0,0);
  return pic;
}
export function place(c, pic) {
  c.drawImage(pic,-pic.width/6,-pic.height/6,pic.width/3,pic.height/3);
}

// 箱の長辺に沿う面・厚み・面取りの反射。横を向くほど側面が広く見える。
function block(c, x, y, w, h, m, depth=1.7, a=0) {
  c.save(); c.translate(x,y); c.rotate(a);
  c.translate(-w/2,-h/2);
  const b = Math.min(w/4,h/4,1.15);
  c.fillStyle=m[0]; c.fillRect(-.25,-.25,w+.5,h+depth+.6);
  c.fillStyle=m[1]; c.fillRect(0,0,w,h+depth);
  const f=c.createLinearGradient(0,0,w*.28,h);
  f.addColorStop(0,m[4]); f.addColorStop(.45,m[3]); f.addColorStop(.8,m[2]); f.addColorStop(1,m[3]);
  c.fillStyle=f; c.fillRect(0,0,w,h);
  c.fillStyle=m[5]; c.fillRect(0,0,w,b*.64);
  c.fillStyle=m[4]; c.fillRect(0,0,b,h-b);
  c.fillStyle=m[1]; c.fillRect(0,h-b,w,b);
  c.fillStyle=m[2]; c.fillRect(w-b,0,b,h-b);
  c.restore();
}

// 左右の短辺、上下の長辺、隅の斜めの角材で1環を組む。
function link(half) {
  return part(34,26,c=>{
    const edge=half!==0, r=edge ? .43 : 1.04, t=edge?2.05:1.6;
    if (edge) {
      c.beginPath(); c.rect(-17,half<0?-13:0,34,13); c.clip();
    }
    for(const s of [-1,1]) {
      block(c,s*11,0,4.2,9*r+1,brass,t);
      for(const k of [-1,1]) {
        block(c,s*9.55,k*4.65*r,5.5,3.8, k>0?brass:gold,t*.68,-s*k*Math.atan(r));
      }
    }
    for(const s of [-1,1]) {
      const y=s*6*r;
      block(c,0,y,17,edge?3.35:3.95, s>0?brass:gold,t);
      c.fillStyle=s<0?'#fffaca':'#ffe18e'; c.fillRect(-6,y-1.45,4.5,1);
    }
  });
}

// 段差を付けて重ねた八角の地金。上面と左右の斜面を別の光で縁取る。
function plate(c,x,y,w,h,corner,m,b,depth=0) {
  const hw=w/2, hh=h/2, d=corner;
  const rim=(i,z)=>[
    [-hw+d,-hh+i+z],[hw-d,-hh+i+z],[hw-i,-hh+d+z],[hw-i,hh-d+z],
    [hw-d,hh-i+z],[-hw+d,hh-i+z],[-hw+i,hh-d+z],[-hw+i,-hh+d+z]
  ];
  function face(points,colour) {
    c.fillStyle=colour; c.beginPath();
    for(const p of points)c.lineTo(...p);
    c.closePath();c.fill();
  }
  c.save();c.translate(x,y);
  const front=rim(0,0), inner=rim(b,0);
  if(depth) {
    const back=rim(0,depth);face(back,m[0]);
    for(let i=2;i<=6;i++)face([front[i],back[i],back[i+1],front[i+1]],m[i===4?0:1]);
  }
  const g=c.createLinearGradient(-hw,-hh,hw*.5,hh);
  for(const [v,k] of [[0,4],[.28,3],[.47,2],[.64,3],[1,2]])g.addColorStop(v,m[k]);
  face(front,g);
  [5,4,2,1,1,2,4,5].forEach((k,i)=>{
    const j=(i+1)%8;face([front[i],front[j],inner[j],inner[i]],m[k]);
  });
  c.restore();
}

function shackle(c) {
  for(const s of [-1,1]){
    block(c,15*s,s<0?-18:-23,8,s<0?32:22,brass,2);
    block(c,12*s,-34,8,10,gold,1.7,-s*.78);
  }
  block(c,0,-37,19,8,gold);
  for(const s of [-1,1])block(c,s*15,-16,8,3,bronze,.7);
}

function casework(c) {
  // 接合金具から錠の中心まで、焦げ茶の地金、金縁、黒い象嵌の順。
  for(const s of [-1,1]){
    plate(c,s*32,3,18,29,4,bronze,2,3);
    block(c,s*36,2,5,26,brass,2);
    block(c,s*15,-15,13,9,bronze,1);
    block(c,s*15,-18,12,4,gold,.8);
  }
  plate(c,0,3,64,42,6,bronze,3,5);
  plate(c,0,2,62,40,5,brass,2.5,2);
  plate(c,0,2,55,33,4,ink,1.7,1);
  for(const s of [-1,1]){
    block(c,s*23,2,6,33,brass,1);
    for(const t of [-1,1]) {
      plate(c,s*23,2+t*10,4.5,4.5,1.2,bronze,.7,1);
      block(c,s*23,2+t*10,2.6,2.6,gold,.4);
      block(c,s*16.5,2+t*5,2.1,8,brass,.5,s*t*.67);
    }
  }
  c.save();c.translate(0,2);c.rotate(Math.PI/4);
  plate(c,0,0,33,33,3,bronze,2,2);
  plate(c,0,0,31,31,3,gold,2.2);
  plate(c,0,0,25,25,2,ink,1);
  plate(c,0,0,22,22,2,brass,1);
  c.restore();
  // 沈んだ鍵穴と下の照り返し
  for(const y of [1,0]){
    c.fillStyle=y?'#fff0a3':'#241722';
    for(const [w,h,py] of [[6,10,-1],[10,6,-1],[4,9,6],[7,2,10]]) c.fillRect(-w/2,y+py-h/2,w,h);
  }
}

export function forgeLock() {
  return { front:link(0), back:link(-1), near:link(1), arch:part(54,96,shackle), body:part(92,76,casework) };
}
