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
export function drawFinale(box,e,t,light){
  const {id,x,z,r}=e;
  const phase=t*PI, wave=sin(phase), fade=min(1,(1-t)*4), u=1-(1-t)**3;
  const n=light?8:16;
  const radial=(a,d,y,w,h,l,c,tilt=0)=>box(x+sin(a)*d,y,z+cos(a)*d,w,h,l,c,a,tilt);
  switch(id){
    case 'blast':
      for(let i=0;i<n;i++){
        const a=i*2*PI/n, d=.44+r*u*.81, s=(.34+.13*sin(i*7))*fade;
        radial(a,d,.25+wave*(i%2?1.45:.72),s,s*1.35,s,i%2?0xff7327:gold,t*7);
        radial(a,d*.81,.15+.76*wave,.22*fade,.23*fade,1.18*fade,white,-.15);
        if(!light)radial(a,1.6*u,.72+1.7*u,.41*fade,.48*fade,.45*fade,i%2?0xf68c47:0x9d6251,t*4);
      }
      break;
    case 'quake': case 'silverBreath': {
      const ice=id==='silverBreath';
      for(let i=0;i<n;i++){
        const a=i*2*PI/n, d=r*(i%2?.8:.49);
        const lift=max(0,sin(min(1,max(0,(t-(i%2)*.12)*1.14))*PI));
        const h=lift*(ice?2.35:1.42)*(.78+.2*sin(7*i));
        const w=(ice?.39:.65)*fade;
        radial(a,d,h*.46,w,h,w,ice?0x51baff:0x9f6748,-.26);
        radial(a,d+h*.13,h*.94,w*.91,h*.26,w*.88,ice?0xb0f4ff:0xd99d5e,-.36);
        if(ice)radial(a,d+h*.17,h*1.14,w*.45,h*.28,w*.5,white,-.36);
        else radial(a,d*.72,.09,.12*fade,.08,d*.61*fade,gold);
      }
      break;
    }
    case 'heal': case 'bloom': {
      const poison=id==='bloom', petals=light?6:10;
      for(let i=0;i<petals;i++){
        const a=i*2*PI/petals, d=(poison?r*.62:1.61)*u;
        const w=(poison?.68:.4)*fade, bend=(1-u)*1.04+.18;
        for(let j=0;j<3;j++){
          const h=.22+wave*(.28+j*.35);
          radial(a,d*(.33+.31*j),h,w*(j===1?1.3:.76),w*.42,d*.4*fade,
            poison?[0x769431,0xa356bd,0xf0a0dc][j]:[0x4fb88b,0x99f8c0,white][j],-bend);
        }
        if(poison)radial(a,d+.45,1.7*u+.34*sin(i),.2*fade,.23*fade,.2*fade,0xccec49,t*4);
        else if(i%2===0){
          const px=x+sin(a)*1.25,pz=z+cos(a)*1.25;
          box(px,riseHeight(i,u),pz,.5*fade,.14,.12,mint);
          box(px,riseHeight(i,u),pz,.14,.61*fade,.13,white);
        }
      }
      break;
    }
    case 'barrier': case 'counterEcho':
      for(let i=0;i<8;i++){
        const a=i*PI/4+(1-u)*1.3, radius=id==='barrier'?1.34*u:2.7-1.55*u;
        const y=.18+u*(i%2?1.08:.61);
        shield(box,x+sin(a)*radius,y,z+cos(a)*radius,a,fade*(id==='barrier'?1.38:1),id==='barrier'?blue:0xda7937);
      }
      break;
    case 'gale': case 'inferno': case 'vortex': {
      const pull=id==='vortex', fire=id==='inferno', count=light?3:5;
      for(let i=0;i<count;i++)for(let j=0;j<7;j++){
        const a=2*PI*i/count+j*.17+t*(pull?-5:4);
        const d=pull?(.42+max(0,1-t*2.21)*r)*(.58+j*.07):fire?r*(.74-.038*j)*u:1.12+j*.18;
        const y=.22+j*(fire?.37:.23)*wave;
        const c=fire?[0xff5a24,0xff9330,gold,white][Math.floor(j/2)]:pull?(j%2?lilac:0x8055bb):(j%2?mint:white);
        radial(a,d,y,fade*(fire?.48:.54),fade*(fire?.46:.15),fade*.22,c,-.32);
      }
      break;
    }
    case 'thunderCall': {
      const dx=e.tx-x,dz=e.tz-z;
      for(let i=0;i<7;i++)box(e.tx+(i%4-1.5)*.63,3.46+(i>3?.41:0)+.16*sin(i*5),e.tz+.38*sin(i),1.04*fade,.76*fade,1.16*fade,i>3?0x907fad:0x574a7e);
      for(let j=0;j<8;j++){
        const ox=sin(j*4)*.16, y=.26+j*.42;
        box(x+dx+ox,y,z+dz,.19*fade,.62,.17*fade,j%2?white:gold,0,0,(j%2?1:-1)*.54);
        if(j<5)box(e.tx-ox,y,e.tz+.27,.1*fade,.51,.13*fade,blue,0,0,-.41);
        if(j<4)for(const side of [-1,1])box(e.tx+side*(.27+j*.27),2.4-j*.31,e.tz,.11*fade,.52,.12*fade,gold,0,0,side*.74);
      }
      break;
    }
    case 'starBless': case 'starfall': {
      const count=id==='starBless'?6:1;
      for(let i=0;i<count;i++){
        const a=i*PI/3+t, falling=count===1;
        const drop=falling?min(1,t*3):u;
        const d=falling?0:1.9-.84*u, y=falling?.36+4.3*(1-drop):.36+1.71*u;
        const px=x+sin(a)*d-(falling?(1-drop)*.85:0),pz=z+cos(a)*d;
        star(box,px,y,pz,fade*(falling?.61:.38),a,gold);
        if(falling&&t<.45)for(let j=1;j<5;j++)box(px-.09*j,y+.39*j,pz,.2*fade,.36,.18*fade,j%2?white:gold,0,0,.2);
      }
      break;
    }
    case 'march': {
      // 奥から手前へ進む精霊の足跡と隊旗。召喚体の当たりは変えない。
      for(let i=0;i<(light?3:5);i++){
        const lane=i%2?-1:1, dx=(i-(light?1:2))*.82, dz=(u-.5)*3.7-Math.abs(dx)*.65;
        const px=x+cos(e.aim)*dx+sin(e.aim)*dz,pz=z-sin(e.aim)*dx+cos(e.aim)*dz;
        const y=.38+.29*Math.abs(sin(phase*3+i));
        box(px,y,pz,.085*fade,y*2,.085*fade,gold);
        box(px+lane*.21*fade,y*2,pz,.44*fade,.36*fade,.08,i%2?lilac:blue,0,0,.2*sin(t*9+i));
        star(box,px,y*2+.25,pz,.19*fade,t,gold);
        for(let j=0;j<3;j++)box(px+lane*.15*(j%2)-sin(e.aim)*j*.31,.1,pz-cos(e.aim)*j*.31,.18*fade,.08,.23*fade,white,e.aim);
      }
      break;
    }
    case 'guardianSpirit':
      for(let i=0;i<6;i++){
        const a=i*PI/3, d=1.87-.95*u;
        radial(a,d,.19+u,.26*fade,1.8*wave,.28*fade,i%2?lilac:blue);
        star(box,x+sin(a)*d,.62+2*u,z+cos(a)*d,.34*fade,a,i%2?gold:white);
      }
      break;
    case 'lance': {
      const L=Math.max(2.3,Math.hypot(e.tx-x,e.tz-z)), a=Math.atan2(e.tx-x,e.tz-z);
      radial(a,L*.5,.83,.22*fade,.22*fade,L,white);
      for(const side of [-1,1]){
        const d=L-.45;
        box(x+sin(a)*d+side*cos(a)*.27,.83,z+cos(a)*d-side*sin(a)*.27,.21*fade,.32*fade,1.32,gold,a-side*.48);
      }
      star(box,e.tx,.81,e.tz,1.15*fade,t*3,white);
      break;
    }
    case 'torrent':
      for(let i=0;i<n;i++){
        const a=i*2*PI/n+e.count*.23, d=r*u;
        radial(a,d,.19+wave*.43,d*4/n*fade,.16,.35*fade,white,-.6);
        radial(a,d*.9,.2,.22*fade,wave*(.52+.4*e.count),.22*fade,e.count===2?gold:0xbad2ec);
      }
      break;
    case 'aurora':
      for(let i=0;i<n*2;i++){
        const a=2*PI*i/(n*2)+t*1.5;
        const y=.25+u*1.85+.45*sin(a*3+t*5);
        for(let j=0;j<3;j++)radial(a,1.96+.16*j,y+j*.29,.42*fade,.34*fade,.11,[mint,blue,lilac][j]);
      }
      break;
  }
}
function riseHeight(i,u){return .38+1.59*u+.28*sin(i);}
