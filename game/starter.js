import { STARTERS } from './data/starter.js';
import { iconImg } from './icons.js';

export function starterPage() {
  return `<div class="firstBrand">WORLD REROLL</div>
    <div id="st3d" data-m="pen" class="firstStage"></div>
    <div class="firstPanel">
      <h1>どの武器が好き？</h1>
      <p>6種類すべて、あとで自由に持ち替えられるよ。</p>
      <div class="firstGrid" role="group" aria-label="最初の武器">
        ${STARTERS.map(w => `<button type="button" class="glass" data-a="tryWeapon" data-id="${w.id}" aria-pressed="false">
          ${iconImg(w.id)}<b>${w.name}</b><small>${w.style}</small></button>`).join('')}
      </div>
      <button type="button" class="gold" data-a="firstGo"></button>
    </div>`;
}

// 見た目だけを更新。持ち替えてもフォーカスを保ち、出撃までセーブしない。
export function previewWeapon(page, weapon) {
  for (const b of page.querySelectorAll('[data-a="tryWeapon"]')) {
    const active = b.dataset.id === weapon.id;
    b.classList.toggle('sel', active);
    b.setAttribute('aria-pressed', String(active));
  }
  page.querySelector('[data-a="firstGo"]').textContent = weapon.name + 'で出撃';
}
