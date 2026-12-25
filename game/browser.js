// 戦闘の面だけでページ操作を止める。ショップ、図鑑、ポーズ、コード入力のスクロールは残す。
import { ctx } from './state.js';
import { stopTrackLoads } from './bgmStore.js';
import { watchRecords, retryRecords } from './saveFix.js';
import { inApp } from './appShell.js';

const $ = id => document.getElementById(id);
const web = () => typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
const installed = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const full = () => document.fullscreenElement || document.webkitFullscreenElement;
const supported = () => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen ||
  document.webkitFullscreenEnabled && document.documentElement.webkitRequestFullscreen);
const icon = paths => '<svg class="gy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths+'"/></svg>';
const expand = icon('M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
const shrink = icon('M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5');
const add = icon('M12 15V3m-4 4 4-4 4 4M7 11H4v10h16V11h-3');
const button = (what, html) => '<button type="button" class="glass" data-a="browser" data-web="'+what+'">'+html+'</button>';
let install, switching = false;
// ゲーム工房の ページだけ：工房の 取りこみが index.html に window.KOBO_HOME='/kobo/<作品>' を 置くと「ゲーム工房にもどる」が 出る（アプリ・ほかの 所では 出ない）
const koboHome = () => typeof window !== 'undefined' && typeof window.KOBO_HOME === 'string' && /^\/(?!\/)/.test(window.KOBO_HOME) ? window.KOBO_HOME : '';
export const koboRow = paused => !paused && koboHome() ? '<div class="webTools">'+button('kobo','ゲーム工房にもどる')+'</div>' : '';
// Game Center の 画面（アプリで サインインできた ときだけ）
export const gcRow = paused => !paused && typeof window !== 'undefined' && window.APP_GAMECENTER === true ? '<div class="webTools">'+button('rank','ランキング')+button('achv','実績')+'</div>' : '';
const fullLabel = () => full() ? shrink+'全画面を終了' : expand+'全画面にする';

export function browserRows(paused) {
  if (!web()) return '';
  const screen = supported() || full() ? button('screen',fullLabel()) : '';
  const home = paused ? '' : button('home',add+(installed()?'セーブの保存':'ホームに追加'));
  return screen || home ? '<div class="webTools">'+screen+home+'<small hidden role="status"></small></div>' : '';
}
// アプリでは 読みこみ（引き継ぎ）だけ 出す：書き出し（設定の「セーブの保存」＝browserRows）は web() の ときだけ＝アプリでは 出ない（しょーくん 12/25）
export const importButton = () => (web() || inApp()) && !new URLSearchParams(location.search).has('scene')
  ? button('import','引き継ぎ') : '';

function refresh() {
  for (const b of document.querySelectorAll('[data-web=screen]')) {
    b.innerHTML = fullLabel();
    b.disabled = switching;
    b.setAttribute('aria-pressed',String(!!full()));
  }
}
function message(button, text) {
  const el = button.closest('.webTools')?.querySelector('small');
  if (el) { el.textContent=text; el.hidden=!text; }
}

// iPad はスワイプ等、ブラウザ側の操作でも解除できる。再入場は次の明示タップだけ。
async function toggle(button) {
  if (switching) return;
  switching=true; refresh(); message(button,'');
  try {
    const root=document.documentElement;
    if (full()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (document.fullscreenEnabled && root.requestFullscreen) await root.requestFullscreen();
    else await root.webkitRequestFullscreen();
  } catch {
    message(button,'全画面を切り替えられませんでした。通常表示で遊べます。');
  } finally {
    switching=false; refresh();
  }
}

function showConflict() {
  if ($('saveConflict')) return;
  // この画面は再読込専用。ボタンの初タッチで古い画面の曲を取りに行かない。
  stopTrackLoads();
  const box=document.createElement('dialog');
  box.id='saveConflict';
  box.setAttribute('aria-labelledby','conflictHeading');
  box.innerHTML='<header id="conflictHeading">別の画面で記録が変わりました</header>'+
    '<p>上書きを防ぐため、この画面では保存を止めました。続きは最新の画面で遊んでください。</p>'+
    '<p>読み直すと、この画面で保存していない進行は失われます。</p>'+
    '<button type="button" class="gold">最新の記録を読み込む</button>';
  box.querySelector('button').onclick=()=>location.reload();
  box.addEventListener('cancel',e=>e.preventDefault());
  document.body.append(box);
  box.showModal();
}

function saveStatus(blocked,pending,unreadable) {
  let button=$('saveRetry');
  if (!blocked.length && !pending) { button?.remove(); return; }
  if (!button) {
    button=document.createElement('button');
    button.type='button';
    button.id='saveRetry';
    button.setAttribute('aria-live','polite');
    document.body.append(button);
  }
  const what=unreadable ? '進行・図鑑' : blocked.map(k=>k.includes('.guide.')?'図鑑':'進行').join('・');
  button.textContent=pending?'未保存・再試行':what+'の保存停止中 ⓘ';
  button.onclick=()=>{
    if (pending) {
      if (!retryRecords() && !$('saveConflict')) alert('まだ保存できません。画面を閉じずに、空き容量と保存設定を確認してください。');
    } else alert(what+'の記録が読めないため、元の記録を保護しています。新しい変更は保存されません。保存設定とゲームの版を確認してください。');
  };
}

export function mountBrowser(layout) {
  const stopScroll = e => {
    if (e.cancelable && ctx.mode==='battle' && $('pause').hidden) e.preventDefault();
  };
  // touch-action の補助。タップと複数の指の pointer イベントを維持する。
  for (const id of ['stage','signs','training','tgtBtn','pauseBtn']) {
    for (const name of ['touchmove','gesturestart','gesturechange'])
      $(id).addEventListener(name,stopScroll,{passive:false});
  }
  watchRecords(showConflict,saveStatus);
  if (!web()) return;
  function change() {
    ctx.hold?.clear();
    refresh();
    requestAnimationFrame(layout);
  }
  for (const event of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(event,change);
  for (const event of ['fullscreenerror','webkitfullscreenerror']) document.addEventListener(event,()=>{
    for (const b of document.querySelectorAll('[data-web=screen]')) message(b,'全画面を切り替えられませんでした。');
  });
  window.addEventListener('pageshow',refresh);
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); install=e; });
  window.addEventListener('appinstalled',()=>{ install=null; $('browserDialog')?.querySelector('[data-install]')?.remove(); });
}

