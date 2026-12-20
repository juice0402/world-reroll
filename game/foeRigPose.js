import './data/legendRig.js';
// 48：部位の回転は親の座標系内。+Zが正面、正のpitchで鼻先が上がる。
import { RIG } from './data/tune.js';
const {sin,cos,PI,hypot,acos,atan2,min,max}=Math, T=PI*2;
const clamp=x=>min(1,max(0,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const sides=[-1,1];
const I=[1,0,0,0,1,0,0,0,1,0,0,0];
function vec(m,x,y,z){return [x*m[0]+y*m[3]+z*m[6],x*m[1]+y*m[4]+z*m[7],x*m[2]+y*m[5]+z*m[8]]}
function pt(m,x,y,z){let p=vec(m,x,y,z);return [p[0]+m[9],p[1]+m[10],p[2]+m[11]]}
function joint(m,x=0,y=0,z=0,p=0,r=0,b=0){
 let a=cos(p),s=sin(p),c=cos(r),d=sin(r),e=cos(b),f=sin(b);
 return [...vec(m,c*e-d*s*f,a*f,-d*e-c*s*f),...vec(m,-c*f-d*s*e,a*e,d*f-c*s*e),...vec(m,d*a,s,c*a),...pt(m,x,y,z)]
}
export {pt};
// 歩幅の前半は足を地面に置く。後半で次の接地点へ運ぶ。
function beast(key,S,add) {
  const {t,step,wind,hit,rear,slam,air,hurt,sniff,gait}=S;
  const boar=key==='bossBoar', fox=key==='bossFennec', kind=fox?'fox':'hare';
  const breath=sin(4*t), phase=T*step;
  const lift=.17*breath+.26*gait*sin(2*phase)-wind*(boar ? .74:2)-slam*1.36-.45*hurt;
  const angle=.427*rear-.044*wind-.05*slam+.035*hurt+(boar?0:air*.13);
  const pivot=joint(I,0,14+lift,-9,angle), body=joint(pivot,0,0,9);
  const head=joint(body,0,boar?1:3,8,-.06+.03*breath-.215*wind-.13*hit+.16*rear-.15*slam+.2*hurt-.1*sniff,
    sniff*.19*sin(15*t)+hurt*.14,-.025*breath+.16*hurt);
  add(boar?'body':kind+'Body',body); add(boar?'head':kind+'Head',head);
  if(boar) {
    add('mane',joint(body,0,0,0,.025*breath+.058*gait*sin(2*phase)-.09*slam));
    add('tail',joint(body,0,0,-15,0,.46*sin(7*t)+.18*sin(phase)));
  } else if(fox) add('brush',joint(body,0,0,-9,-.09+.14*sin(5*t)));
  for(const q of sides) {
    if(boar) add('horn'+q,head);
    const twitch=max(0,sin(t*6+q*.28))**12;
    add(boar?'ear'+q:kind+'Ear',joint(head,q*(boar?6:4),5,2,-.18+.3*hit+.18*hurt,0,-q*((boar ? .43:.2)+.05*breath+.4*twitch)));
    if(fox) add('brush',joint(body,q*3,-1,-8,-.2+.13*sin(t*4+q),-q*(.55+.34*air+.07*breath)));
    else if(!boar) add('scarf',joint(body,q*7,1,4,-.25+.21*sin(t*7+q),-q*.35));
    for(const front of [false,true]){
      const hx=q*(boar?6:4), hz=front?7:-9, hip=pt(body,hx,-.5,hz);
      const u=(step+((q===1)===front?0:.5))%1;
      const stride=RIG.stride, L=RIG.jointLength;
      let z=hz+gait*stride*(u<.5 ? .25-u:-.25+.5*smooth(2*u-1));
      let y=2+gait*(u<.5?0:3.5*sin((u-.5)*T)**2);
      if(front){y+=rear*9.6;z-=rear*3.2;if(boar)y+=wind*1.55*max(0,q*sin(t*22))**2;}
      if(!boar){y+=air*3;z+=air*(front?6:-5);}
      const dy=hip[1]-y,dz=z-hip[2],len=hypot(dy,dz);
      const p=atan2(dz,dy)+(front?-1:1)*acos(clamp(len/(2*L)));
      const thigh=joint(I,...hip,p),knee=pt(thigh,0,-L,0);
      const lower=joint(I,...knee,atan2(z-knee[2],knee[1]-y));
      add(boar?'thigh':kind+'Thigh',thigh); add(boar?'leg':kind+'Leg',lower);
      add(boar?'foot':kind+'Foot',joint(I,hx,y-1.5,z));
    }
  }
}

function winged(bee,S,add) {
  const {t,wind,hit,hurt,air}=S, a=T*t*(bee?4:1.25);
  const body=joint(I,0,(bee?11:13.7)+.55*sin(a-.65)*(1-wind),0,wind*.16-hit*.43,hurt*.18);
  add(bee?'queen':'owl',body);
  for(const q of sides) {
    let parent=body;
    for(let j=0;j<3;j++){
      const lag=[0,RIG.elbowLag,RIG.tipLag][j];
      const flap=(bee ? .62:.32)*sin(a-T*lag)*(1-wind);
      const bend=(j===0?flap:(flap*.43-.04)) + wind*(j===0 ? .36:-.13) + hit*.08;
      parent=j===0?joint(parent,q*7,bee?4:1,-2,0,0,q*bend)
        :joint(parent,q*8,0,0,0,q*.08,q*bend);
      add((bee?'silk':'plume')+j,parent);
    }
  }
  if(!bee) for(let i=0;i<10;i++){
    const a=T*i/10+t*.27;
    add('spark',joint(body,15*sin(a),10+15*cos(a),-6));
  }
}

function giant(S,add,king) {
  const {wind,hit,slam,step,gait,k,mode}=S;
  const down=mode==='wind'?smooth((k-.72)/.28):slam;
  const body=joint(I,0,16-2*down+.4*sin(step*T*2)*gait,0,+.08*wind-.23*down);
  add(king?'starKing':'giant',body);
  if(king) for(let j=0;j<5;j++){
    const a=T*j/5+S.t;
    add('spark',joint(body,16*cos(a),11+5*sin(a),12*sin(a)));
  }
  for(const q of sides){
    const a=T*step+q*PI/2;
    // 力を溜め、予告の最後の約1/4で拳を振り下ろす
    const lift=wind*(1-smooth((k-.72)/.28)), strike=down;
    const arm=joint(body,q*12,4,0,.1+.25*sin(a)*gait+2.67*lift+.55*strike,0,q*.18);
    add('limb',arm); add(king?'starFist':'fist',joint(arm,0,-8,0,.25+.32*lift-.49*strike));
    const y=2*max(0,sin(a))*gait,z=cos(a)*3*gait;
    add('limb',joint(body,q*6,-5,0,-z/8)); add('boot',joint(I,q*6,.5+y,z));
  }
}
function tree(S,add) {
  const body=joint(I,0,12.75,0,.11*S.wind-.1*S.hit,.09*sin(S.t*3));
  add('grove',body);
  for(const q of sides){
    const branch=joint(body,q*5,9,0,0,q<0?PI:0,-.19+.11*sin(S.t*4)-.19*S.air);
    add('branch',branch);add('flower',joint(branch,6,13,0,0,0,.26*sin(S.t*5)));
    add('bough',joint(body,q*10,1,0,.6*S.wind,q*.24,q*(.12+1.43*S.air)));
  }
}
function spirit(fire,S,add) {
  const body=joint(I,0,12+sin(S.t*3),0,.13*S.wind-.22*S.hit);
  add(fire?'sun':'moon',body);
  for(const q of sides) for(let j=0;j<3;j++) {
    const a=S.t*4+j, span=(9+4*j)*(1-.23*S.wind+.17*S.hit);
    const fan=joint(body,q*span,(fire?4-j*3:1+j*2)+2*sin(a),-5+j+S.wind*8,.16*cos(a),0,-q*((fire ? .58:.14)+j*.13+.21*S.wind));
    add(fire?'flare':'prism',fan);
  }
  for(let i=0;i<6;i++){
    const a=T*i/6+S.t*1.8;
    add('spark',joint(body,14*cos(a),-6+sin(a),14*sin(a)));
  }
}

function shell(k,S,add) {
  const {t,step,gait,alt,wind,hit}=S;
  const body=joint(I,0,9.35+.25*sin(t*5),0,.1*wind-.13*hit);
  add(k,body);
  for(const q of sides) {
    for(let i=0;i<3;i++){
      const u=(step+((q>0)===(i===1)?0:.5))%1;
      const a=joint(body,q*7,-1,4-i*5,.24,q*(PI/2+(i-1)*.28+.21*gait*sin(T*u)));
      add('shank',a);
      add('shin',joint(a,0,0,7,-1.37+.52*gait*max(0,sin(T*u))));
    }
    const open=alt?0:wind*.44-hit*.31;
    const arm=joint(body,q*7,0,4,.3*wind,q*(.65+open));
    const claw=joint(arm,0,0,8,-.18*hit,-q*.56);
    add(k+'Arm',arm); add(k+'Claw',claw);
    add('pincer',joint(claw,0,2,2,.13+.52*wind-.22*hit));
    if(k==='crab')add('prism',joint(body,q*5,8,-3,0,0,-q*.3));
  }
  if(k==='scorp'){
    let tail=joint(body,0,2,-6,2.12+(alt ? .43*wind-.75*hit:0));
    for(let i=0;i<6;i++){
      add(i%2?'jointBand':'joint',tail);
      const curl=-.46+.055*sin(4*t-i*.4)+(alt ? .1*wind-.11*hit:0);
      tail=joint(tail,0,0,5,curl);
    }
    add('sting',tail);
  }
}

export function pose(key,s,add) {
  const k=clamp(s.k||0), m=s.mode;
  const wind=m==='wind'?smooth(k*1.45):0;
  const hit=m==='dash'?1:m==='hit'?1-smooth(k):0;
  const air=m==='hit'?sin(PI*k):0;
  const rear=m==='rear'?smooth(k/.60)*(1-smooth((k-.62)/.38)):0;
  const slam=m==='sniff'?1-smooth(k*2.8):m==='hit'?1:m==='rec'?1-smooth(k*1.6):0;
  const sniff=m==='sniff'?sin(PI*k):s.q||0;
  const S={...s,k,wind,hit,air,rear,slam,sniff,hurt:s.st||0,gait:s.mv&&(m==='walk'||m==='dash')?1:0};
  if(key==='bossBoar'||key==='bossFennec'||key==='snowHare') beast(key,S,add);
  else if(key==='greatOwl'||key==='queenBee') winged(key==='queenBee',S,add);
  else if(key==='bossGolem'||key==='starKing') giant(S,add,key==='starKing');
  else if(key==='bossSprout') tree(S,add);
  else if(key==='bossFlame'||key==='bossPrism') spirit(key==='bossFlame',S,add);
  else shell(key==='prismCrab'?'crab':key==='giantScorp'?'scorp':'beetle',S,add);
}
