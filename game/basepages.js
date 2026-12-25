import { materials } from './shopKit.js';
import { REWARD } from './data/tune.js';
import { pairedResult, roomStatus } from './pairPage.js';
import { browserRows, koboRow, gcRow } from './browser.js';
import { shopNews } from './report.js';
// 拠点の ページ：ホーム・出撃・開始難易度・設定・冒険の あと（ほかは pagegear.js・pageshop.js）。動きは base.js
// 設定は 一時停止の 中でも 同じ 中身を 使う（inPause）
import { ceremony,itinerary,specialMat } from './results.js';
import { SAVE } from './build.js';
import { guideButton } from './guide.js';
import { equipped, titleName, unlockedNow } from './guideRecord.js';
import { PENGUIN } from './data/models.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { iconImg } from './icons.js';
import { GY } from './glyphs.js';
import { BGM } from './data/bgm.js';
import { U, UI, esc, MAT_IDS } from './base.js';
import { allowed, difficulty, interval, unlocked } from './difficulty.js';

const LOGO = `<svg viewBox="0 0 40 24" aria-hidden="true"><ellipse cx="20" cy="14" rx="17" ry="5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M13 7l7-4 7 4v8l-7 4-7-4z" fill="currentColor" opacity=".92"/><path d="M13 7l7 4 7-4M20 11v8" fill="none" stroke="#2a3446" stroke-width="1.2"/></svg>`;
export const logo = big => `<div class="logo${big ? ' big' : ''}">${LOGO}<span>ペンギンリロール</span><i></i></div>`;

// ホーム：ロゴ・浮き島の ペンギン・装備／スキルツリー・出撃（設定は 右上の 小さな 歯車）
export function homePage() {
  const status = roomStatus();
  return `<button type="button" class="glass ico tr" data-a="nav" data-p="set" aria-label="${U.settings}">${GY.gear}</button>
    ${guideButton()}${logo(true)}<button type="button" aria-label="ペンギンに挨拶" data-a="greet" id="st3d" data-m="pen" class="hst"><span class="guideTitle" id="homeTitle" ${equipped() ? "" : "hidden"}>${titleName(equipped())}</span></button>
    <div class="hbtns">${SAVE.last?.got && !SAVE.last.ok ? shopNews(SAVE.last) : ''}
    <button type="button" class="glass hb" id="pairHome" data-a="nav" data-p="pair" ${status?'':'hidden'}>${GY.users}${U.pRoom}<small aria-live="polite">${status}</small>${GY.next}</button>
    <button type="button" class="glass hb" data-a="nav" data-p="gear">${GY.sword}<i></i><span>${U.gear}</span></button>
    <button type="button" class="glass hb" data-a="nav" data-p="tree">${GY.tree}<i></i><span>${U.treeT}</span></button></div>
    <button type="button" class="gold go" data-a="nav" data-p="go"><span>${U.go2}</span>${GY.arrow}</button>`;
}

// 出撃（27 左）：ソロ／ペア（ペアの 先は pairPage.js）
export function goPage() {
  return `<div id="st3d" data-m="pen" class="gost"></div>
    <div class="pnl">
      <button type="button" class="card mode" data-a="nav" data-p="diff"><span class="mi">${GY.user}</span><span class="nt"><b>${U.solo2}</b><small>${U.soloSub}</small></span>${GY.next}</button>
      <button type="button" class="card mode" data-a="nav" data-p="pair"><span class="mi">${GY.users}</span><span class="nt"><b>${U.pair2}</b><small>${U.pairSub}</small></span>${GY.next}</button>
    </div>`;
}

