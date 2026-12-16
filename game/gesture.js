// 基本ポーズが毎こま作り直す胴・ひれ・目だけに加える。移動、当たり、攻撃時刻は変えない。
import { GESTURE as G } from './data/tune.js';
const {sin,PI}=Math;
const pulse=(t,start,duration)=>t>start && t<start+duration ? sin(PI*(t-start)/duration)**2 : 0;
function expression(pg,which) {
  const e=pg.eyes;
  e.open.visible=e.blink.visible=false;
  e.shut.visible=which==='shut'; e.squint.visible=which==='squint';
}

// 手を振る → 足元をのぞく → 軽く伸びて、眠そうに目を閉じる。
export function atHome(pg,dt) {
  const t=pg.homeTime=((pg.homeTime||0)+dt)%G.home;
  const wave=pulse(t,.55,2.25), peek=pulse(t,4.1,2.4), stretch=pulse(t,8.3,2.6);
  const free=!pg.W.twin && !pg.W.sled && pg.W.model!=='bow' && pg.W.pose!=='bow';
  if (pg.reply>0) {
    pg.reply=Math.max(0,pg.reply-dt/G.smile);
    const hop=sin(PI*pg.reply)**2;
    pg.body.position.y+=hop*.26;
    pg.body.rotation.y+=hop*.36;
    pg.body.rotation.z+=hop*.15;
    if (free) pg.fl.rotation.z+=hop*1.8;
    if (hop>.2) expression(pg,'shut');
    return;
  }
  if (free) {
    pg.fl.rotation.z+=wave*(1.72+.36*sin(t*15))+stretch*.84;
    pg.fl.rotation.x-=wave*.55;
  }
  pg.body.rotation.z+=wave*.14+peek*.12;
  pg.body.rotation.x+=peek*.32-stretch*.13;
  pg.body.rotation.y+=peek*.26*sin(t*4)+wave*.26;
  pg.body.position.y+=wave*.056*(1+sin(t*15))+stretch*.09-peek*.035;
  pg.body.scale.y+=stretch*.04;
  if(wave>.55||stretch>.62) expression(pg,'shut');
}

export function battleGesture(p,t,quiet) {
  if(p.hurtT<.35||p.spW>0||p.guardT>0) return;
  const win=t<p.cheerUntil, happy=win||t<p.lootUntil;
  if(happy) {
    const duration=win?G.victory:G.smile;
    const u=1-((win?p.cheerUntil:p.lootUntil)-t)/duration;
    const bounce=sin(PI*u)**2;
    if(bounce>.35) expression(p,'shut');
    if(!quiet && !p.W.sled) {
      p.body.position.y+=bounce*(win?.16:.065);
      p.body.rotation.z+=bounce*.1*sin(u*PI*2);
      if(win && !p.swing && !p.W.twin && p.W.kind==='arc') p.fl.rotation.z+=bounce*1.3;
    }
  } else if(p.hp<=p.max*G.low) {
    const breath=sin(t*8);
    if(!quiet) { p.body.scale.y+=.021*breath; p.body.rotation.x+=.045; }
    if(breath>.84) expression(p,'squint');
  }
}

// 打点を保ったまま空いたひれで火花をよける。店主は本の行を追ってから頷く。
export function forgeGesture(pg,t) {
  if(pg.hop>0) return;
  const shade=pulse(t%G.nod,0,.54);
  pg.fl.rotation.z+=shade*.84; pg.fl.rotation.x-=shade*1.2;
  if(shade>.6) expression(pg,'squint');
}
export function studyGesture(pg,t,flip) {
  if(pg.hop>0) return;
  const turn=flip>=0?pulse(flip,0,1):0;
  pg.body.rotation.y+=.12*sin(t*2.1);
  pg.body.rotation.x+=.12*turn;
  if(turn>.88) expression(pg,'shut');
}
