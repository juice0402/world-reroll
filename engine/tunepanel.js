// ボクセルエンジン：URL の指定（?dev=1・?scene=名前）と調整パネル
const q = new URLSearchParams(location.search), h = location.hash;
export const isDev = q.has('dev') || /dev/.test(h) || !!window.__DEV__;
export const sceneName = q.get('scene') || (h.match(/scene=(\w+)/) || [])[1] || 'start';

// 表（tune）の数字をスライダーで動かし、変えた数字だけを1行でコピーする
// rows の1行：[名前, ラベル, 最小, 最大, きざみ]  actions：[[ボタンの字, する事], …]（確かめ用のボタン）
export function mountTunePanel({ btn, tune, rows, label, onChange, toast, actions = [] }) {
  const tune0 = Object.assign({}, tune);
  if (!isDev) { btn.hidden = true; return; }
  const p = document.createElement('div'); p.id = 'tune'; p.hidden = true;
  p.innerHTML = '<h2>調整パネル<button type="button" data-a="close">とじる</button></h2><div class="rows"></div>' +
    '<textarea rows="2" readonly aria-label="変えた数字"></textarea>' +
    '<div class="row"><button type="button" data-a="copy">コピーする</button><button type="button" data-a="reset" class="sub">もとにもどす</button></div>' +
    (actions.length ? '<div class="row acts">' + actions.map((a, i) => `<button type="button" class="sub" data-a="act" data-i="${i}">${a[0]}</button>`).join('') + '</div>' : '');
  document.body.appendChild(p);
  const box = p.querySelector('.rows'), ta = p.querySelector('textarea');
  const text = () => {
    const ch = {}; for (const k in tune) if (tune[k] !== tune0[k]) ch[k] = tune[k];
    ta.value = Object.keys(ch).length ? label + ' ' + JSON.stringify(ch) : '（まだ変えていないよ）';
  };
  const draw = () => {
    box.innerHTML = rows.map(([k, l, mn, mx, st]) =>
      `<div class="tr"><label for="t_${k}">${l}</label><output id="o_${k}">${tune[k]}</output><input type="range" id="t_${k}" min="${mn}" max="${mx}" step="${st}" value="${tune[k]}"></div>`).join('');
    for (const [k] of rows) {
      const inp = p.querySelector('#t_' + k);
      inp.addEventListener('input', () => { tune[k] = +inp.value; p.querySelector('#o_' + k).textContent = inp.value; onChange && onChange(k); text(); });
    }
    text();
  };
  btn.addEventListener('click', () => { p.hidden = !p.hidden; if (!p.hidden) draw(); });
  p.addEventListener('click', e => {
    const a = e.target.dataset && e.target.dataset.a;
    if (a === 'close') p.hidden = true;
    else if (a === 'act') actions[+e.target.dataset.i][1]();
    else if (a === 'reset') { Object.assign(tune, tune0); draw(); onChange && onChange('*'); }
    else if (a === 'copy') {
      try { ta.select(); } catch (_) { }
      try { navigator.clipboard.writeText(ta.value).then(() => toast('コピーしたよ。チャットに はってね'), () => toast('上の文字を 長おしで コピーしてね')); }
      catch (_) { toast('上の文字を 長おしで コピーしてね'); }
    }
  });
}