// 解放済みの開始地点と、その先の予告。ボス撃破済みの地点へはいつでも戻れる。
export function diffPage() {
  const max = unlocked(SAVE.unlock);
  const st = allowed(UI.start,max) ? UI.start : 0;
  const d = difficulty(st);
  const worlds = ['grass','desert','snow','forest','volcano','crystal'];
  const rows = [];
  for (let n = 0; n <= Math.max(3*interval,max+interval); n += interval) {
    const i = n / interval, open = n <= max, on = n === st, m = difficulty(n);
    rows.push(`<button type="button" class="card drw${on ? ' sel' : ''}${open ? '' : ' off'}" data-a="diff" data-n="${n}" aria-pressed="${on}" aria-disabled="${!open}">
      <span class="th">${iconImg('world:' + worlds[i%worlds.length], null, 'ic')}</span>
      <span class="nt"><b>ROLL ${String(n).padStart(2,'0')}</b><small>${fill(open ? U.nextBoss : U.rollLock,{n:open?n+interval:n})}</small></span>
      <span class="yield">${U.normalMat}<strong>×${m.materials}</strong></span>
      <span class="okc">${on ? GY.check : open ? '' : GY.lock}</span></button>`);
  }
  const stats = [[U.foeLife,d.hp],[U.foePower,d.attack],[U.rareOdds,d.rare],[U.bossMat,d.unique],[U.skillExp,d.xp]];
  return `<div id="st3d" data-m="pen" class="dsp"></div><div class="pnl tiers">
    <div class="lb">${GY.user}<b>${U.solo2}</b><i></i><span>${U.starting} ROLL ${String(st).padStart(2,'0')}</span></div>
    <div class="scroll tierRows">${rows.join('')}</div>
    <div class="tierStats" aria-live="polite">${stats.map(([label,x])=>`<span>${label}<b>×${+x.toFixed(2)}</b></span>`).join('')}</div>
    <button type="button" class="gold go" data-a="solo"><span>${U.go2}</span>${GY.arrow}</button></div>`;
}

// 設定（34 左）：サウンド・操作と 表示・キャラクター（体色）・戻る
export function setPage(inPause) {
  const hx = c => '#' + c.toString(16).padStart(6, '0'), o = SAVE.opt || {};
  const se = o.se ?? .8, bgm = o.bgm ?? BGM.vol, oa = o.oa ?? .55, lite = !!o.lite, num = o.num !== 0;
  const slider = (k, v, min, max, st) => `<input type="range" class="rng" data-a="range" data-k="${k}" min="${min}" max="${max}" step="${st}" value="${v}" style="--p:${((v - min) / (max - min) * 100).toFixed(0)}%">`;
  return `${inPause ? '' : '<div id="st3d" data-m="pen" class="setst"></div>'}<div class="${inPause ? 'setin' : 'pnl'}">
    <div class="sec"><b>${U.sndT}</b><div class="srow"><span>${U.se}</span>${o.snd === 0 ? GY.mute : GY.sound}${slider('se', se, 0, 1, .05)}</div><div class="srow"><span>${U.bgm}</span>${bgm > 0 ? GY.sound : GY.mute}${slider('bgm', bgm, 0, 1, .05)}</div></div>
    <div class="sec"><b>${U.ctrlT}</b><div class="srow"><span>${U.stickA}</span>${slider('oa', oa, .15, 1, .05)}</div>
      <div class="srow"><span>${U.lite}<small>${U.liteSub}</small></span><button type="button" class="sw2${lite ? ' on' : ''}" data-a="opt" data-k="lite" data-v="${lite ? 0 : 1}" aria-pressed="${lite}"><i></i></button></div>
      <div class="srow"><span>${U.num}<small>${U.numSub}</small></span><button type="button" class="sw2${num ? ' on' : ''}" data-a="opt" data-k="num" data-v="${num ? 0 : 1}" aria-pressed="${num}"><i></i></button></div></div>
    ${browserRows(inPause)}${gcRow(inPause)}
    <div class="sec"><b>${U.charT}</b><div class="sw">${Object.keys(PENGUIN.bodies).map(id => `<button type="button" data-a="body" data-id="${id}" class="${SAVE.body === id ? 'on' : ''}"><i style="background:${hx(PENGUIN.bodies[id])}"></i><span>${esc(WORDS.body[id])}</span></button>`).join('')}</div></div>
    <button type="button" class="gold" data-a="${inPause ? 'pback' : 'back'}">${U.back}</button>${koboRow(inPause)}
  </div>`;
}

