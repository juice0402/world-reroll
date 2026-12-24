// 出撃 → ペア：部屋を 作る／コードで 入る → 2人とも この ページで 待って いたら ホストが 出撃。通信は net/link.js・冒険中の 相手は mate.js
// 出撃を 受けるのは、この ページで 待って いる ときだけ（ソロの 冒険中・持ち帰りを えらぶ 前・ほかの ページでは ことわる＝進行中の 冒険と 袋を 消さない）
import { ctx } from './state.js';
import { SAVE } from './build.js';
import { equipped, titleName } from './guideRecord.js';
import { allowed } from './difficulty.js';
import { GY } from './glyphs.js';
import { sfx } from './sound.js';
import { link } from './net/link.js';
import { U, UI, $, esc, render, toast, nav } from './base.js';
import { qrSvg } from './qr.js';
import { note } from './hud.js';
import { mountPress, later } from './pressGuard.js';
import { HEART } from './data/heart.js';
import { fill } from './data/words.js';
import { clock } from './heartCalc.js';
import { heartsOn, heartsNow, heartWait, heartFell, heartWatch, adCan, adReady, heartAd } from './hearts.js';

const myLook = () => ({ gear: SAVE.gear, body: SAVE.body, title: equipped() || '' });
const ERR = () => ({ none: U.pErrNone, full: U.pErrFull, ver: U.pErrVer, net: U.pErrNet, key: U.pErrNet, moved: U.pErrMoved, many: U.pErrMany });
let go = null, hadMate = false, mateIn = false;
// 招待：部屋の コードを のせた この ページの 住所（QR に して 見せる）。?room=コード で 開いたら、拠点が 出た ところで ペアの ページへ 行って 入る（1回だけ）
const web = typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
const inviteUrl = code => location.origin + location.pathname + '?room=' + code;
let invite = web ? (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '') : '', qr = ['', ''];
const qrOf = code => (qr[0] === code ? qr : qr = [code, qrSvg(inviteUrl(code))])[1];
export const invited = () => invite.length === 5;
function joinInvite() {
  if (invite.length !== 5) { invite = ''; return; }
  if (ctx.mode !== 'base' || $('base').hidden || UI.page === 'starter' || SAVE.pend || link.s.busy) return;   // 武器選択と素材の救済が終わるまで招待を残す
  const code = invite; invite = '';
  try { const q = new URLSearchParams(location.search); q.delete('room'); const rest = q.toString(); history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '')); } catch (_) { }   // 読み直しで 入り直さない
  if (link.s.code) return;   // もう どこかの 部屋に いる
  if (UI.page !== 'pair') nav('pair');
  if (heartsNow() <= 0) { toast(U.hZero); sfx('hurt'); return; }   // ハートが ない（招待は 流す・ページの 上に 回復までの 時間）
  link.join(code, myLook());
}
const waiting = () => link.s.you >= 0 && ctx.mode === 'base' && !$('base').hidden && UI.page === 'pair' && !SAVE.pend && heartsNow() > 0;   // 出撃を 受けられる（ハートが 0 の 間は 受けない）

// 拠点では部屋を維持するだけ。待合に戻るまで出撃の準備完了は送らない。
export function roomStatus() {
  const s = link.s, m = link.mate();
  if (!s.code || s.you < 0) return '';
  return !s.on ? U.pRetry : !m?.on ? U.pWaiting : m.run ? U.pAway : m.ready ? U.pAtRoom : U.pTogether;
}
export const pairedResult = () => ctx.resultRoom && ctx.resultRoom === link.s.code && link.s.you >= 0;

// 部屋の コードは 英数字だけ：全角は 半角に・かななどは 打った そばから 外す（変換の とちゅうは さわらない）。キーボードは inputmode="email" で 英字を たのむ（決めるのは 端末）
export const codeText = v => String(v || '').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
function tidyCode(e) {
  const el = e.target;
  if (!el || el.id !== 'pcode' || e.isComposing) return;
  const raw = el.value, v = codeText(raw);
  if (v === raw) return;
  const at = codeText(raw.slice(0, el.selectionStart ?? raw.length)).length;
  el.value = v;
  try { el.setSelectionRange(at, at); } catch (_) { }
  if (/[^\x00-\x7f]/.test(raw.normalize('NFKC'))) toast(U.pAbc);   // かなが 入った ときだけ ひとこと
}
if (typeof document !== 'undefined') for (const ev of ['input', 'compositionend']) document.addEventListener(ev, tidyCode);

