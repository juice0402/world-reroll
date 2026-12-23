// 3択用の錠。戦闘の時間・投票には介入せず、札と同じ時計で開閉する。
import { SEAL as L } from './data/tune.js';
import { ctx } from './state.js';
import { forgeLock, place } from './lockModel.js';
import { lockSound } from './sound.js';

const unit = v => Math.min(1,Math.max(0,v));
const ease = v => 1-(1-unit(v))**3;
let sheet, c, parts, app, state, ratio, w, h, scale, centerY, paths;
let elapsed=0, cue=0, last=-1, quiet=false, failed=false;
let vote, roll;

export function mountLock(el) {
  app=el.parentElement;
  sheet=document.createElement('canvas');
  sheet.id='rollSeal';sheet.hidden=true;sheet.setAttribute('aria-hidden','true');
  app.insertBefore(sheet,el);
}

// 四隅から錠の左右の留め具へ。曲線の弧長を先に測って、曲がる所でも環の間隔を保つ。
function strand(side,high,cx,cy) {
  const count=48, a=cx+side*34*scale, b=cy+(high?-6:11)*scale;
  const ex=cx+side*(cx+scale*9), ey=h*(high ? .14 : 1.015);
  const mx=cx+side*cx*(high ? .91 : .68), my=cy+(ey-cy)*(high ? .22 : .25);
  let x=a, y=b, len=0;
  const line=[{x,y,len}];
  for(let i=1;i<=count;i++){
    const t=i/count, s=1-t;
    const u=a*s*s+2*mx*t*s+ex*t*t, v=b*s*s+2*my*t*s+ey*t*t;
    len+=Math.hypot(u-x,v-y);x=u;y=v;line.push({x,y,len});
  }
  const links=Array.from({length:Math.ceil(len/(18*scale))+1},()=>({}));
  return {side,high,len,line,links};
}

function layout(width,height,lite) {
  w=width;h=height;quiet=lite;
  ratio=Math.min(devicePixelRatio || 1,2,Math.sqrt((lite?L.litePixels:L.pixels)/(w*h)));
  sheet.width=Math.ceil(w*ratio);sheet.height=Math.ceil(h*ratio);
  c.setTransform(ratio,0,0,ratio,0,0);
  scale=Math.min(L.maxScale,w/L.width,Math.max(.62,h/L.height));
  const cx=w/2, cy=h*(w>h ? .78 : .755);
  centerY=cy;
  paths=[strand(-1,true,cx,cy),strand(1,true,cx,cy),strand(-1,false,cx,cy),strand(1,false,cx,cy)];
  last=-1;
}

// 先端が錠に届いた瞬間だけ、張りの波が外へ戻る。環の接線も一緒に傾ける。
function locate(path,pull,shock) {
  const {line,len,links,high}=path;
  let j=1, n=0;
  for(let i=0;i<links.length;i++) {
    const d=pull*len+i*18*scale;
    if (d>len) break;
    while(j<line.length-1 && line[j].len<d) j++;
    const a=line[j-1], b=line[j], t=(d-a.len)/(b.len-a.len), u=d/len;
    const e=links[n++], dx=b.x-a.x, dy=b.y-a.y;
    const v=shock-u*.105;
    const wave=quiet || v<0 ? 0 : Math.sin(v*54)*Math.exp(-v*13);
    e.x=a.x+dx*t;
    e.y=a.y+dy*t+scale*(Math.sin(Math.PI*u)*(pull*14+(high?7:-6)*wave));
    e.angle=Math.atan2(dy,dx)+wave*.09;
    if(dx<0)e.angle+=Math.PI;
    e.u=u;
  }
  path.n=n;
}

function links(path,shine) {
  for(const part of ['back','front','near']) {
    for(let i=part==='front'?0:1;i<path.n;i+=2) {
      const e=path.links[i];
      c.save();c.translate(e.x,e.y);c.rotate(e.angle);c.scale(scale,scale);
      place(c,parts[part]);
      const k=1-Math.abs(shine-e.u)*7;
      if(k>0) {
        c.globalCompositeOperation='lighter'; c.globalAlpha*=k*.7;
        place(c,parts[part]);
      }
      c.restore();
    }
  }
}

function flecks(t,reverse) {
  if (t<=0 || t>=1) return;
  for(let i=0;i<L.sparks;i++){
    const side=i%2?1:-1, slope=Math.sin(i*4.31);
    const x=side*(29+(22+23*Math.abs(slope))*ease(t)), y=-3+(slope*49-24)*t+36*t*t;
    c.save();c.translate(x,y);c.rotate(i+side*t*4);
    const r=(1-t)*2.1;
    c.fillStyle=i%3?'#ffd06a':'#fffbd4';
    c.fillRect(-r,-r,r*(reverse?2:3),r*1.6);
    c.restore();
  }
}

