// 出撃 → ペア：部屋を 作る／コードで 入る → 2人とも この ページで 待って いたら ホストが 出撃。通信は net/link.js・冒険中の 相手は mate.js
// 出撃を 受けるのは、この ページで 待って いる ときだけ（ソロの 冒険中・持ち帰りを えらぶ 前・ほかの ページでは ことわる＝進行中の 冒険と 袋を 消さない）
import { ctx } from './state.js';
import { SAVE } from './build.js';
import { equipped } from './guideRecord.js';
import { allowed } from './difficulty.js';
import { GY } from './glyphs.js';
import { sfx } from './sound.js';
import { link } from './net/link.js';
import { U, UI, $, esc, render, toast, nav } from './base.js';
import { qrSvg } from './qr.js';
import { note } from './hud.js';

const myLook = () => ({ gear: SAVE.gear, body: SAVE.body, title: equipped() || '' });
const ERR = () => ({ none: U.pErrNone, full: U.pErrFull, ver: U.pErrVer, net: U.pErrNet, key: U.pErrNet, moved: U.pErrMoved });
let go = null, hadMate = false, mateIn = false;
// 招待：部屋の コードを のせた この ページの 住所（QR に して 見せる）。?room=コード で 開いたら、拠点が 出た ところで ペアの ページへ 行って 入る（1回だけ）
const web = typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
const inviteUrl = code => location.origin + location.pathname + '?room=' + code;
let invite = web ? (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '') : '', qr = ['', ''];
const qrOf = code => (qr[0] === code ? qr : qr = [code, qrSvg(inviteUrl(code))])[1];
export const invited = () => invite.length === 5;
function joinInvite() {
  if (invite.length !== 5) { invite = ''; return; }
  if (ctx.mode !== 'base' || $('base').hidden || UI.page === 'starter' || link.s.busy) return;   // はじめての 武器えらびが 終わるまで 待つ
  const code = invite; invite = '';
  try { const q = new URLSearchParams(location.search); q.delete('room'); const rest = q.toString(); history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '')); } catch (_) { }   // 読み直しで 入り直さない
  if (link.s.code) return;   // もう どこかの 部屋に いる
  if (UI.page !== 'pair') nav('pair');
  link.join(code, myLook());
}
const waiting = () => link.s.you >= 0 && ctx.mode === 'base' && !$('base').hidden && UI.page === 'pair' && !SAVE.pend;   // 出撃を 受けられる

// 拠点では部屋を維持するだけ。待合に戻るまで出撃の準備完了は送らない。
export function roomStatus() {
  const s = link.s, m = link.mate();
  if (!s.code || s.you < 0) return '';
  return !s.on ? U.pRetry : !m?.on ? U.pWaiting : m.run ? U.pAway : m.ready ? U.pAtRoom : U.pTogether;
}
export const pairedResult = () => ctx.resultRoom && ctx.resultRoom === link.s.code && link.s.you >= 0;

// main.js から 1回：出撃の しかた（startRun）を もらい、部屋の 知らせを 受ける
export function mountPair(startRun) {
  go = startRun;
  link.onChange = s => {
    const mate = !!(link.mate() && link.mate().on);
    if (s.code && s.on && mate !== hadMate && ctx.mode === 'base') { toast(mate ? U.pMateIn : U.pMateOut); sfx(mate ? 'equip' : 'back'); }
    hadMate = mate;
    const m = link.mate(), inRun = !!(ctx.pair && m && link.cur() && m.run === link.cur());   // 相手が 同じ 冒険に いる
    if (mateIn && !inRun && ctx.pair && ctx.mode === 'battle') note(U.pMateEnd);
    mateIn = inRun; link.ready(waiting());
    const home = $('pairHome');
    if (home) {
      const status = roomStatus();
      home.hidden = !status;
      home.querySelector('small').textContent = status;
    }
    const resume = $('pairResume');
    if (resume) resume.hidden = !pairedResult();
    if (s.err && UI.page === 'pair') sfx('hurt');
    if (UI.page === 'pair' && !$('base').hidden) render();
  };
  link.onGo = m => { if (!waiting() || go(m.start, 0, { seed: m.seed, seat: link.s.you }) === false) return false; link.ready(false); sfx('equip'); };   // 2人とも 同じ シードで 出撃（待って いなければ ことわる）
  link.onNo = () => { if (UI.page === 'pair' && ctx.mode === 'base') { toast(U.pMateBusy); sfx('hurt'); } };
  setInterval(() => { if (invite) joinInvite(); link.ready(waiting()); }, 300);   // 待つ 画面に 来た・はなれたを 部屋へ（変わった ときだけ 送る）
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
  const mate = link.mate(), host = link.isHost(), both = s.on && mate && mate.on, busy = s.phase === 'run' || (mate && !mate.ready), ready = both && !busy;
  const seat = (who, on, isHost) => `<span class="pseat${on ? ' on' : ''}">${GY.user}<b>${who}</b>${isHost ? `<em>${U.pHost}</em>` : ''}</span>`;
  return `<div id="st3d" data-m="pen" class="gost"></div><div class="pnl pair">
    <div class="card proom"><small>${U.pCode}</small><b class="pbig" aria-label="${[...s.code].join(' ')}">${esc(s.code)}</b>
      ${!mate && web ? `<div class="pqr">${qrOf(s.code)}</div><small class="pqrn">${U.pQr}</small>` : ''}
      <div class="pseats">${seat(U.pYou, s.on, host)}${mate ? seat(U.pMate, mate.on, !host) : `<span class="pseat wait">${U.pWaitMate}</span>`}</div></div>
    <p class="pnote" aria-live="polite">${!s.on ? U.pRe : !both ? U.pWaitMate : busy ? U.pMateBusy : host ? `${U.starting} ROLL ${String(st).padStart(2, '0')}` : U.pWaitHost}</p>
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
    if (s.phase === 'run' || !mate.ready) { toast(U.pMateBusy); sfx('hurt'); return; }
    if (SAVE.pend) { toast(U.pPend); sfx('hurt'); return; }
    link.look(myLook());
    link.go(1 + Math.floor(Math.random() * 99991), allowed(UI.start, SAVE.unlock) ? UI.start : 0);
  }
}