// ハートの 帯（ペアの ページの 上・hearts.js）：数・次の 1こまで・アプリだけ「動画で 全回復」。0 の ときは わけを ひとこと
const HSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6C5.6 15.7 3 12.5 3 9c0-2.7 2.1-4.8 4.7-4.8 1.7 0 3.3.9 4.3 2.5 1-1.6 2.6-2.5 4.3-2.5C18.9 4.2 21 6.3 21 9c0 3.5-2.6 6.7-9 11.6z"/></svg>';
function heartBar() {
  if (!heartsOn()) return '';
  const n = heartsNow(), m = HEART.max;
  return `<div class="card hbar${n ? '' : ' zero'}" id="hbar" data-n="${n}" role="status" aria-label="${fill(U.hHave, { n, m })}">
    <span class="hrow">${Array.from({ length: m }, (_, i) => `<i${i < n ? ' class="on"' : ''}>${HSVG}</i>`).join('')}</span>
    <span class="nt"><b>${n ? U.hT : U.hZero}</b><small id="hnext">${n >= m ? U.hFull : fill(U.hNext, { t: clock(heartWait()) })}</small></span>
    ${adCan() && n < m ? `<button type="button" class="gold had${adReady() ? '' : ' off'}" data-a="pairAd">${U.hAd}</button>` : ''}</div>`;
}
// 0.3秒ごと：のこりの 時間だけ 書きかえる・数が 変わったら 描き直す・へった 知らせは 拠点が 見えてから 1回
function heartTick() {
  if (ctx.mode !== 'base' || $('base').hidden) return;
  if (heartFell()) toast(fill(U.hLost, { n: heartsNow() }));
  const bar = $('hbar'), n = heartsNow();
  if (!bar) return;
  if (String(n) !== bar.dataset.n) return later(redraw);
  const t = $('hnext'); if (t && n < HEART.max) t.textContent = fill(U.hNext, { t: clock(heartWait()) });
}

// 部屋の 知らせで 描き直す：押して いる 間は 待つ（pressGuard.js）・入力中の コードと カーソルは のこす
function redraw() {
  if (UI.page !== 'pair' || $('base').hidden) return;
  const old = $('pcode'), keep = old && { v: old.value, f: document.activeElement === old, a: old.selectionStart, b: old.selectionEnd };
  render();
  const now = $('pcode');
  if (!now || !keep || now === old) return;
  now.value = keep.v;
  if (keep.f) { now.focus({ preventScroll: true }); try { now.setSelectionRange(keep.a, keep.b); } catch (_) { } }
}

// main.js から 1回：出撃の しかた（startRun）を もらい、部屋の 知らせを 受ける
export function mountPair(startRun) {
  go = startRun; mountPress($('base')); heartWatch(() => later(redraw));
  link.onChange = s => {
    const mate = !!(link.mate() && link.mate().on);
    if (s.code && s.on && mate !== hadMate && ctx.mode === 'base') { if (UI.page!=='pair') toast(mate ? U.pMateIn : U.pMateOut); sfx(mate ? 'equip' : 'back'); }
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
    if (UI.page === 'pair' && !$('base').hidden) later(redraw);
  };
  link.onGo = m => { if (!waiting() || go(m.start, 0, { seed: m.seed, seat: link.s.you }) === false) return false; link.ready(false); sfx('equip'); };   // 2人とも 同じ シードで 出撃（待って いなければ ことわる）
  link.onNo = () => { if (UI.page === 'pair' && ctx.mode === 'base') { toast(U.pMateBusy); sfx('hurt'); } };
  let last;
  setInterval(() => {
    if (invite) joinInvite();
    heartTick();
    const here=waiting();
    if (here && link.s.on) {
      // 待機中は見た目の値だけ比較。変更を送った後は部屋の通知で1回だけ描き直す。
      const g=SAVE.gear, title=equipped() || '';
      if (!last || last.body!==SAVE.body || last.title!==title || last.weapon!==g.weapon ||
          last.armor!==g.armor || last.a!==g.acc[0] || last.b!==g.acc[1]) {
        const look=myLook();
        if (last || JSON.stringify(look)!==JSON.stringify(link.s.seats[link.s.you]?.look)) link.look(look);
        last={body:SAVE.body,title,weapon:g.weapon,armor:g.armor,a:g.acc[0],b:g.acc[1]};
      }
    } else last=null;
    link.ready(here);
  }, 300);   // 待つ 画面に 来た・はなれたを 部屋へ（変わった ときだけ 送る）
}

