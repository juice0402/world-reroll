// 場面（?scene=名前）：遊んで 待たなくても たしかめられる。tools/shot.py が 撮る
// 拠点：home ホーム／base 装備（無属性の ビルド）／stats ステータス／tree ツリー（魔法タンク）／go 出撃／set 設定／chg 変更の 一覧／det くわしく／cus カスタム／smith scholar jeweler master お店
// ビルドで 戦う：b_plain b_shield b_mage b_summon b_amber（敵 60体・3秒）
// drop 札が 落ちてくる とちゅう／signs 札が つるされた／choose 札を えらんだ
// pause 一時停止／hurt 体力が へった／fx エフェクト／start ふつう／walk スティックを 右上に たおして あるく／choose 3つから えらぶ／danger くずれる 側に いる／fall 落ちる／build 組み上がる／horde 敵 200体／staff 杖／dead たおれた
import { fillGauge, choose } from './roll.js';
import { TUNE } from './data/tune.js';
import { wave, foes } from './enemies.js';
import { setDown } from './player.js';
import { applyBuild, SAVE } from './build.js';
import { DIMS } from './data/dims.js';
import { spawnDrop, spawnItem } from './drops.js';
import { healFx, burnFx, scorch } from './fx16.js';
import { addBarrier, poison } from './proc.js';
import { ctx } from './state.js';
import { UI } from './base.js';
import { initField } from './field.js';
import { spawnChests } from './adventure.js';
import { ICON_OF } from './data/iconmodels.js';
import { iconImg } from './icons.js';
import { nameOf } from './data/words.js';
import { applyShot } from './shots.js';

// icons：品の アイコンを 名前つきで ならべる 見本（&p=0,1,2… ページ・1ページ 40こ・&only=id,id で しぼる）。武器・防具・ツリーの 点は のぞく
function iconSheet() {
  const q = new URLSearchParams(location.search), only = q.get('only'), p = +(q.get('p') || 0), px = +(q.get('s') || 56);   // &s=画素 で 大きく
  const ids = only ? only.split(',') : Object.keys(ICON_OF).filter(id => !/^(weapon|armor)/.test(ICON_OF[id][0]) && !/^[adhso][1-4]$/.test(id) && !['atk', 'def', 'spd', 'odd'].includes(id));
  const el = document.createElement('div'); el.id = 'iconSheet';
  el.innerHTML = `<style>#iconSheet{position:fixed;inset:0;z-index:99;background:#26303c;color:#f4efe2;display:grid;grid-template-columns:repeat(${px > 80 ? `auto-fill,minmax(${px + 8}px,1fr)` : "5,1fr"});align-content:start;gap:4px 2px;padding:8px 4px;overflow:auto;font:10px/1.2 sans-serif}#iconSheet div{text-align:center}#iconSheet img{width:${px}px;height:${px}px;display:block;margin:0 auto}#iconSheet i{display:block;opacity:.6;font-style:normal}</style>`
    + ids.slice(p * 40, p * 40 + 40).map(id => `<div>${iconImg(id)}<b>${nameOf(id)}</b><i>${id}</i></div>`).join('');
  document.body.appendChild(el);
}

