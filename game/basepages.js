// 拠点の ページ：ホーム・出撃・開始難易度・設定・冒険の あと（ほかは pagegear.js・pageshop.js）。動きは base.js
// 設定は 一時停止の 中でも 同じ 中身を 使う（inPause）
import { SAVE } from './build.js';
import { PENGUIN } from './data/models.js';
import { WORDS, nameOf, fill } from './data/words.js';
import { iconImg } from './icons.js';
import { GY } from './glyphs.js';
import { U, esc, MAT_IDS } from './base.js';

const LOGO = `<svg viewBox="0 0 40 24" aria-hidden="true"><ellipse cx="20" cy="14" rx="17" ry="5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M13 7l7-4 7 4v8l-7 4-7-4z" fill="currentColor" opacity=".92"/><path d="M13 7l7 4 7-4M20 11v8" fill="none" stroke="#2a3446" stroke-width="1.2"/></svg>`;
export const logo = big => `<div class="logo${big ? ' big' : ''}">${LOGO}<span>WORLD REROLL</span><i></i></div>`;

// ホーム：ロゴ・浮き島の ペンギン・装備／スキルツリー・出撃（設定は 右上の 小さな 歯車）
export function homePage() {
  return `<button type="button" class="glass ico tr" data-a="nav" data-p="set" aria-label="${U.settings}">${GY.gear}</button>
    ${logo(true)}<div id="st3d" data-m="pen" class="hst"></div>
    <div class="hbtns"><button type="button" class="glass hb" data-a="nav" data-p="gear">${GY.sword}<i></i><span>${U.gear}</span></button>
    <button type="button" class="glass hb" data-a="nav" data-p="tree">${GY.tree}<i></i><span>${U.treeT}</span></button></div>
    <button type="button" class="gold go" data-a="nav" data-p="go"><span>${U.go2}</span>${GY.arrow}</button>`;
}

// 出撃（27 左）：ソロ／ペア（通信の あとで）
export function goPage() {
  return `<div id="st3d" data-m="pen" class="gost"></div>
    <div class="pnl">
      <button type="button" class="card mode" data-a="nav" data-p="diff"><span class="mi">${GY.user}</span><span class="nt"><b>${U.solo2}</b><small>${U.soloSub}</small></span>${GY.next}</button>
      <button type="button" class="card mode off" data-a="pair"><span class="mi">${GY.users}</span><span class="nt"><b>${U.pair2}</b><small>${U.pairSub}</small></span><em>${U.pairSoon}</em></button>
    </div>`;
}

// 開始難易度（27 右）：解放した 所だけ えらべる（いまは 最初から だけ・ボスの あとで ふえる）
export function diffPage() {
  const rows = [[0, 'grass'], [10, 'desert'], [20, 'snow'], [30, 'grass']].map(([n, d], i) => {
    const open = i === 0, on = i === 0;
    return `<div class="card drw${on ? ' sel' : ''}${open ? '' : ' off'}"><span class="th">${iconImg('world:' + d, null, 'ic')}</span><span class="vl"></span>
      <span class="nt"><b>${n ? fill(U.rollEq, { n }) : U.fromStart}</b>${on ? `<small>${fill(U.nextBoss, { n: n + 10 })}</small>` : ''}</span>${on ? `<span class="okc">${GY.check}</span>` : `<span class="lkc">${GY.lock}<small>${U.lockT}</small></span>`}</div>`;
  }).join('');
  return `<div class="dsp"></div><div class="pnl"><div class="lb">${GY.user}<b>${U.solo2}</b><i></i></div>${rows}
    <button type="button" class="gold go" data-a="solo"><span>${U.go2}</span>${GY.arrow}</button></div>`;
}

// 設定（34 左）：サウンド・操作と 表示・キャラクター（体色）・戻る
export function setPage(inPause) {
  const hx = c => '#' + c.toString(16).padStart(6, '0'), o = SAVE.opt || {};
  const se = o.se ?? .8, oa = o.oa ?? .55, lite = !!o.lite;
  const slider = (k, v, min, max, st) => `<input type="range" class="rng" data-a="range" data-k="${k}" min="${min}" max="${max}" step="${st}" value="${v}" style="--p:${((v - min) / (max - min) * 100).toFixed(0)}%">`;
  return `${inPause ? '' : '<div id="st3d" data-m="pen" class="setst"></div>'}<div class="${inPause ? 'setin' : 'pnl'}">
    <div class="sec"><b>${U.sndT}</b><div class="srow"><span>${U.se}</span>${o.snd === 0 ? GY.mute : GY.sound}${slider('se', se, 0, 1, .05)}</div><small class="st">BGM：${U.bgmSoon}</small></div>
    <div class="sec"><b>${U.ctrlT}</b><div class="srow"><span>${U.stickA}</span>${slider('oa', oa, .15, 1, .05)}</div>
      <div class="srow"><span>${U.lite}<small>${U.liteSub}</small></span><button type="button" class="sw2${lite ? ' on' : ''}" data-a="opt" data-k="lite" data-v="${lite ? 0 : 1}" aria-pressed="${lite}"><i></i></button></div></div>
    <div class="sec"><b>${U.charT}</b><div class="sw">${Object.keys(PENGUIN.bodies).map(id => `<button type="button" data-a="body" data-id="${id}" class="${SAVE.body === id ? 'on' : ''}"><i style="background:${hx(PENGUIN.bodies[id])}"></i><span>${esc(WORDS.body[id])}</span></button>`).join('')}</div></div>
    <button type="button" class="gold" data-a="${inPause ? 'pback' : 'back'}">${U.back}</button>
  </div>`;
}

// 冒険の あと（33）：冒険終了・到達ロール・撃破・獲得ポイント・持ち帰った 素材・戦闘詳細・拠点へ戻る
export function resPage() {
  const r = SAVE.last || { roll: 0, kills: 0, got: 0, pts: 0, bag: {} }, bag = r.bag || {};
  const mats = MAT_IDS.filter(m => bag[m] > 0);
  return `<div class="rtop"><b>${U.resT}</b><i class="dl"></i><span>${U.reachR}<b>${r.roll}</b></span></div><div id="st3d" data-m="pen" class="rst"></div>
    <div class="pnl"><div class="big3 card"><span><small>${U.reachR}</small><b>${r.roll}</b></span><span><small>${U.killsT}</small><b>${r.kills}</b></span><span><small>${U.ptsGot}</small><b>${r.pts || 0}</b></span></div>
      <div class="lb c"><i></i><b>${U.matsGot}</b><i></i></div>
      ${mats.length ? `<div class="mtiles">${mats.map((m, i) => `<div class="card mt2${MAT_IDS.indexOf(m) % 2 ? ' rare' : ''}" style="animation-delay:${i * 70}ms">${iconImg(m, null, 'ic')}<b>×${bag[m]}</b><small>${esc(nameOf(m))}</small></div>`).join('')}</div>` : `<p class="st c">${U.noMatsGot}</p>`}
      <p class="st c note">${U.resNote}</p>
      <button type="button" class="glass rowb" data-a="last">${GY.sword}<span>${U.detailT}</span>${GY.next}</button>
      <div class="drow"><button type="button" class="glass" data-a="solo">${U.again}</button><button type="button" class="gold" data-a="home">${U.backHome}</button></div></div>`;
}
