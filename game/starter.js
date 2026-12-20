import { importButton } from './browser.js';
import { STARTERS, STARTER_SKILLS } from './data/starter.js';
import { iconImg } from './icons.js';
import { nameOf } from './data/words.js';

// はじめての 画面：武器 → スキルの 2段。出撃まで セーブしない。
export const FIRST = { weapon: STARTERS[0].id, skill: STARTER_SKILLS[0].id, step: 'weapon', at: 0 };
const btn = (a, o, name) => `<button type="button" class="glass" data-a="${a}" data-id="${o.id}" aria-pressed="false">
          ${iconImg(o.id)}<b>${name}</b><small>${o.style}</small></button>`;

export function starterPage() {
  return `<div class="firstBrand">WORLD REROLL</div>
    <div id="st3d" data-m="pen" class="firstStage"></div>
    <div class="firstPanel">
      <div class="firstStep" data-s="weapon">
        <h1>どの武器が好き？</h1>
        <p>6種類すべて、あとで自由に持ち替えられるよ。</p>
        <div class="firstGrid" role="group" aria-label="最初の武器">${STARTERS.map(w => btn('tryWeapon', w, w.name)).join('')}</div>
      </div>
      <div class="firstStep" data-s="skill">
        <h1>どのスキルが好き？</h1>
        <p>えらばなかったスキルは、あとでスキル屋で買えるよ。</p>
        <div class="firstGrid two" role="group" aria-label="最初のスキル">${STARTER_SKILLS.map(s => btn('trySkill', s, nameOf(s.id))).join('')}</div>
      </div>
      <div class="firstBtns">${importButton()}<button type="button" class="glass" data-a="firstBack">もどる</button><button type="button" class="gold" data-a="firstGo"></button></div>
    </div>`;
}

// 見た目だけを 更新。持ち替えても フォーカスを 保つ。いま 見せる 武器の id を 返す
export function starterShow(page) {
  for (const b of page.querySelectorAll('[data-a="tryWeapon"],[data-a="trySkill"]')) {
    const active = b.dataset.id === (b.dataset.a === 'tryWeapon' ? FIRST.weapon : FIRST.skill);
    b.classList.toggle('sel', active);
    b.setAttribute('aria-pressed', String(active));
  }
  page.querySelector('.firstPanel').dataset.step = FIRST.step;
  page.querySelector('[data-a="firstGo"]').textContent = FIRST.step === 'weapon' ? '次はスキルをえらぶ' : 'この2つで出撃';
  return FIRST.weapon;
}

// 押した 物を うけとる。'go'＝出撃・'tap'＝えらび直した・''＝なにも しない
export function starterTap(page, a, id) {
  const now = performance.now(), quick = now - FIRST.at < 450;   // 段が かわった 直後の 2度押しで 先へ 進まない
  let r = 'tap';
  if (a === 'tryWeapon' && STARTERS.some(o => o.id === id) && id !== FIRST.weapon) FIRST.weapon = id;
  else if (a === 'trySkill' && STARTER_SKILLS.some(o => o.id === id) && id !== FIRST.skill) FIRST.skill = id;
  else if (a === 'firstBack') { FIRST.step = 'weapon'; FIRST.at = now; }
  else if (a === 'firstGo' && !quick) { if (FIRST.step === 'skill') return 'go'; FIRST.step = 'skill'; FIRST.at = now; }
  else r = '';
  if (r) starterShow(page);
  return r;
}
