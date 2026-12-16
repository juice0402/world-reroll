// 画面の 小さな しるし（線の SVG）：もどる・設定・一時停止・振り直し・かぎ・チェック・たす・矢印・剣・ツリー・きらめき
// 物の 絵は ボクセルの アイコン（icons.js）。ここは ボタンの しるし だけ
const sv = (p, vb = 24) => `<svg class="gy" viewBox="0 0 ${vb} ${vb}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
export const GY = {
  back: sv('<path d="M15 5l-7 7 7 7"/>'),
  next: sv('<path d="M9 5l7 7-7 7"/>'),
  arrow: sv('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  gear: sv('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>'),
  pause: sv('<path d="M9 6v12M15 6v12" stroke-width="2.6"/>'),
  play: sv('<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>'),
  burst: sv('<path d="M12 2.5l2.3 7.2 7.2 2.3-7.2 2.3-2.3 7.2-2.3-7.2-7.2-2.3 7.2-2.3z"/><path d="M19 3.5v3M17.5 5h3"/>'),   // 必殺技（きらめき）
  redo: sv('<path d="M19 8a8 8 0 1 0 1.2 6"/><path d="M19.5 3.5V8H15"/>'),
  lock: sv('<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
  check: sv('<path d="M5 12.5l4.2 4.2L19 7"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'),
  sword: sv('<path d="M19 4l-9.5 9.5M19 4h-4M19 4v4M8 12l4 4M6.5 14.5l3 3M4 20l3.5-3.5"/>'),
  shield: sv('<path d="M12 2.5L4 6q0 10 8 15q8-5 8-15z"/>'),
  tree: sv('<circle cx="12" cy="5.5" r="2.3"/><circle cx="6" cy="18" r="2.3"/><circle cx="18" cy="18" r="2.3"/><path d="M11 7.6L7 15.9M13 7.6l4 8.3"/>'),
  sound: sv('<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mute: sv('<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>'),
  home: sv('<path d="M4 11l8-6.5 8 6.5M6.5 9.5V19h11V9.5"/>'),
  users: sv('<circle cx="9" cy="8.5" r="3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M3.5 19c.8-3.4 3-5 5.5-5s4.7 1.6 5.5 5M14.5 14.6c2.6-.6 5 .8 6 4.4"/>'),
  user: sv('<circle cx="12" cy="8.5" r="3.4"/><path d="M5 20c1-4 3.8-6 7-6s6 2 7 6"/>'),
  stats: sv('<path d="M5 19V11M10 19V6M15 19v-5M20 19V9"/>'),
};