export function applyScene(name, step, toBase) {
  if (name.startsWith('shot_')) return applyShot(name.slice(5), step, toBase);   // App Store の スクショの 場面（shots.js）
  if (toBase) {
    SAVE.mats = { leaf: 34, sand: 22, frost: 9, gleaf: 1 }; applyBuild(name === 'tree' ? 'mage' : 'plain');
    if (name === 'tree') { delete SAVE.tree.o2; }
    // 拠点の ページ（chg 変更の 一覧・det くわしく・cus カスタム・smith〜master お店）
    if (name === 'chg') Object.assign(UI, { slot: 'weapon', pick: 'roundShield', wk: 'all' });
    if (name === 'det') { Object.assign(UI, { slot: 'weapon', pick: 'roundShield' }); SAVE.own.roundShield = 1; }
    if (name === 'cus') Object.assign(UI, { slot: 'weapon', hole: 1, cpick: null });
    if (name === 'res') SAVE.last = { roll: 7, kills: 236, got: 31, pts: 3, bag: { leaf: 14, gleaf: 1, sand: 12, amber: 1, frost: 3 }, dmg: [['ironSword', 5320], ['shock', 1210]], fires: [['shock', 88]], healed: 40, barrier: 0, capped: 0, ok: 1 };
    if (['smith', 'scholar', 'jeweler', 'master'].includes(name)) Object.assign(UI, { shop: name, tab: 0, spick: null });
    toBase();
    const click = sel => { const el = document.querySelector(sel); if (el) el.click(); };
    if (name === 'stats') setTimeout(() => click('[data-a="stats"]'), 400);
    return;
  }
  if (name === 'icons') return iconSheet();
  const P = ctx.P, R = ctx.R;
  if (name.startsWith('b_')) { ctx.useBuild(name.slice(2)); const run2 = sec => step(Math.round(sec / .05)); ctx.P.pos.set(-3, 0, 4); wave(0, 36); wave(1, 24); for (const e of foes) if (e.pk) e.pk.aggro = true; run2(3.2); ctx.P.spT = 0; run2(.3); return; }
  const run = (sec) => step(Math.round(sec / .05));
  // w_左_右：その 世界で はじめる（例 w_volcano_forest・w_crystal_gold）。宝箱の 世界は 宝箱も
  if (name.startsWith('w_')) { const [a, b] = name.slice(2).split('_'); initField(a, b || a, 1); wave(0, 14); wave(1, 14); for (const i of [0, 1]) if ([a, b || a][i] === 'gold') spawnChests(i, 6); run(1.4); return; }
  if (name === 'start') { wave(0, 10); wave(1, 10); run(1.2); }
  else if (name === 'pause') { wave(0, 14); wave(1, 10); run(1); P.hp = P.max * .6; run(.1); document.getElementById('pauseBtn').click(); }
  else if (name === 'hurt') { P.pos.set(3, 0, 5); wave(0, 14); wave(1, 10); run(1); P.hp = P.max * .55; run(.1); }
  else if (name === 'choose') { P.pos.set(3, 0, 5); wave(0, 14); wave(1, 10); run(.8); fillGauge(); run(1.5); choose(1); run(.2); }
  else if (name === 'drop') { P.pos.set(3, 0, 5); wave(0, 14); wave(1, 10); run(.6); fillGauge(); run(.35); }
  else if (name === 'signs') { P.pos.set(3, 0, 5); wave(0, 14); wave(1, 10); run(.6); fillGauge(); run(1.6); }
  else if (name === 'danger') { P.pos.set(-4, 0, 5); wave(0, 12); wave(1, 8); run(.6); fillGauge(); run(R.warn + TUNE.escapeSec - 2.4); }
  else if (name === 'fall') { P.pos.set(3, 0, 5); wave(0, 16); run(.6); fillGauge(); run(.1); choose(2); run(R.warn + TUNE.escapeSec - .1 + .55); }
  else if (name === 'build') { P.pos.set(3, 0, 5); wave(0, 6); fillGauge(); run(.1); choose(0); run(R.warn + TUNE.escapeSec + TUNE.fallSec + .9); }
  else if (name === 'walk') { wave(0, 8); wave(1, 8); ctx.hold.stick.sim(.45, -.89); run(1.4); }
  else if (name === 'horde') { wave(0, 100); wave(1, 100); run(1.5); }
  else if (name === 'loot') {
    for (const [i, id] of ['grass','desert','snow','forest','volcano','crystal'].entries()) {
      spawnItem(P.pos.x + (i - 2.5) * 1.1, P.pos.z - 4.5, i % 2 ? DIMS[id].rare : DIMS[id].drop, !!(i % 2));
    }
    spawnItem(P.pos.x, P.pos.z, DIMS.grass.rare); run(1.2);
  }
  else if (name === 'drops') { for (let i = 0; i < 18; i++) spawnDrop(-1 + (i % 6) * .9 - 2, 3 + (i / 6 | 0) * .9, 'grass', i === 4 ? 'rare' : 'yes'); P.pos.set(4, 0, 8); run(1); }
  else if (name === 'fx') {   // エフェクト：バリア・回復・燃える 敵・こげ跡・毒の もや・弧
    P.pos.set(-3, 0, 4); wave(0, 18); for (const e of foes) if (e.pk) e.pk.aggro = true; run(1.4); addBarrier(60);
    foes.forEach((e, i) => { if (i % 3 === 0) burnFx(e, 5); else if (i % 3 === 1) poison(e, 5, 1, 'test'); }); scorch(P.pos.x + 1.5, P.pos.z - 1, 1.2); healFx(P.pos.x, P.pos.z, true); run(.25);
  }
  else if (name === 'dead') { wave(0, 10); run(.5); setDown('hp'); run(1.5); }
}