function paint(t,opening,shine) {
  const u=unit(t/L.release), shut=quiet?1:unit(t/L.shut);
  const travel=opening?unit((u-.15)/.85)**1.6:1-(shut*shut*(2-shut));
  const impact=opening||quiet?-1:t-L.shut;
  const recoil=impact<0?0:Math.sin(impact*48)*Math.exp(-impact*14);
  c.clearRect(0,0,w,h);
  c.globalAlpha=opening?1-u*u:unit(shut*2.5);
  for(const path of paths) {
    locate(path,travel,impact);
    links(path,shine);
  }
  const rise=opening?ease(u*3):1-unit((shut-.58)/.42)**2;
  const zoom=opening?1-.38*u*u:.74+.26*ease(shut*1.3)+.065*recoil;
  c.save();
  c.translate(w/2,centerY+scale*(opening?u*u*35:18*(1-ease(shut*1.5))+3*recoil));
  c.scale(scale*zoom,scale*zoom);
  c.globalAlpha*=opening?1-unit((u-.42)/.58):unit((shut-.14)*2.4);
  c.save();c.translate(-15,-15);c.rotate(-rise*.24);c.translate(15,15-rise*10);
  place(c,parts.arch);c.restore();
  place(c,parts.body);
  if (impact>=0 && impact<.1){
    c.save(); c.globalCompositeOperation='lighter';c.globalAlpha*=.56*(1-impact/.1);
    place(c,parts.body); c.restore();
  }
  if (!quiet) flecks(opening?u:impact/(L.settle-L.shut),opening);
  c.restore();
  c.globalAlpha=1;
}

export function resetLock() {
  if(!sheet)return;
  sheet.hidden=true; state=null; vote=null; failed=false;
  app.classList.remove('sealed');
  if(sheet.width>1) sheet.width=sheet.height=1;
}

// 蘇生待ちの間もペアの投票権は残る。札と錠を同じ条件で出す。
export const canVote = R => R?.phase==='warn' && (!ctx.P.down || (ctx.pair && ctx.P.wait));

function update(R,dt,width,height) {
  const voting=canVote(R);
  if (!voting && !state) return;
  const lite=failed||app.classList.contains('uiQuiet');
  if (voting && (state!=='lock'||vote!==R||roll!==R.roll)) {
    // 途中復帰では施錠を繰り返さず、すぐに残り時間と札を出す。
    const late=R.t>=L.shut || (vote===R && roll===R.roll);
    state='lock';vote=R;roll=R.roll;cue=late?3:0;
    elapsed=late||lite?L.settle:0;last=-1;
    sheet.hidden=false;app.classList.add('sealed');
  } else if (!voting) {
    if (R?.phase!=='escape'||vote!==R) return resetLock();
    if (state!=='open') {
      app.classList.remove('sealed');
      state='open';elapsed=0;last=-1;
      if(R.t<L.release)lockSound('open');
      if (lite||R.t>=L.release) return resetLock();
    }
  }
  if (!width || !height) return;
  if(!failed && (width!==w||height!==h||lite!==quiet||sheet.width<=1)) {
    c??=sheet.getContext('2d');
    if(!c)throw Error('2D canvas');
    parts??=forgeLock();
    layout(width,height,lite);
  }
  const opening=state==='open';
  if (lite && !opening) elapsed=Math.max(L.settle,elapsed);
  elapsed+=dt;
  if (opening && (lite||elapsed>=L.release)) return resetLock();
  if (!opening) {
    if(cue===0) { if(!lite)lockSound('draw');cue++; }
    if(cue===1 && elapsed>=L.shut*.54) { if(!lite)lockSound('ratchet');cue++; }
    if(cue===2 && elapsed>=L.shut) { lockSound('shut');cue++; }
  }
  if (failed) return;
  // 静止中は再描画しない。ときどき金の反射だけが内側から外へ移る。
  const settled=!opening && (lite || elapsed>=L.settle);
  const sweep=elapsed%L.shine;
  const gleam=settled&&!lite&&elapsed>L.shine&&sweep<L.sweep;
  const frame=settled?(gleam?1+Math.floor(sweep*L.shineHz):0):-1;
  if (frame>=0 && last===frame) return;
  last=frame;
  const fade=opening?1-ease(elapsed/L.release):lite?1:ease(elapsed/L.shut);
  sheet.style.setProperty('--dim',String(fade*L.dim));
  paint(settled?L.settle:elapsed,opening,gleam?sweep/L.sweep*1.35-.18:-1);
}

export function updLock(R,dt,w,h) {
  if(!sheet)return;
  try { update(R,dt,w,h); }
  catch(err) {
    // 画像の確保に失敗しても、暗幕と札・退避操作は残す。次回の投票で再試行。
    if (state==='lock') {
      failed=true; sheet.width=sheet.height=1;
      sheet.style.setProperty('--dim',String(L.dim));
    } else resetLock();
    console.warn('roll seal',err);
  }
}
