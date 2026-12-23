// 必殺技。判定に合わせて現れ、余韻では一つずつ小さくなる立体。
const {sin,cos,PI,max,min}=Math;
const white=0xfff9e2, gold=0xffbe43, blue=0x64d6ff, mint=0x75edbf, lilac=0xc495ff;
function star(box,x,y,z,s,angle,c) {
  box(x,y,z,s*.35,s*1.6,s*.34,c,angle,0,.3);
  box(x,y,z,s*1.2,s*.32,s*.34,c,angle,0,.3);
  box(x,y,z,s*.56,s*.58,s*.58,white,angle,0,.78);
}
function shield(box,x,y,z,a,s,c) {
  box(x,y,z,.52*s,.59*s,.12*s,c,a);
  box(x,y-.31*s,z,.32*s,.24*s,.12*s,c,a);
  box(x,y+.26*s,z,.61*s,.1*s,.16*s,white,a);
  box(x,y,z,.17*s,.34*s,.15*s,gold,a);
}
export function drawBuffs(box,p,time,light) {
  if(p.down)return;
  const {x,z}=p.pos;
  if(p.bless>time) for(let i=0;i<3;i++){
    const a=time*1.7+i*PI*2/3;
    star(box,x+sin(a)*.84,1.12+.14*cos(a*2),z+cos(a)*.84,.21,a,gold);
  }
  if(p.ctrT>time) for(let i=0;i<p.ctr;i++){
    const a=time+i*PI*2/p.ctr;
    shield(box,x+sin(a)*.96,.57,z+cos(a)*.96,a,.72,0xd58d35);
  }
  if(p.galeT>0) for(let i=0;i<(light?3:6);i++){
    const a=time*7+i*2.4;
    box(x+.74*sin(a),.18+i*.12,z+.74*cos(a),.46,.07,.09,i%2?white:mint,a);
  }
}
// 守護の大精霊に王冠と、歩調に合わせて上下する氷の翼。
export function guardian(box,g) {
  const {x,y,z,a,s,t}=g;
  const part=(dx,h,d,w,l,c,r=0)=>box(x+dx*cos(a),y+h*s,z-dx*sin(a),w*s,l*s,d*s,c,a,0,r);
  part(0,.6,.25,.32,.065,gold);
  for(let i=-1;i<=1;i++)part(i*.124,.655,.084,.069,i?.12:.2,i?gold:blue,-i*.23);
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const h=.25+i*(.065+.03*sin(t*6));
    part(side*(.2+.074*i),h,.12,.082,.26-i*.033,i%2?white:blue,-side*.48);
  }
}
// 色の配列は毎こま作らない。すべて既存の一括描画と予兆の除外を通す。
const flame=[0xe5371a,0xff801c,gold,white], sky=[mint,blue,lilac], sides=[-1,1];
const tau=2*PI;
export function drawFinale(box,e,t,light){
  const {id,x,z,r,tx,tz}=e;
  const u=1-(1-t)**3, wave=sin(t*PI), fade=min(1,(1-t)*3.5), lift=wave*fade;
  const n=light?6:12;
  // 同じ方向の段を重ねる時は三角関数を使い回す。手前中央だけ低くする。
  let angle,dx,dz,front;
  const ray=(a,d,y,w,h,l,c,tilt=0,roll=0)=>{
    if(a!==angle){
      angle=a;dx=sin(a);dz=cos(a);
      front=dz>0 && id!=='lance' && id!=='starfall'?min(1,.24+1.43*Math.abs(dx)):1;
    }
    box(x+dx*d,y*front,z+dz*d,w,h*front,l,c,a,tilt,roll);
  };
  // 両翼を奥から開く。手前中央はプレイヤーのために空ける。
  function wings(color,high){
    const m=light?4:7;
    for(const side of sides)for(let j=0;j<m;j++){
      const q=j/m, a=.34+.68*q, y=high+wave*(.5+1.85*q*q);
      const px=x+side*(.84+q*2.44*u);
      box(px,y,z-.56,.51*fade,(1.2-.48*q)*lift,.32*fade,j%2?white:color,0,0,-side*a);
      if(!light)box(px+side*.28,y+.25,z-.62,.3*fade,.84*lift,.24*fade,gold,0,0,-side*a);
    }
  }
  // 同じ技が最大8体に出る。地面に着いたら尾を放射状の破片に切り替える。
  if(id==='starfall'){
    const fall=max(0,1-3*t), px=x-fall*1.7, y=.48+fall*5;
    star(box,px,y,z,fade*(.86+.34*wave),t*2,gold);
    const m=light?4:8;
    for(let i=0;i<m;i++){
      const a=i*tau/m;
      if(fall){
        const h=i*.44;
        box(px-h*.34,y+h,z,.46-.04*i,1.13,.36,i%2?white:gold,0,0,.33);
      }else ray(a,.54+1.3*(t-.33),.3+wave*.31,.18*fade,.18*fade,1.24*fade,i%2?gold:white,-.47);
    }
    return;
  }
  // 短い金の四方印。多段技の二発目以降では重ねない。
  if(!light && t<.36 && (id!=='torrent'||!e.count)){
    const k=1-t/.36;
    for(let i=0;i<4;i++){
      const a=i*PI/2+PI/4;
      ray(a,1.12+1.36*u,.12,.38*k,.13,.38*k,gold,0,.78);
      ray(a,1.7+1.36*u,.12,.14*k,.12,1.16*k,white);
    }
  }
  switch(id){
    case 'blast':
      // 白熱した先端、赤い根元、弾ける火山弾。
      for(let i=0;i<n;i++){
        const a=(i+.5)*tau/n, d=r*(.53+.3*(i%2))*u, h=(1.2+1.53*(i%2))*lift;
        ray(a,d,.16+h*.43,.77*fade,h,.85*fade,flame[0],-.51);
        ray(a,d+.27*h,.16+h*.83,.58*fade,h*.66,.6*fade,flame[1],-.55);
        ray(a,d+.47*h,.16+h*1.18,.34*fade,h*.47,.42*fade,white,-.57);
        ray(a,d*.72,.17,.28*fade,.14,d*.66*fade,gold);
        if(!light)ray(a+.21,d*.92,3.6*wave,.43*fade,.46*fade,.46*fade,gold,t*8,.8);
      }
      break;
    case 'quake': case 'silverBreath': {
      const ice=id==='silverBreath';
      for(let i=0;i<n;i++){
        const a=(i+.5)*tau/n,d=r*(i%2?.79:.49);
        const h=max(0,sin(PI*max(0,t-(i%2)*.11)*1.12))*(ice?3.85:2.07)*(.8+.2*sin(i*7));
        const w=(ice?.62:1.06)*fade;
        ray(a,d,h*.46,w,h,w,ice?0x288ee7:0x88412c,-.29);
        ray(a,d+h*.15,h*.96,w*.93,h*.31,w*.91,ice?blue:0xe59346,-.35);
        ray(a,d*.71,.1,.17*fade,.09,d*.62*fade,ice?white:gold);
        if(ice)ray(a,d+h*.24,h*1.23,w*.52,h*.33,w*.56,white,-.39);
        else ray(a+.17,d+.3,h*1.4,w*.39,w*.55,w*.4,0xffb342,t*7,.6);
        if(!light)ray(a+.12,d-.28,.56*h,.14*fade,h*.78,.21*fade,ice?white:gold,-.48);
      }
      break;
    }
    case 'heal':
      wings(mint,.74);
      for(let i=0;i<(light?4:8);i++){
        const a=i*PI/(light?2:4)+t, d=1.4+u*.84, y=.3+u*(1.25+.66*sin(i*7));
        const px=x+sin(a)*d,pz=z+cos(a)*d;
        box(px,y,pz,.66*fade,.2*fade,.17,mint);
        box(px,y,pz,.2*fade,.77*fade,.18,white);
      }
      break;
    case 'bloom':
      for(let i=0;i<n;i++){
        const a=(i+.5)*tau/n, d=r*.71*u, bend=(1-u)*1.08+.24;
        ray(a,d*.53,.23,.68*fade,.18,d*.76*fade,0x8cbd24,-.14);
        ray(a,d*.81,.27+.37*wave,1.12*fade,.42*fade,d*.65*fade,0x8b33ab,-bend);
        ray(a,d*1.08,.24+wave,.76*fade,.36*fade,d*.41*fade,0xff83db,-bend-.2);
        ray(a,d,.42+u*(1.85+.64*sin(i)),.32*fade,.36*fade,.32*fade,0xd2fc39,t*4);
        if(!light)ray(a+.26,d*.68,.67+wave,.4*fade,1.27*lift,.43*fade,lilac,-.49);
      }
      break;
    case 'barrier': case 'counterEcho': {
      const wall=id==='barrier', m=light?4:8;
      for(let i=0;i<m;i++){
        const a=(i+.5)*tau/m+(1-u)*.44, d=wall?2.13*u:3.45-1.64*u;
        const y=(.36+wave*(wall?.73:.4))*(cos(a)>0?min(1,.24+1.43*Math.abs(sin(a))):1);
        shield(box,x+sin(a)*d,y,z+cos(a)*d,a,fade*(wall?1.86:1.46),wall?blue:0xde5627);
        if(wall){
          ray(a,d,.18+wave*1.94,d*tau/m,.16*fade,.22,gold);
          ray(a,d,.18+wave*2.25,.32*fade,.48*fade,.32*fade,white,0,.78);
        }else for(const s of sides)ray(a+s*.11,d+.63*u,y,.21*fade,.19,1.54*fade,gold,-.46,s*.5);
      }
      break;
    }
    case 'gale': case 'inferno': case 'vortex': {
      const pull=id==='vortex', fire=id==='inferno', arms=light?3:5, steps=light?6:9;
      for(let i=0;i<arms;i++)for(let j=0;j<steps;j++){
        const q=j/steps,a=tau*i/arms+q*(fire?1.22:2.37)+t*(pull?-5:4);
        const d=pull?1.04+(1-t)**3*r*(1-q*.82):fire?r*(.77-q*.31)*u:1.4+q*1.82;
        const y=.22+(fire?3.9:pull?1.22:2.54)*q*wave;
        const c=fire?flame[Math.floor(q*4)]:pull?(j%2?lilac:0x6930cb):(j%3?mint:white);
        const w=(fire?1.12-.58*q:.91)*fade;
        ray(a,d,y,w,fade*(fire?.95-.45*q:pull?.32:.18),fade*(fire?.55:.38),c,-.37,.34);
      }
      if(!light)for(let i=0;i<8;i++)ray(i*PI/4-t,1.43+u*.25,.23,.86*fade,.12,.26,fire?gold:pull?lilac:white);
      break;
    }
    case 'thunderCall': {
      const m=light?5:9;
      for(let i=0;i<m;i++)box(tx+(i%5-2)*.82,4.4+(i>4?.62:0)+.22*sin(i*5+t*5),tz+.38*sin(i),1.36*fade,.94*fade,1.24*fade,i>4?0x907fad:0x4a407e);
      for(let j=0;j<8;j++){
        const y=.33+j*.54, s=j%2?1:-1;
        box(tx,y,tz,(.22+.22*wave)*fade,.94*fade,.31*fade,j%2?white:gold,0,0,s*.65);
        if(!light)box(tx+.21,y,tz+.15,.13*fade,.89*fade,.14,blue,0,0,s*.65);
        if(j<4)for(const side of sides)box(tx+side*(.38+j*.39),3.22-j*.47,tz,.22*fade,.81*fade,.22*fade,gold,0,0,side*.72);
      }
      if(!light)for(let i=0;i<8;i++){
        const a=i*PI/4;
        box(tx+sin(a)*u*1.55,.29,tz+cos(a)*u*1.55,.19*fade,.23,1.67*fade,white,a,-.28);
      }
      break;
    }
    case 'starBless':
      for(let i=0;i<6;i++){
        const a=i*PI/3+t, d=3.26-1.26*u,y=.51+u*(1.69-1.06*cos(a));
        const mid=a+PI/6, slope=1.06*u*sin(mid);
        star(box,x+sin(a)*d,y,z+cos(a)*d,fade*(i%2?.51:.72),a,gold);
        box(x+sin(mid)*d*.866,y+slope*.5,z+cos(mid)*d*.866,
          Math.sqrt(d*d+slope*slope)*.94,.12*fade,.11,white,mid,0,Math.atan2(slope,d));
        if(!light)box(x+sin(a)*d,y*.5,z+cos(a)*d,.14*fade,y,.13,gold);
      }
      break;
    case 'march': {
      const m=light?3:5;
      for(let i=0;i<m;i++){
        const lane=i%2?-1:1, dx=(i-(m-1)/2)*1.18, dz=(u-.5)*5-Math.abs(dx)*.62;
        const px=x+cos(e.aim)*dx+sin(e.aim)*dz,pz=z-sin(e.aim)*dx+cos(e.aim)*dz;
        const y=(1.53+.4*Math.abs(sin(t*PI*3+i)))*(1-.58*min(1,max(0,pz-z)*2)*max(0,1-Math.abs(px-x)));
        box(px,y*.5,pz,.12*fade,y,.12*fade,gold);
        box(px+lane*.39*fade,y-.36,pz,.81*fade,.72*fade,.13,i%2?lilac:blue,0,0,.23*sin(t*9+i));
        box(px+lane*.39*fade,y-.36,pz+.1,.28*fade,.28*fade,.12,white,0,0,.78);
        star(box,px,y+.17,pz,.36*fade,t,gold);
        for(let j=0;j<3;j++)box(px+lane*.22*(j%2)-sin(e.aim)*j*.44,.1,pz-cos(e.aim)*j*.44,.31*fade,.08,.36*fade,white,e.aim);
      }
      break;
    }
    case 'guardianSpirit':
      wings(blue,1.32);
      box(x,2.69*u,z-.8,1.76*fade,.27*fade,.36,gold);
      for(let i=-2;i<=2;i++){
        const h=i%2?.49:i?.78:1.24;
        box(x+i*.37*fade,(2.68+h*.5)*u,z-.8,.28*fade,h*fade,.29,i?gold:blue,0,0,-i*.14);
      }
      star(box,x,3.96*u,z-.8,.54*fade,t,gold);
      break;
    case 'lance': {
      const L=Math.hypot(tx-x,tz-z), a=L?Math.atan2(tx-x,tz-z):e.aim;
      const reach=max(L,.12);
      ray(a,reach*.5,.85,.42*fade,.4*fade,reach,white);
      for(const side of sides){
        const off=side*(.29+.23*wave);
        box(x+sin(a)*L*.5+cos(a)*off,.82,z+cos(a)*L*.5-sin(a)*off,.21*fade,.22,reach,gold,a);
        for(let i=1;i<=(light?2:5);i++){
          const d=L*i/(light?3:6);
          box(x+sin(a)*d+cos(a)*off,.84,z+cos(a)*d-sin(a)*off,.21*fade,.29*fade,1.25*fade,blue,a-side*.73);
        }
      }
      star(box,tx,.93,tz,1.57*fade,t*3,white);
      for(let i=0;i<n;i++){
        const q=i*tau/n;
        box(tx+sin(q)*1.52*u,.84+lift,tz+cos(q)*1.52*u,.21*fade,.19,1.8*fade,gold,q,-.65);
      }
      break;
    }
    case 'torrent':
      for(let i=0;i<n;i++){
        const a=i*tau/n+e.count*.27, d=r*u;
        ray(a,d,.19+wave*.53,d*5.5/n*fade,.29,.48*fade,white,-.6);
        const h=lift*(1.02+.73*e.count);
        ray(a,d*.87,h*.5,.42*fade,h,.39*fade,e.count===2?gold:0xbad2ec,-.38);
        if(!light)ray(a,d*.68,.16,.16*fade,.15,d*.5*fade,e.count===2?gold:white);
      }
      break;
    case 'aurora': {
      // 従来の三段の点を縦長の光幕に。前側を低くして音符が浮く余白を残す。
      const m=light?12:24;
      for(let i=0;i<m;i++){
        const a=tau*i/m+t*.7, h=(1.91-1.28*cos(a)+.56*sin(a*3+t*5))*lift;
        ray(a,2.76,.16+h*.5,16.3/m*fade,h,.19,sky[Math.floor(i*6/m)%3],-.14);
        if(!light)ray(a,2.76+h*.07,.16+h,16.3/m*fade,.16,.22,white);
      }
      for(let i=0;i<4;i++){
        const a=tau*i/4+t, px=x+sin(a)*2.2,pz=z+cos(a)*2.2,y=.56+u*(1.63-.76*cos(a));
        box(px,y,pz,.42*fade,.31*fade,.31*fade,gold,0,0,.42);
        box(px+.16*fade,y+.39*fade,pz,.12*fade,.8*fade,.13,white);
        box(px+.29*fade,y+.73*fade,pz,.35*fade,.18*fade,.14,gold,0,0,-.32);
      }
      break;
    }
  }
}
