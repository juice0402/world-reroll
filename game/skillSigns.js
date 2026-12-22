// 自動技は短い軌跡。技ごとに輪郭と進む向きを変え、足元の予兆を空ける。
import { CLARITY as C } from './data/battle/tune.js';
import { SIGNS } from './data/skillArt.js';
const {sin,cos,PI}=Math;
export function drawSign(box,e,t,light) {
  if(e.link){
    // 三つの連携条件が揃った合図。三色の結晶がひとつに重なる。
    for(let i=0;i<3;i++){
      const a=i*PI*2/3+t*PI, d=.85*(1-t), s=.33*sin(PI*t);
      box(e.x+sin(a)*d,.6+t,e.z+cos(a)*d,s,s*2,s,[0xffcc53,0x82ffe1,0xddafff][i],a,0,.75);
    }
    return;
  }
  const [shape,c,b,n]=SIGNS[e.id], a=e.aim, k=sin(PI*Math.sqrt(t)), u=1-(1-t)**3;
  const r=Math.min(e.r||1.1,2.4), h=.22+.72*u, size=.14*k;
  const scale=light?C.lightSize:C.size;
  // 色のついた一対の閃光。軽減時や混雑時は技固有の形だけ残す。
  if(!light && t<C.accentLife && shape!=='focus'){
    const v=t/C.accentLife, flash=sin(PI*v), x=.58+.75*(1-(1-v)**2);
    for(const side of [-1,1]){
      box(e.x+side*x,.85+v*.48,e.z,.22*flash,.72*flash,.2*flash,c,0,C.tilt,-side*.72);
      box(e.x+side*x,.93+v*.48,e.z+.09,.09*flash,.55*flash,.09*flash,b,0,C.tilt,-side*.72);
    }
  }
  const mark=(x,y,z,w,d,l,col,ry=0,rx=0,rz=0)=>box(e.x+x,y+C.lift*k,e.z+z,w*scale,d*scale,l*scale,col,ry,rx,rz);
  const ray=(ang,dist,y,w,d,l,col,pitch=0)=>mark(sin(ang)*dist,y,cos(ang)*dist,w,d,l,col,ang,pitch);
  for(let i=0;i<n;i++){
    if(light && n>5 && i%2 && shape!=='snow') continue;
    const q=i/n*2*PI, f=q+t*1.6, s=i%2?1:-1, color=i%2?b:c, j=i-(n-1)/2;
    switch(shape){
      case 'crest': ray(q,r*u,.16,.38*k,size,.21,color,-.4); break;
      case 'feet': {
        // 召喚の小さな足ひれが四方から集まる。
        const d=1.35-.76*u;
        ray(q,d,.12+.33*k,.23*k,.1,.34*k,b);
        ray(q,d-.17,.13+.33*k,.36*k,.09,.16*k,c);
        break;
      }
      case 'prints': {
        const at=a+PI, d=.24+i*.29+u*.25;
        const x=sin(at)*d+cos(at)*s*.13,z=cos(at)*d-sin(at)*s*.13;
        mark(x,.08,z,.2*k,.06,.25*k,c,a);
        for(const side of [-1,1])mark(x+side*.07,.09,z+.12,.08*k,.07,.11*k,b,a);
        break;
      }
      case 'fork': mark(j*.12,1.6-i*.33-u*.45,0,size,.47*k,size,color,0,0,s*.46);break;
      case 'flame': ray(q,r*u,.2+k*.23,.18,k*(.45+.2*sin(i)),.18,color,-.28);break;
      case 'spark': ray(f,.92*u,.57+k*.6,size,size,.44*k,color,-.7);break;
      case 'snow': ray(q,r*u,.23,size,size,.65*k,c);ray(q,r*u+.28,.25,.36*k,.08,size,b);break;
      case 'mist': ray(f,r*(.5+.5*u),.24+k*(.33+i*.036),size*2,size*1.6,size*2,color);break;
      case 'dome': ray(q,.86-.35*u,h,.32*k,.45*k,.09,color,u*.9);break;
      case 'thorn': ray(q,r*u,.28,size,.22*k,.67*k,color,-.5);break;
      case 'cross': case 'pulse': case 'soul': case 'drain': {
        const flow=shape==='soul'||shape==='drain';
        const x=flow?(e.tx-e.x)*(1-u)+j*.46*k:j*C.crossSpacing, z=flow?(e.tz-e.z)*(1-u):.16;
        const y=flow?.65+k*1.18:.85+u*C.crossRise+.18*sin(q);
        const m=shape==='pulse'?.65*k:.43*k;
        mark(x,y,z,m,m*.34,.1,color,0,C.tilt);
        mark(x,y,z,m*.34,m,.12,color,0,C.tilt);break;
      }
      case 'echo': ray(a+s*PI/2,.45*u,.78,.09,.72*k,.11,color,s*.6);break;
      case 'seal': mark(sin(q)*.28,1.1+cos(q)*.28,0,size,.36*k,.1,color,0,0,-q);break;
      case 'wall': ray(a+j*.52,.8,.42*k,.39,.84*k,.13,color);break;
      case 'sun': ray(q,r*u,.43,.08,size,.9*k,color);break;
      case 'burst': ray(q,1.28*u,.42+k*.7,size,.45*k,.22,color,q);break;
      case 'wisp': case 'orbit': ray(f*2.5+s*.72,.48+.4*u,h+.35*sin(f),.23*k,.23*k,.23*k,color,t*5);break;
      case 'crown': ray(q,1.28*u,.53,.27*k,(.42+i%2*.4)*k,.13,color,-.27);break;
      case 'shards': ray(q,1.3*u,.55+.68*k,size,.69*k,.16,color,f*2);break;
      case 'needle': mark(j*.18,1.46-u,0,.07*k,.7*k,.07,color,0,0,j*.44);break;
      case 'fan': ray(a+j*.3,1.4*u,.68,size,.42*k,.38*k,color);break;
      case 'lotus': ray(f,.57*k,.28+.44*u,.26*k,.12,.59*k,color,-u);break;
      case 'feather': ray(a+PI+j*.3,.5+u,.41+.28*sin(q),.22*k,.09,.55*k,color,.5);break;
      case 'hatch': ray(q,.8*(1-u),h,.18*k,.51*k,.16,color,-u);break;
      case 'clock': ray(f,1-.55*u,1.08,size,.32*k,.13,color);break;
      case 'torch': mark(j*.17,1.15+.45*u,0,.21*k,(1-.45*Math.abs(j))*k,.2,color,0,0,j*-.26);break;
      case 'spores': ray(f,1.6*u,.3+k,.24*k,.3*k,.24*k,color,q);ray(q,u,.25,size,size,.48*k,b);break;
      case 'cup': ray(q,.77-.3*u,h,.44*k,.1,.19,color,-.6);break;
      case 'ribbon': ray(a+PI+s*.3,.41+.78*t,.14+.15*k,.1,.08,.85*k,color);break;
      case 'stone': ray(q,.72,.31*k,.36,.6*k,.25,color);break;
      case 'focus': if(i<e.count)mark(j*.14,1.24+.08*k,0,size,.19*k,.1,i===4?b:c,0,0,.78);break;
      case 'twin': ray(a+s*.19,1.5*u,.53,.1,.1,.64*k,color);break;
      case 'drill': ray(a,.34*i+u,.52,.12*k,.32*k,.23,color,q);break;
      case 'split': ray(q,1.8*u,.58+.5*k,.47*k,.26*k,.13,color,q+t*5);break;
      case 'wings': for(let l=0;l<3;l++)mark(s*(.49+.15*l),.83+k*(.16*l),0,.22*k,.44*k,.14,color,0,0,-s*.57);break;
      case 'halo': ray(f,.68,1.15+.3*k,.4*k,.09,.12,color);break;
      case 'prism': ray(f,1.1*u,.4+k*.5,.17*k,.47*k,.19,i%3?color:0xa4ed9b,-.55);break;
    }
  }
}
