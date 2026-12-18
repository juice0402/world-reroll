// 出撃 → ペア：部屋を 作る／コードで 入る → 2人 そろったら ホストが 出撃。通信は net/link.js・冒険中の 相手は mate.js
import { ctx } from './state.js';
import { SAVE } from './build.js';
import { equipped } from './guideRecord.js';
import { allowed } from './difficulty.js';
import { GY } from './glyphs.js';
import { sfx } from './sound.js';
import { link } from './net/link.js';
import { U, UI, $, esc, render, toast } from './base.js';

const myLook = () => ({ gear: SAVE.gear, body: SAVE.body, title: equipped() || '' });
const ERR = () => ({ none: U.pErrNone, full: U.pErrFull, ver: U.pErrVer, net: U.pErrNet, key: U.pErrNet, moved: U.pErrMoved });
let go = null, hadMate = false;

// main.js から 1回：出撃の しかた（startRun）を もらい、部屋の 知らせを 受ける
export function mountPair(startRun) {
  go = startRun;
  link.onChange = s => {
    const mate = !!(link.mate() && link.mate().on);
    if (s.code && s.on && mate !== hadMate && ctx.mode === 'base') { toast(mate ? U.pMateIn : U.pMateOut); sfx(mate ? 'equip' : 'back'); }
    hadMate = mate;
    if (s.err && UI.page === 'pair') sfx('hurt');
    if (UI.page === 'pair' && !$('base').hidden) render();
  };
  link.onGo = m => { ctx.pairSeed = m.seed; ctx.pairSeat = link.s.you; sfx('equip'); go(m.start); };   // 2人とも 同じ シードで 出撃
}

export function pairPage() {
  const s = link.s, st = allowed(UI.start, SAVE.unlock) ? UI.start : 0;
  if (!s.code || s.you < 0) {   // まだ 部屋に いない
    const busy = s.busy;
    return `<div id="st3d" data-m="pen" class="gost"></div><div class="pnl pair">
      ${s.err ? `<p class="perr" role="alert">${esc(ERR()[s.err] || U.pErrNet)}</p>` : ''}
      <button type="button" class="card mode${busy ? ' off' : ''}" data-a="pairMake"><span class="mi">${GY.users}</span><span class="nt"><b>${U.pMake}</b><small>${U.pMakeSub}</small></span>${GY.next}</button>
      <div class="card pjoin"><label class="nt" for="pcode"><b>${U.pJoin}</b><small>${U.pJoinSub}</small></label>
        <input id="pcode" class="pcode" inputmode="latin" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="5" placeholder="ABCDE" aria-label="${U.pCode}">
        <button type="button" class="gold pin${busy ? ' off' : ''}" data-a="pairJoin">${U.pEnter}</button></div>
      <p class="pnote">${busy ? U.pLinking : U.pTest}</p></div>`;
  }
  const mate = link.mate(), host = link.isHost(), ready = s.on && mate && mate.on;
  const seat = (who, on, isHost) => `<span class="pseat${on ? ' on' : ''}">${GY.user}<b>${who}</b>${isHost ? `<em>${U.pHost}</em>` : ''}</span>`;
  return `<div id="st3d" data-m="pen" class="gost"></div><div class="pnl pair">
    <div class="card proom"><small>${U.pCode}</small><b class="pbig" aria-label="${[...s.code].join(' ')}">${esc(s.code)}</b>
      <div class="pseats">${seat(U.pYou, s.on, host)}${mate ? seat(U.pMate, mate.on, !host) : `<span class="pseat wait">${U.pWaitMate}</span>`}</div></div>
    <p class="pnote" aria-live="polite">${!s.on ? U.pRe : !ready ? U.pWaitMate : host ? `${U.starting} ROLL ${String(st).padStart(2, '0')}` : U.pWaitHost}</p>
    ${host ? `<button type="button" class="gold go${ready ? '' : ' off'}" data-a="pairGo"><span>${U.go2}</span>${GY.arrow}</button>` : ''}
    <button type="button" class="glass pleave" data-a="pairLeave">${U.pLeave}</button></div>`;
}

// base.js の タップから（data-a が pair… の もの）
export function pairTap(a) {
  const s = link.s;
  if (a === 'pairMake') { if (!s.busy) { sfx('tap'); link.create(myLook()); } }
  else if (a === 'pairJoin') {
    const code = ($('pcode')?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.busy) return;
    if (code.length !== 5) { toast(U.pErrCode); sfx('hurt'); return; }
    sfx('tap'); link.join(code, myLook());
  }
  else if (a === 'pairLeave') { sfx('back'); link.leave(); }
  else if (a === 'pairGo') {
    const mate = link.mate();
    if (!(s.on && mate && mate.on && link.isHost())) { toast(U.pWaitMate); sfx('hurt'); return; }
    if (SAVE.pend) { toast(U.pPend); sfx('hurt'); return; }
    link.look(myLook());
    link.go(1 + Math.floor(Math.random() * 99991), allowed(UI.start, SAVE.unlock) ? UI.start : 0);
  }
}