function instructions() {
  if (installed()) return 'このアプリの装備・素材・設定と図鑑を、ひとつのファイルに保存できます。';
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  return apple
    ? 'Safariの共有メニューで「ホーム画面に追加」を選びます。「Webアプリとして開く」があればオンにして追加してください。'
    : 'ブラウザのメニューから「ホーム画面に追加」または「アプリをインストール」を選びます。表示されない場合はそのまま遊べます。';
}

function panel(read) {
  if ($('browserDialog')) return;
  const box=document.createElement('dialog');
  box.id='browserDialog'; box.setAttribute('aria-labelledby','webHeading');
  const title = read?'セーブの引き継ぎ':installed()?'セーブの保存':'ホーム画面に追加';
  const help = read ? '前の端末やブラウザの設定で書き出した、セーブのファイルを選んでください。' : instructions();
  box.innerHTML='<header>'+add+'<b id="webHeading">'+title+'</b></header><p>'+help+'</p>'+
    (read?'':'<div class="webHelp"><b>今の冒険を引き継ぐには</b><p>保存先が分かれることがあります。先にセーブを書き出し、新しい画面の武器選びで「引き継ぎ」を押してください。自動では同期されません。</p></div>')+
    '<section role="status"></section><div class="webActions"></div><button type="button" class="glass" data-web-close>閉じる</button>';
  document.body.appendChild(box);
  box.addEventListener('close',()=>box.remove(),{once:true});
  box.querySelector('[data-web-close]').onclick=()=>box.close();
  box.showModal();
  const status=box.querySelector('section'), actions=box.querySelector('.webActions');
  if (!read && install && !installed()) {
    const go=document.createElement('button');
    go.type='button'; go.dataset.install=''; go.className='glass'; go.textContent='インストール';
    go.onclick=async()=>{
      const prompt=install; install=null; go.remove();
      try { await prompt.prompt(); } catch { status.textContent='ブラウザのメニューから追加してください。'; }
    };
    actions.append(go);
  }
  if (new URLSearchParams(location.search).has('scene')) return;
  // ファイル処理は設定を開いた時だけ取得。読込中に閉じても次の画面を更新しない。
  import('./browserSave.js').then(m=>{
    if (box.open) m.setupTransfer(box,read);
  }).catch(()=>{status.textContent='読み込めませんでした。通信状態を確認して、もう一度お試しください。';});
}

export function browserTap(b) {
  if (b.dataset.web==='screen') return toggle(b);
  if (b.dataset.web==='rank') return void window.APP_RANKING?.();
  if (b.dataset.web==='achv') return void window.APP_ACHIEVEMENTS?.();
  if (b.dataset.web==='kobo') { if (koboHome()) location.href = koboHome(); return; }
  if (ctx.mode==='base' && !document.querySelector('#sheet:not([hidden])')) panel(b.dataset.web==='import');
}
