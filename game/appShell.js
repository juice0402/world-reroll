// アプリの 包み（ios-kobo）との 橋と、アプリ ⇔ ブラウザ版の 行き来。ブラウザでは APP_ の 関数が ないので 何も 起きない
// ・inApp：アプリの 中か（ページの 住所が kobo://… か、包みが 入れる 関数が ある）
// ・招待の QR：アプリの 中の 住所（kobo://）は カメラで 開けないので、工房の 遊ぶ 画面の 住所に する（inviteBase）
// ・お店へ：iPhone・iPad の ブラウザで ?room= つきで 開いた 人に、アプリの ページへの 札を 出す（STORE_OPEN が false の 間は 出さない・アプリの 中では 出さない）
// ・askReview：うれしい 瞬間に レビューの お願い（同じ 版で 1回だけに するのは 包みの 側・出すかは Apple が 決める）
export const WEB_HOME = 'https://asobi-talk.com/games-static/penguin-reroll/';   // 工房の 遊ぶ 画面
export const STORE_URL = 'https://apps.apple.com/jp/app/id6852085657';   // App Store の アプリの ページ（【ios】12/25・Apple ID 6852085657）
export const STORE_OPEN = false;   // お店の ページが 開けるのは リリースの あと＝リリースしたら true に（それまで 札は 出さない）

const has = typeof location !== 'undefined' && typeof window !== 'undefined';
export const inApp = () => has && (location.protocol === 'kobo:' || typeof window.APP_HAPTIC === 'function');
export const inviteBase = () => inApp() ? WEB_HOME : location.origin + location.pathname;
export function askReview() { try { if (has && typeof window.APP_REVIEW === 'function') window.APP_REVIEW(); } catch (_) { } }

const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const storeUrl = () => STORE_OPEN && /^https:\/\/apps\.apple\.com\//.test(STORE_URL) ? STORE_URL : '';
// 招待の リンクで 来た iPhone・iPad の 人へ：部屋の コードを 見せて、アプリの ページへ（えらぶのは 本人・「このままブラウザで遊ぶ」も できる）
export function storeCard(code) {
  const url = storeUrl();
  if (!has || !url || inApp() || !apple() || !/^[A-Z0-9]{5}$/.test(code) || document.getElementById('storeCard')) return false;
  const box = document.createElement('dialog'); box.id = 'storeCard'; box.setAttribute('aria-labelledby', 'storeHeading');
  box.innerHTML = '<b id="storeHeading">アプリ版があります</b><p>アプリを入れて「ペアで出撃」→「コードで入る」に、このコードを入力してください。</p>' +
    '<output>' + code + '</output><a class="gold" href="' + url + '" rel="noopener">App Store でひらく</a>' +
    '<button type="button" class="glass">このままブラウザで遊ぶ</button>';
  document.body.appendChild(box);
  box.addEventListener('close', () => box.remove(), { once: true });
  box.querySelector('button').onclick = () => box.close();
  box.showModal(); return true;
}
