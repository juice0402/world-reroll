// ペンギンの ポーズ（設定画 17）：待機・よちよち・踏みこみ攻撃・ダウン（目は へ・星が 回る）・必殺技の 準備（金の ふちと きらめき）
// 部品の 回転だけ（形は game/penguin.js）。主人公・拠点の 見本・ポーズの 見本で 同じ
// s：{ t 時間, dt, mv 歩いている, wt 歩いた 時間, sw 攻撃の のこり 1→0, down たおれた すすみ 0〜1, ready 必殺技が 使える, hold 拠点で 武器を 前に }
const ease = x => 1 - (1 - x) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;

export function posePenguin(pg, s) {
  const { body, fr, fl, ft, tail, wg, eyes } = pg, t = s.t, W = pg.W || {};
  const kind = W.bash ? 'bash' : W.kind === 'arc' ? 'arc' : 'bolt';
  const sw = s.sw || 0, p = 1 - sw, atk = sw > 0;
  const e = atk && kind !== 'bolt' ? (p < .25 ? p / .25 : 1 - (p - .25) / .75) : 0;   // 踏みこみ：はやく 入って ゆっくり もどる
  const w = s.mv ? Math.sin(s.wt * 13) : 0, bob = Math.sin(t * 2.4);
  // 風（マフラーの なびき）：止まる 0・歩く .55・攻撃 1 を なめらかに
  const wind = Math.max(s.mv ? .55 : 0, atk && kind !== 'bolt' ? 1 : 0);
  pg.wind = lerp(pg.wind || 0, wind, Math.min(1, (s.dt || .016) * 7));
  const k = pg.wind;

  if (s.down > 0) { pose_down(pg, s, ease(Math.min(1, s.down))); return; }
  eyes.open.visible = true; eyes.shut.visible = false; pg.stars.visible = false; wg.visible = !pg.noWeapon;
  // 体：待機は 小さく 上下・歩くと 前に 傾けて 左右に 5〜8度・踏みこみは 低く 前へ
  body.position.set(0, s.mv ? Math.abs(w) * .05 : .012 + bob * .012 - e * .07, e * .1);
  body.rotation.set((s.mv ? .12 : 0) + e * .4, 0, w * .12 + (s.mv ? 0 : Math.sin(t * 1.2) * .02));
  // 足：よちよちは かわりばんこに 上げる・踏みこみは 右足を 前・左足を うしろ
  for (let i = 0; i < 2; i++) {
    const u = i ? w : -w, lift = Math.max(0, u);
    ft[i].position.set(i ? .17 : -.17, lift * .08 + e * .1, .06 + u * .05 + (i ? -e * .12 : e * .1));
    ft[i].rotation.set(-lift * .35 - e * .35, 0, 0);
  }
  // 左の ひれ：ゆれる・歩くと 前後に・踏みこみは うしろへ
  fl.rotation.set(s.mv ? -w * .35 : e * .7, 0, .3 + bob * .04 + Math.abs(w) * .25 + e * .35);
  // 右の ひれと 武器
  wg.position.z = .02;
  if (kind === 'arc') {
    const f = atk ? (p < .7 ? 1 : (1 - p) / .3) : 0, sweep = -1.4 + 2.1 * ease(Math.min(1, p / .4));
    const ix = s.hold ? -1.15 : -.75 + w * .15, iz = s.hold ? -.25 : -.7;
    fr.rotation.set(lerp(ix, -1.5, f), atk ? sweep * f : 0, lerp(iz, 0, f));
  } else if (kind === 'bash') {
    fr.rotation.set(-1.2 - e * .25 + w * .08, .35 - e * .3, 0); wg.position.z = .02 + e * .3;
  } else fr.rotation.set(-.3 - sw * .9 + w * .1, 0, -.25 + sw * .15);
  // マフラーの 尾：たれて 軽く 流れる → 歩くと うしろへ → 攻撃で 強く なびく
  tail[0].rotation.set(lerp(-1.05, -.15, k) + Math.sin(t * lerp(2.6, 20, k)) * lerp(.07, .12, k), lerp(-.55, -.3, k) + Math.sin(t * 1.3) * .12, 0);
  tail[1].rotation.set(Math.sin(t * lerp(3, 19, k) + 1) * lerp(.15, .3, k) - .15 * (1 - k), Math.sin(t * 2.1) * .2 * (1 - k), 0);
  // 必殺技が 使える：体の ふちに 金の うすい 光・4方向の きらめき
  const rd = !!s.ready; pg.hullG.visible = rd;
  if (rd) pg.hullMat.color.setRGB(1, .78 + .12 * Math.sin(t * 5), .27 + .25 * Math.sin(t * 5));
  pg.sparks.forEach((m, i) => { m.visible = rd; if (rd) m.scale.setScalar(m.userData.s * (.45 + .55 * Math.abs(Math.sin(t * 2.6 + i * 1.9)))); });
}

// ダウン：横に ごろん・目は へ・頭の 上に 黄色い 星 3つ（流血なし）
function pose_down(pg, s, k) {
  const { body, fr, fl, ft, tail, eyes } = pg, t = s.t;
  body.rotation.set(-.35 * k, 0, 1.5 * k); body.position.set(0, .36 * k, 0);
  for (let i = 0; i < 2; i++) { ft[i].position.set(i ? .17 : -.17, 0, .06); ft[i].rotation.set(.3 * k, 0, 0); }
  fl.rotation.set(0, 0, .3 + .8 * k); fr.rotation.set(-.4, 0, -.3 - .5 * k);
  tail[0].rotation.set(-.6, -.4, 0); tail[1].rotation.set(-.2, 0, 0);
  eyes.open.visible = k < .5; eyes.shut.visible = k >= .5; pg.wg.visible = k < .4;   // たおれたら 武器は 見せない
  pg.hullG.visible = false; for (const m of pg.sparks) m.visible = false;
  pg.stars.visible = k > .6; pg.stars.position.set(-.86, .92 + Math.sin(t * 3) * .03, -.05); pg.stars.rotation.y = t * 2.6;
}
