// 自動技の短い演出。座標は発動点からの距離。すべて既存の予兆判定と箱の描画枠を通す。
import { CLARITY as C } from './data/battle/tune.js';
import { SIGNS } from './data/skillArt.js';
const {sin,cos,PI,abs,min,max}=Math, turn=PI*2;
const sparse=new Set(['mist','flame','crest','snow','thorn','burst','shards','spores','split','sun']);
const linkColors=[0xffcc53,0x82ffe1,0xddafff];
const elements=[0xff6832,0x60defe,0xb8e94a,0xbd87ff,0xffcf47,0x73f5bf];
export function drawSign(box,e,t,light){
  if(e.link){
    for(let i=0;i<3;i++){
      const a=i*turn/3+t*PI,d=.85*(1-t),s=.33*sin(PI*t);
      box(e.x+sin(a)*d,.6+t,e.z+cos(a)*d,s,s*2,s,linkColors[i],a,0,.75);
    }
    return;
  }
  const [shape,c,b,n]=SIGNS[e.id], a=e.aim;
  const k=min(1,t*7,(1-t)*3), u=1-(1-t)**3, lift=sin(PI*t);
  const r=min(e.r||1.35,C.reach), white=0xfffbe7;
  const mark=(x,y,z,w,h,d,col,ry=0,rx=0,rz=0)=>box(e.x+x,y,e.z+z,w,h,d,col,ry,rx,rz);
  const ray=(q,D,y,w,h,d,col,pitch=0,roll=0)=>mark(sin(q)*D,y,cos(q)*D,w,h,d,col,q,pitch,roll);
  const jewel=(x,y,z,S,col)=>mark(x,y,z,S,S,S*.62,col,0,C.tilt,PI/4);
  const cross=(x,y,z,S,col)=>{
    mark(x,y,z,S,S*.34,.1*k,col,0,C.tilt);
    mark(x,y,z,S*.34,S,.12*k,col,0,C.tilt);
  };
  // 雷の折れ目を接続。Y軸に沿った細長い箱を画面の左右に傾ける。
  const wire=(x,y,X,Y,w,col,z=0)=>mark((x+X)/2,(y+Y)/2,z,w,Math.hypot(X-x,Y-y)+w*.35,w,col,0,0,Math.atan2(x-X,Y-y));
  if(shape==='fork'){
    const d=t<.43?1:-1, w=.19*k, y=3.95-t*.6;
    wire(.48*d,y+.95,0,y-1,w,c);
    wire(0,y-1,.51*d,y-.85,w,white);
    wire(.51*d,y-.85,0,.18,w*1.3,b);
    if(!light)wire(.51*d,y-.85,0,.18,w*.52,white,.14);
    for(const s of [-1,1]){
      wire(0,y-1,s*.88,2,w*.62,c);
      wire(s*.88,2,s*1.27,.45,w*.46,b);
    }
    jewel(0,.27,0,.67*k,c);
    return;
  }
  if(shape==='dome'){
    // 足元と頭上に六角形。手前の支柱を省いて顔を出す。
    const D=1.19-.18*u, y=.16+1.68*u;
    for(let i=0;i<6;i++){
      const q=i*PI/3;
      ray(q,D*.866,.12,D*k,.095*k,.12,c);
      ray(q,D*.60,y+.3*u,.7*D*k,.095*k,.1,b);
      const f=q+PI/6;
      if(cos(f)>.6)continue;
      ray(f,D*.85,y*.5+.05,.1*k,Math.hypot(y-.12,.3*D),.1,c,-.25);
      if(!light)jewel(sin(f)*D*.7,y,cos(f)*D*.7,.19*k,white);
    }
    return;
  }
  const stride=light && sparse.has(shape)?2:1;
  for(let i=0;i<n;i+=stride){
    const q=i*turn/n,j=i-(n-1)/2,s=(i/stride)%2?1:-1,col=s===1?b:c;
    const f=q+t*1.55, H=sin(i*3.7+t*6), D=r*u;
    switch(shape){
      case 'mist':{
        // 葡萄色の陰、黄緑の雲、時間差で抜ける泡。
        const angle=q+.48*t, dist=r*(.42+.38*u)+.18*H;
        const x=sin(angle)*dist,z=cos(angle)*dist,h=.32+.42*t+.12*H;
        const S=(.62+.13*H)*k;
        mark(x,h,z,S*1.3,S*.66,S,i%3?0x87be40:0x9560bb,angle);
        mark(x+.25*s,h+.19,z-.14,S*.85,S*.8,S*.8,i%3?0xc2ec57:0xdd90eb,angle);
        if(!light){
          mark(x-.29*s,h-.15,z+.18,S*.77,S*.64,S*.73,0x73418d,f);
          const v=(t+i*.41)%1;
          jewel(x+.32*H,h+.33+v,z-.22,.20*k*sin(PI*v),i%2?0xecff8b:b);
        }
        break;
      }
      case 'crest':{
        // 弧状の白い波頭、後ろに走る亀裂、跳ね上がる石片。
        const R=D+.14;
        ray(q,R,.16,.69*R*k,.20*k,.24,c,-.2);
        ray(q,R+.12,.27,.62*R*k,.11*k,.12,white,-.33);
        if(!light){
          ray(q,R*.78,.05,.075*k,.06,.30*R,0xa4602e);
          ray(q+.08,R*.85,.08,.07*k,.06,.25*R,b,.12,.6);
          ray(q+.24,R*.75,.26+lift*(.51+.28*H),.24*k,.26*k,.23*k,0xbb7939,f*3);
        }
        break;
      }
      case 'flame':{
        const x=sin(q)*D,z=cos(q)*D,h=(.94+.37*H)*k;
        mark(x,.12+h*.29,z,.56*k,h*.62,.48*k,0xe53b1c,q,-.21);
        mark(x+.12*H,.15+h*.71,z,.34*k,h*.67,.33*k,0xff7814,q,.24,s*.28);
        if(!light){
          mark(x,.2+h*.32,z+.22,.29*k,h*.54,.24*k,0xffe46b,0,-.21,H*.35);
          jewel(x+.19*H,h+.09,z,.23*k,0xffb52c);
          jewel(x+H*.26,h+.38+t,z,.16*k,b);
        }
        break;
      }
      case 'snow':{
        const h=(1.12+.32*sin(q*4+1))*k, w=.47*k;
        ray(q,D,h*.43,w,h*.89,w,0x398bde,.36);
        ray(q,D+h*.20,h*.8,w*.72,h*.7,w*.72,c,.39);
        ray(q,D+h*.39,h*1.17,w*.38,h*.34,w*.38,b,.44);
        if(!light){
          ray(q+.22,D-.22,h*.23,w*.54,h*.56,w*.6,0x96edff,.82);
          jewel(sin(q)*D+.35,h+.46*t,cos(q)*D,.14*k,white);
        }
        break;
      }
      case 'thorn':{
        // 外へ突き出す三段の針。
        const L=(.49+.5*u)*k;
        ray(q,D*.74,.32,.37*k,.33*k,L,0xae6431,-.36);
        ray(q,D*.74+.42*L,.52,.24*k,.23*k,L*.73,c,-.36);
        ray(q,D*.74+.84*L,.71,.13*k,.1*k,L*.56,b,-.36);
        break;
      }
      case 'cross':{
        const x=j*(.57+.55*u),y=1.16+1.21*u+.34*cos(j*PI);
        cross(x,y,0,(i===1?.8:.52)*k,i===1?white:c);
        if(!light)for(let m=0;m<3;m++){
          const phase=(t+m/3+i*.2)%1;
          jewel(x+.34*sin(f+phase*5),.15+phase*y,.48*cos(f+m),.16*k*sin(phase*PI),m===1?b:0x49efa8);
        }
        break;
      }
      case 'pulse':{
        // 低体力の回復は二度脈打つハート。
        const h=2.12+.33*u,S=k*(.32+.066*sin(t*PI*4));
        for(const side of [-1,1]){
          mark(side*S*.58,h,0,S*1.65,S*2.66,S*.52,c,0,C.tilt,-side*.78);
          jewel(side*S*.67,h+S*.67,0,S*.91,c);
          jewel(side*.87,.46+1.44*t,0,.16*k,b);
        }
        jewel(-.20,h+.17,.07,.135*k,white);
        break;
      }
      case 'feet':{
        // 足ひれの周りを青い召喚陣が回転。
        const angle=q+.64*t, d=1.36-.46*u;
        ray(angle,d,.11,.93*k,.08,.14,c);
        ray(angle+.39,d,.12,.22*k,.09,.14,b);
        ray(angle+.78,d,.17+.24*lift,.36*k,.13,.41*k,0xffaf29,-.16);
        if(!light)for(let m=-1;m<2;m++)ray(angle+.78+m*.16,d+.22,.22+.27*lift,.12*k,.12,.19*k,b);
        jewel(sin(angle)*d,.48+t,cos(angle)*d,.18*k,white);
        break;
      }
      case 'prints':{
        const angle=a+PI,d=.6+i*.54+u*.53,S=k*(1-i*.13);
        const x=sin(angle)*d+cos(angle)*s*.21,z=cos(angle)*d-sin(angle)*s*.21;
        mark(x,.09,z,.47*S,.08,.45*S,c,angle);
        for(let l=-1;l<=1;l++)mark(x+sin(angle)*.32+cos(angle)*l*.16,.11,z+cos(angle)*.32-sin(angle)*l*.16,.12*S,.08,.18*S,b,angle);
        break;
      }
      case 'spark':{
        const d=1.3*u,y=.26+lift*(1+.38*H);
        ray(f,d,y,.22*k,.29*k,.37*k,c,-.74);
        ray(f,d-.23,y-.18,.13*k,.16*k,.35*k,b,-.74);
        if(!light)jewel(sin(f)*d,y+.26,cos(f)*d,.12*k,0xffed85);
        break;
      }
      case 'soul':{
        const x=(e.tx-e.x)*(1-u)+j*.57*k,z=(e.tz-e.z)*(1-u);
        const y=.72+1.54*lift;
        cross(x,y,z,.43*k,c);
        if(!light)jewel(x+.13*s,y-.37,z,.19*k,b);
        break;
      }
      case 'drain':{
        // 吸収の光は敵から術者へ二重らせんで戻る。
        for(let l=0;l<(light?2:5);l++){
          const v=max(0,u-l*.06),angle=q+v*turn*1.5;
          jewel((e.tx-e.x)*(1-v)+sin(angle)*.46,.87+v*.63+cos(angle)*.48,
            (e.tz-e.z)*(1-v),(.32-l*.045)*k,col);
        }
        break;
      }
      case 'echo':{
        const d=(i+1)*.65*u;
        for(let l=-2;l<=2;l++)ray(a+l*.53,d,.41+i*.31,.37*d*k,.11*k,.15,col);
        break;
      }
      case 'seal':{
        const x=sin(q)*.52*k,y=1.74+.36*u+cos(q)*.52*k;
        mark(x,y,0,.105*k,.64*k,.12,c,0,C.tilt,-q);
        jewel(x*1.39,y+.17*cos(q),.05,.16*k,b);
        break;
      }
      case 'wall':{
        const angle=a+j*.62,h=k*(1.51-.31*abs(j));
        ray(angle,1.21,h*.5,.69*k,h,.19,c);
        ray(angle,1.21,h,.7*k,.16*k,.24,b);
        if(!light)ray(angle,1.34,h*.57,.27*k,.27*k,.12,white,0,.78);
        break;
      }
      case 'sun':{
        const y=.31+.85*u;
        ray(q,.95+.46*u,y,.16*k,.14,k*(i%2?.66:1.18),col,-.5);
        if(i%2===0)cross(sin(q)*1.66,y+.32,cos(q)*1.66,.36*k,b);
        break;
      }
      case 'burst':{
        const d=1.68*u,y=.45+lift*(.74+.52*H);
        ray(q,d,y,.32*k,.27*k,.66*k,c,-.64);
        ray(q,d*.69,y*.72,.22*k,.16*k,.49*k,b,-.64);
        if(!light)ray(q,d*1.32,y+.28,.18*k,.16*k,.2*k,white,q+t*6);
        break;
      }
      case 'wisp':{
        const x=sin(f*2)*1.03,z=cos(f*2),y=1.1+.52*H;
        jewel(x,y,z,.42*k,c);
        mark(x,y+.31*k,z,.21*k,.48*k,.24*k,b,0,0,s*.38);
        for(const side of [-1,1])mark(x+side*.16,y+.04,z+.21,.09*k,.11*k,.08*k,white);
        break;
      }
      case 'orbit':{
        for(let m=0;m<(light?2:4);m++){
          const theta=q+t*4-m*.21;
          jewel(sin(theta)*D,.74+sin(theta*2)*.49,cos(theta)*D,(.31-m*.061)*k,col);
        }
        break;
      }
      case 'crown':{
        const d=1.36*k,y=.68+.71*u;
        ray(q,d,y,1.56*k,.15*k,.17,c);
        ray(q,d,y+.36*k,.31*k,.74*k,.2,c,.26);
        jewel(sin(q)*d,y+.81*k,cos(q)*d,.28*k,b);
        break;
      }
      case 'shards':{
        const d=1.7*u,angle=q+t*6;
        ray(q,d,.28+lift*(1.15+.5*H),.26*k,.86*k,.26*k,c,angle,.52);
        ray(q+.22,d*.72,.42+lift,.17*k,.52*k,.16*k,b,-angle);
        break;
      }
      case 'needle':{
        const x=j*(.68-.51*u),y=2.66-2.17*u;
        mark(x,y,0,.14*k,1.24*k,.14*k,0x783fb4,0,0,-j*.39);
        jewel(x+j*.17,y+.55*k,0,.31*k,c);
        jewel(x-j*.18,y-.61*k,0,.14*k,b);
        break;
      }
      case 'fan':{
        const d=1.8*u;
        ray(a+j*.38,d,.68,.21*k,.18,.99*k,col,-.22);
        ray(a+j*.38,d+.56*k,.8,.38*k,.16,.34*k,c,0,.78);
        break;
      }
      case 'lotus':{
        const v=.26+u*1.09;
        ray(f,v,.52,.38*k,.19,1.22*k,c,-.94+.62*u);
        ray(f+.51,v*.71,.71,.28*k,.2,.82*k,b,-1.19+.42*u);
        if(!light)jewel(sin(f)*v,.81+t,cos(f)*v,.17*k,white);
        break;
      }
      case 'feather':{
        const angle=a+PI+j*.42;
        ray(angle,.9+u,.86+.36*H,.12*k,.12,1.41*k,b,.48);
        for(let m=-1;m<=1;m++)ray(angle+.08*s,1+u+m*.32,.9+.36*H-.16*m,.43*k,.11,.24*k,c,.44,.6*s);
        break;
      }
      case 'hatch':{
        const d=.46+1.08*u;
        ray(q,d,.24+.8*lift,.43*k,.53*k,.19,c,-t*4);
        ray(q,d,.46+.8*lift,.24*k,.23*k,.18,b,0,.78);
        if(!light)jewel(sin(q)*.48,1.18+1.55*u,cos(q)*.48,.21*k,b);
        break;
      }
      case 'clock':{
        const y=1.98;
        mark(sin(q)*.69,y+cos(q)*.69,0,.12*k,.26*k,.1,col,0,C.tilt,-q);
        if(i<2){
          const angle=t*turn*(i?1:2),d=i?.26:.17;
          mark(sin(angle)*d,y+cos(angle)*d,.09,.1*k,d*2,.11,b,0,C.tilt,-angle);
        }
        break;
      }
      case 'torch':{
        const h=k*(1.34-.48*abs(j)+.19*H);
        mark(j*.31,1.52+h*.5,0,.37*k,h,.34*k,c,0,0,-j*.21);
        mark(j*.22,1.47+h*.26,.21,.25*k,h*.62,.22*k,b);
        jewel(j*.37+.15*H,1.79+h+t,0,.14*k,white);
        break;
      }
      case 'spores':{
        const d=D*(.85+.16*H);
        ray(q,d,.22+.99*lift,.31*k,.4*k,.34*k,col,f,1.1);
        ray(q,d*.77,.24+lift*.44,.14*k,.12,.71*k,0x9447b8,-.84);
        if(!light)ray(q+.17,d*1.13,.32,.21*k,.17,.22*k,c);
        break;
      }
      case 'cup':{
        ray(q,1.25-.57*u,.24+.5*u,.79*k,.19,.46*k,c,-.84);
        jewel(sin(q)*.84,.75+1.48*u+.25*H,cos(q)*.84,.26*k,b);
        break;
      }
      case 'ribbon':{
        for(let l=0;l<(light?3:6);l++){
          const d=.48+l*.34,theta=a+PI+s*(.26+.15*sin(d*3+t*7));
          ray(theta,d,.24+.14*sin(d*3),(.34-l*.04)*k,.095*k,.47,col,.21);
        }
        break;
      }
      case 'stone':{
        const h=(1.21+.26*H)*k;
        ray(q,1.06,h*.43,.81*k,h,.39,c,-.2);
        ray(q,1.02,h,.85*k,.18,.47*k,b,-.2);
        if(!light)ray(q,1.47,.22+lift*.45,.21*k,.24*k,.25,0xb47440,f);
        break;
      }
      case 'focus':{
        if(i<e.count)jewel(j*.32,1.73+.28*lift,0,.19*k,i===4?b:c);
        if(i===0)for(const side of [-1,1]){
          mark(side*.93,.94,0,.1*k,.44*k,.11,c,0,C.tilt);
          mark(side*.8,.94,0,.32*k,.09*k,.11,b);
        }
        break;
      }
      case 'twin':{
        const angle=a+s*.28;
        ray(angle,1.45*u,.7,.15*k,.16,1.52*k,c);
        for(const side of [-1,1])ray(angle+side*.08,1.45*u+.53,.7,.14*k,.15,.65*k,b,0,side*.41);
        break;
      }
      case 'drill':{
        const angle=q+t*8,d=.46*i+u;
        const x=sin(a)*d+cos(a)*cos(angle)*.41,z=cos(a)*d-sin(a)*cos(angle)*.41;
        mark(x,.69+sin(angle)*.41,z,.22*k,.22*k,.6*k,col,a);
        ray(a,d,.69,.11*k,.12,.51,b);
        break;
      }
      case 'split':{
        ray(q,.64+1.61*u,.5+lift,.62*k,.48*k,.12,col,q+t*5,.68);
        ray(q,.79+u,.64,.15*k,.14,.81*k,white,-.67);
        break;
      }
      case 'wings':{
        for(let l=0;l<4;l++){
          const x=s*(.54+l*.31),y=.76+u*(.52+l*.24);
          mark(x,y,0,.32*k,(1.16-.18*l)*k,.18,c,0,C.tilt,-s*.62);
          jewel(x,y-.32+.07*l,0,.21*k,b);
        }
        break;
      }
      case 'halo':{
        const y=1.71+.76*u;
        ray(q,.86,y,.99*k,.11*k,.12,b);
        jewel(sin(f)*1.2,y-u*(.69+.49*H),cos(f)*1.2,.24*k,c);
        break;
      }
      case 'prism':{
        const d=.63+u;
        ray(f,d,.82+.47*H,.35*k,.77*k,.35*k,elements[i],-.49,.62);
        jewel(sin(f)*d,1.28+.47*H,cos(f)*d,.16*k,white);
        break;
      }
    }
  }
}
