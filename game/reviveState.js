// ペアの蘇生。成功回数を通し番号にして、切断復帰や同じ通知の重複で難しくならないようにする。
import { RESCUE as R } from './data/tune.js';
import { NET } from './data/net.js';
import { ctx } from './state.js';
import { link } from './net/link.js';

export const life = { peer:null };
export function resetLife() {
  Object.assign(life,{n:0,sec:NET.reviveSec,safe:0,peer:null,session:-1,last:null,sent:0,serial:0,received:0});
}
resetLife();
export function alive(dt) {
  life.safe += dt;
  if (life.safe + 1e-8 >= R.reset) life.sec = NET.reviveSec;
}
export function raised() {
  life.n++;
  life.safe = 0;
  life.sec = Math.min(R.max,life.sec+R.extra);
}
// 自分が倒れている時の判定は自分だけ。相手は進みを表示するだけ。
export function sendLife(p) {
  const state = !p.down ? 0 : p.why==='fall' ? 2 : p.air > 0 ? 3 : 1;
  const dir = state===1 ? p.helpDir || 0 : 0;
  const roll=state ? ctx.R.roll : 0, last=life.last;
  // 相手の準備前に初報が消えた場合だけ、受信できるまで再送と返信をお願いする。
  const ask=life.peer?.session===link.session ? 0 : 1;
  if (last && last.state===state && last.dir===dir && last.n===life.n && last.sec===life.sec &&
      last.roll===roll && life.session===link.session &&
      ((!dir && !ask) || ctx.t-life.sent < NET.idleRepeat)) return;
  life.last={state,dir,n:life.n,sec:life.sec,roll}; life.session=link.session; life.sent=ctx.t;
  const rv=[++life.serial,life.n,life.sec,state,dir,Math.round((p.reviveT||0)*1000),roll,ask];
  if (state===3) rv.push(p.pos.x,p.pos.z,p.air);
  link.world({r:link.cur(),rv});
}
ctx.recvRevive = a => {
  if (!Array.isArray(a) || !a.every(Number.isFinite)) return;
  const [id,n,sec,state,dir,ms,roll,ask,x,z,air]=a;
  if (!Number.isSafeInteger(id) || id<=life.received || !Number.isSafeInteger(n) || n<0 ||
    !Number.isInteger((sec-NET.reviveSec)/R.extra) || sec<NET.reviveSec || sec>R.max ||
    ![0,1,2,3].includes(state) || ![-1,0,1].includes(dir) || !Number.isFinite(ms) ||
    ms<0 || ms>1000*sec || !Number.isInteger(roll) ||
    ![0,1].includes(ask) || a.length!==(state===3?11:8) ||
    (state===3 && (Math.abs(x)>32 || Math.abs(z)>48 || air<0 || air>R.flight))) return;
  life.received=id;
  if (ask) life.last=null;
  if (n>life.n) Object.assign(life,{n,sec,safe:0});
  if (state) life.safe=0;
  life.peer={state,dir,ms,sec,roll,x,z,air,at:ctx.t,session:link.session};
};
export function height(left) {
  if(left<=0) return 0;
  const t=1-Math.max(0,Math.min(1,left/R.flight));
  const u=t/.76;
  return u<1 ? R.height*(1-u*u) : R.bounce*4*(u-1)/(.24/.76)*(1-(u-1)/(.24/.76));
}