// 冒険の あと（33）：冒険終了・到達ロール・撃破・獲得ポイント・持ち帰った 素材・戦闘詳細・拠点へ戻る
// 冒険の あと（33・35）：帰還成功（晴れ・ぴょん・ぜんぶ 持ちかえり）／冒険終了（夕方・すわる・救済枠で 素材を えらぶ）
export function resPage() {
  const r = SAVE.last || { roll: 0, kills: 0, got: 0, pts: 0, bag: {} }, bag = r.bag || {}, P = SAVE.pend;
  const wanted=materials();
  const mats = MAT_IDS.filter(m => bag[m] > 0);
  const tile = (m, n, i, cls = '') => `<div class="card mt2${specialMat(m) ? ' rare' : ''}${cls}" style="animation-delay:${REWARD.appear+Math.min(i,8)*REWARD.stagger}ms">${MAT_IDS.includes(m)?iconImg(m,null,'ic'):'<span class="ic">?</span>'}<b>×${n}</b><small>${wanted.has(m)?'★ ':''}${esc(MAT_IDS.includes(m)?nameOf(m):m)}</small></div>`;
  const choices=P?MAT_IDS.filter(m=>P.bag[m]>0):[];
  // 旧版の素材も選択可能にし、名前が未登録でも確定を妨げない。
  if (P) for (const k of Object.keys(P.bag)) if (P.bag[k]>0 && !choices.includes(k)) choices.push(k);
  choices.sort((a,b)=>wanted.has(b)-wanted.has(a));
  const sel=(UI.rsel||[]).filter(m=>choices.includes(m));
  const limit=Math.min(P?.slots||0,choices.length);
  const disabled=limit>0 && !sel.length;
  const count=UI.reward?0:unlockedNow().length;
  const news=P||UI.reward?'':shopNews(r);
  const prizes=count?`<button type="button" class="glass rsPrizes" data-prizes><small>獲得称号</small><b>${count}件</b>${GY.next}</button>`:'';
  const notices=news||prizes?`<div class="rsNotices">${news}${prizes}</div>`:'';
  const exit = `<div class="drow">${pairedResult() ? `<button type="button" class="glass" id="pairResume" data-a="resumeRoom">${U.pResume}</button>` : `<button type="button" class="glass" data-a="solo">${U.again}</button>`}<button type="button" class="gold" data-a="home">${U.backHome}</button></div>`;
  // 旧セーブに数量ゼロの袋だけが残っていれば、拠点ボタンで空の救済を確定する。
  const empty=P && !choices.length;
  if (!UI.reward || empty) return `${ceremony(r,r.ok?U.resOk:U.resT,LOGO)}
    <div class="pnl rsPanel"><div class="big3 card"><span><small>${U.reachR}</small><b>${r.roll}</b></span><span><small>${U.killsT}</small><b>${r.kills}</b></span><span><small>${U.ptsGot}</small><b>${r.pts || 0}</b></span></div>
      ${itinerary(r)}${notices}
      <button type="button" class="glass rowb" data-a="last">${GY.sword}<span>${U.detailT}</span>${GY.next}</button>
      ${empty?`<button type="button" class="gold" data-a="rkeep">${U.backHome}</button>`:P||mats.length?`<button type="button" class="gold" data-a="reward">素材へ${GY.next}</button>`:exit}</div>`;
  const body = P ? `<div class="lb c" role="status"><i></i><b>${fill(U.rescueT,{a:sel.length,n:limit})}</b><i></i></div>
      <div class="mtiles">${choices.map((m,i)=>`<button type="button" class="rp" aria-pressed="${sel.includes(m)}" data-a="rpick" data-k="${esc(m)}">${tile(m,P.bag[m],i,sel.includes(m)?' sel':' dim')}</button>`).join('')}</div>
      <button type="button" class="gold${UI.rArm?' arm':''}" data-a="rkeep" ${disabled?'disabled':''}>${UI.rArm?U.rescueAsk:U.rescueKeep}</button>`
    : `<div class="lb c"><i></i><b>${U.matsGot}${mats.length?'　'+mats.length+'種 ・ '+mats.reduce((a,m)=>a+bag[m],0)+'個':''}</b><i></i></div>
      ${mats.length ? `<div class="mtiles">${mats.map((m, i) => tile(m, bag[m], i)).join('')}</div>` : `<p class="st c">${U.noMatsGot}</p>`}
      ${exit}`;
  return `${ceremony({ok:true},P?'素材を選ぶ':'全回収',LOGO)}
    <div class="pnl rsPanel loot${P?' choosing':''}">${body}</div>`;
}