export function pairPage() {
  const s = link.s, st = allowed(UI.start, SAVE.unlock) ? UI.start : 0;
  if (!s.code || s.you < 0) {   // まだ 部屋に いない
    const zero = heartsNow() <= 0, busy = s.busy || zero;
    return `<div id="st3d" data-m="pen" class="gost"></div><div class="pnl pair">${heartBar()}
      ${s.err ? `<p class="perr" role="alert">${esc(ERR()[s.err] || U.pErrNet)}</p>` : ''}
      <button type="button" class="card mode${busy ? ' off' : ''}" data-a="pairMake"><span class="mi">${GY.users}</span><span class="nt"><b>${U.pMake}</b><small>${U.pMakeSub}</small></span>${GY.next}</button>
      <div class="card pjoin"><label class="nt" for="pcode"><b>${U.pJoin}</b><small>${U.pJoinSub}</small></label>
        <input id="pcode" class="pcode" inputmode="email" lang="en" enterkeyhint="go" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="5" placeholder="ABCDE" aria-label="${U.pCode}">
        <button type="button" class="gold pin${busy ? ' off' : ''}" data-a="pairJoin">${U.pEnter}</button></div>
      <p class="pnote">${zero ? U.hSolo : busy ? U.pLinking : U.pTip}</p></div>`;
  }
  const mate = link.mate(), host = link.isHost(), both = s.on && mate && mate.on, busy = s.phase === 'run' || (mate && !mate.ready), ready = both && !busy && heartsNow() > 0;
  const seat = (who, title, isHost) => {
    const name=titleName(title);
    return `<span class="pseat${s.on?' on':''}">${name?`<strong>${esc(name)}</strong>`:''}<b>${who}${isHost?` · ${U.pHost}`:''}</b></span>`;
  };
  return `<div id="st3d" data-m="pen" data-room="${esc(s.code)}" class="gost reunion">${seat(U.pYou,equipped(),host)}${both?seat(U.pMate,mate.look?.title,!host):''}</div>
    <div class="pnl pair visit">${heartBar()}
    <div class="arrival${both?' together':''}" role="status"><i></i>${!s.on?U.pRe:both?'合流したよ！':mate?'相手の再接続を待っています':'仲間を待っています'}<em>${both?2:1} / 2</em></div>
    <div class="card proom">
      <div><small>${U.pCode}</small><b class="pbig" aria-label="${[...s.code].join(' ')}">${esc(s.code)}</b>
      ${!mate && web ? `<small class="pqrn">${U.pQr}</small>` : ''}</div>
      ${!mate && web ? `<div class="pqr">${qrOf(s.code)}</div>` : ''}</div>
    <p class="pnote" aria-live="polite">${!both ? '' : busy ? U.pMateBusy : host ? `${U.starting} ROLL ${String(st).padStart(2, '0')}` : U.pWaitHost}</p>
    ${host ? `<button type="button" class="gold go${ready ? '' : ' off'}" data-a="pairGo"><span>${U.go2}</span>${GY.arrow}</button>` : ''}
    <button type="button" class="glass pleave" data-a="pairLeave">${U.pLeave}</button></div>`;
}

// base.js の タップから（data-a が pair… の もの）
export function pairTap(a) {
  const s = link.s;
  if (a === 'pairAd') {   // 動画で 全回復（アプリだけ・出せない ときは ひとこと＝待てば 回復する）
    if (!adReady()) { toast(U.hAdNo); sfx('hurt'); return; }
    sfx('tap'); heartAd().then(r => { if (r === 'rewarded') { toast(U.hAdOk); sfx('equip'); } else if (r === 'unavailable') toast(U.hAdNo); });
  }
  else if (a !== 'pairLeave' && heartsNow() <= 0) { toast(U.hZero); sfx('hurt'); }   // ハートが ない 間は 作れない・入れない・出撃できない
  else if (a === 'pairMake') { if (!s.busy) { sfx('tap'); link.create(myLook()); } }
  else if (a === 'pairJoin') {
    const code = codeText($('pcode')?.value);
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
