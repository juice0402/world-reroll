// 帰還・ダウンの確定前に、両端の最後の攻撃と拾得を送る。通常の戦闘中は通信を増やさない。
import { ctx } from '../state.js';
import { NET } from '../data/net.js';
import { link } from './link.js';

export function settlement(w, flush, sync, pickedCount) {
  let done, timer, retry, left, refreshed, home, mateHome = false;   // home：自分は 門から 帰還する／mateHome：相手が 門から 帰還した（game/revive.js＝たおれて 待つ 人も いっしょに 帰る）
  function connected() {
    const mate=link.mate();
    return w.on && !w.alone && link.s.on && mate?.on && mate.run===w.run && link.cur()===w.run;
  }
  const send=(end,extra)=>link.world({r:w.run,g:w.gen,end,...extra});
  function cancel() {
    clearTimeout(timer);clearTimeout(retry);
    retry=timer=done=null;
  }
  function finish() {
    const run=done;
    cancel();
    run?.();
  }
  function request() {
    flush();
    send('check',{refresh:!w.auth && (!w.synced || refreshed),home:home?1:0});
  }
  function repeat() {
    if (!done || refreshed || !connected()) return;
    refreshed=true;
    request();
  }
  function start(fn, goingHome) {
    if (done) return;
    home=!!goingHome;
    if (!connected()) return fn();
    // 門に入ったあとに敵の攻撃や操作を進めない。接続が失われても結果画面へ進める。
    ctx.paused=true;
    ctx.hold.clear();
    done=fn;
    left=NET.syncGap;
    timer=setTimeout(finish,left*1000);
    refreshed=false;
    retry=setTimeout(repeat,left*1000/2);
    request();
  }
  function receive(m) {
    if (!w.on || m.r!==w.run || m.g!==w.gen) return;
    if (m.end==='check') {
      const follow = m.home === 1 && !mateHome && !done && ctx.mode === 'battle' &&
        (ctx.R?.pick === 'home' && ctx.R.phase !== 'warn' || ctx.P?.wait);
      if (follow) mateHome=true;
      // 同時に帰還を始めても相手の要求に応じる。返事は撃破・拾得の後ろに並べる。
      flush();
      if (m.refresh && w.auth) sync(-1);
      send('ready',{last:w.auth?w.evN:null,picks:pickedCount()});
      // 生存・ダウン共通。ポーズ中も相手の帰還に続く。既に清算中なら再入しない。
      if (follow) { ctx.P.wait=false; ctx.REP.end=null; ctx.onReturn(); }
    } else if (m.end==='ready' && done) {
      // 進行役への拾得通知には通し番号がない。相手の回収済み数にも届かなければ再送を頼む。
      // 件数だけで加算せず、既存の番号による重複防止と品目の確認を必ず通す。
      if (m.picks>pickedCount() || (!w.auth && (!w.synced || m.last!==w.got))) return repeat();
      finish();
    }
  }
  return {connected,start,receive,active:()=>!!done,mateHome:()=>mateHome,
    cancel() { cancel(); mateHome=false; },   // 冒険の はじまりと おわり（world.js の closeWorld）
    waiting(dt) {
      if (!done) return false;
      if ((left-=dt)<=0 || !connected()) finish();
      return true;
    }};
}
