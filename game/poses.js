import { weaponMotion } from './weaponMotion.js';
import { HOLD } from './data/tune.js';
// ペンギンの ポーズ（設定画 17・指南書 38）。部品の 回転と 大きさだけ（形は game/penguin.js）。主人公・拠点・店主・アイコン・見本で 同じ
// 下半身（足と 体の かたむき）と 上半身（ひれと 武器と ひねり）を べつに 重ねる＝歩きながら 攻撃できる。ダウン・すわる・帰還は 全身
// s：{ t 時間, dt, mv 歩いている, spd 速さの 倍（1 ふつう）, turn 向きの 変わる 速さ, sw 攻撃の のこり 1→0, ch 次の 攻撃までの ため 0→1,
//      ready 必殺技が 使える, spW 必殺技の ため 0→1, spR 発動の あと 0→1（余韻）, hurt 被弾 1→0, guard 盾で 受けた 1→0,
//      down たおれた 0〜1, hold 拠点で 武器を 前に, pose 'sit' すわる（冒険終了）／'cheer' 帰還／'getup' 起きる（k 0→1）,
//      side フリッパーの どちらで なぐるか, mom ソリの 勢い 0〜1 }
// 待機の まばたき・首かしげ・持ち直しは 1羽ごとに ばらばらの 間（pg.L）。同じ ときに 同じ 動きを しない
import {carry,releaseGrip} from './rookPose.js';
const grips = new Set(['gemspit','voice','choir','nestbox']);
const ease = x => 1 - (1 - x) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const R = Math.random;

function life(pg) {
  return pg.L || (pg.L = { ph: R() * 6, seed: R() * 9, bl: 0, blT: 1 + R() * 3, tl: 0, tlTo: 0, tlT: 3 + R() * 4, gr: 0, grT: 5 + R() * 7,
    ln: 0, lnV: 0, mv: false, wa: 0, ty: 0, idle: 0 });
}
// 目：open ひらく／blink まばたき（ー）／squint きゅっ（＞＜）／shut にっこり・たおれた（へ）
function eyes(pg, w) { const E = pg.eyes; E.open.visible = w === 'open'; E.shut.visible = w === 'shut'; E.blink.visible = w === 'blink'; E.squint.visible = w === 'squint'; }

// 立てて 持つ 武器：ひれの 回転を 打ち消して、前へ lean だけ かたむける（杖・弓）
const UP = { staff: 1, relic: 1, net: 1, boomerang: 1 };
function upright(fr, wg, lean) {
  wg.rotation.order = 'ZYX'; wg.rotation.set(lean - fr.rotation.x, -fr.rotation.y, -fr.rotation.z);
}
export function posePenguin(pg, s) {
  const { body, fr, fl, ft, tail, wg } = pg, t = s.t, W = pg.W || {}, L = life(pg), dt = Math.min(.05, s.dt || 0);
  const kind = W.bash ? 'bash' : W.twin ? 'flip' : W.sled ? 'sled' : W.kind === 'arc' ? 'arc' : W.model === 'bow' || W.pose === 'bow' ? 'bow' : 'staff', heavy = W.model === 'greatsword' || W.model === 'hammer' || W.model === 'axe' || W.model === 'ironball' ? 1.35 : 1;
  const sw = s.sw || 0, p = 1 - sw, atk = sw > 0, ch = s.ch || 0;
  const beak=pg.eyes.beak;
  if (pg.rookGrip!==W.model) L.gripModel=null;
  releaseGrip(pg);
  if(beak){beak.scale.setScalar(1);beak.children[1].rotation.x=0;beak.children[1].position.y=-.035;}
  // まばたき（ときどき 2回つづけて）・首かしげ・持ち直し（待機が つづいた とき）
  L.idle = s.mv || atk || ch > .05 ? 0 : L.idle + dt;
  if (dt) {
    if (L.bl > 0) L.bl -= dt; else if ((L.blT -= dt) <= 0) { L.bl = .11; L.blT = R() < .22 ? .2 : 1.8 + R() * 3.6; }
    if (L.idle > 1 && (L.tlT -= dt) <= 0) { L.tlTo = L.tlTo ? 0 : (R() < .5 ? -1 : 1) * (.09 + R() * .07); L.tlT = L.tlTo ? 1 + R() * .8 : 3 + R() * 4; }
    if (L.idle <= 1) L.tlTo = 0;
    L.tl = lerp(L.tl, L.tlTo, dt * 6);
    if (L.idle > 2 && L.gr <= 0 && (L.grT -= dt) <= 0) { L.gr = .7; L.grT = 6 + R() * 7; }
    L.gr = Math.max(0, L.gr - dt);
  }
  pg.hullG.visible = false; for (const m of pg.sparks) m.visible = false; pg.stars.visible = false;
  body.scale.set(1, 1, 1); wg.rotation.y = 0; wg.rotation.order = 'XYZ'; wg.position.set(0, -.4, .02); if (pg.tip) pg.tip.visible = false;
  if (s.down > 0) { pose_down(pg, s, ease(Math.min(1, s.down))); return; }
  wg.visible = !pg.noWeapon;
  if (s.pose === 'sit') { pose_sit(pg, s, L); return; }
  if (s.pose === 'cheer') { pose_cheer(pg, s, L); return; }
  if (s.pose === 'getup') { pose_getup(pg, s, clamp(s.k)); return; }

  // ── 下半身：歩き（速いほど 歩はばと 回る 速さを 上げる）・前かがみの ばね（加速で ぐっと 前へ・止まると 少し ゆれて おさまる）
  const spd = s.spd || 1;
  L.wa = lerp(L.wa, s.mv ? 1 : 0, Math.min(1, dt * 12));
  if (L.wa > .01) L.ph += dt * 13 * Math.pow(spd, .6);
  const amp = Math.min(1.5, Math.pow(spd, .4)), w = Math.sin(L.ph) * L.wa, aw = Math.abs(w);
  if (s.mv && !L.mv) L.lnV += 1.6; L.mv = !!s.mv;
  const lnTo = s.mv ? .13 + .05 * clamp(spd - 1) : 0;
  if (dt) { L.lnV += ((lnTo - L.ln) * 160 - L.lnV * 9) * dt; L.ln += L.lnV * dt; }
  L.ty = lerp(L.ty, clamp(-(s.turn || 0) * .05, -.3, .3), Math.min(1, dt * 8));   // 曲がる ときの 慣性（体と マフラー）
  const bob = Math.sin(t * 2.2 + L.seed), br = bob;                               // 呼吸
  // 踏みこみ（剣・盾）：はやく 入って ゆっくり もどる。歩いている ときは 上半身だけ
  const e = atk && (kind === 'arc' || kind === 'bash' || kind === 'sled') ? (p < .25 ? p / .25 : 1 - (p - .25) / .75) * (kind === 'bash' ? 1.25 : heavy) : 0, eb = s.mv ? 0 : e;
  const gd = s.guard || 0, hu = s.hurt || 0, sW = s.spW || 0, sR = s.spR || 0;
  body.position.set(0, (s.mv ? aw * .05 * amp : .012 + bob * .01) - eb * .07 - gd * .05 - sW * .04, eb * .1 + gd * .04);
  body.rotation.set(L.ln + e * (s.mv ? .1 : .2) + gd * .16 - hu * .12, 0, w * .12 * amp + (s.mv ? 0 : Math.sin(t * 1.2 + L.seed) * .02) + L.tl + L.ty * .4 + Math.sin(t * 55) * .07 * hu);
  body.scale.set(1 - br * .008 + sW * .05, 1 + br * .016 - sW * .12 - hu * .05, 1 - br * .008 + sW * .05);
  const fw = s.mv ? 0 : Math.max(eb, gd, sW);   // ふんばる：足を ひらく
  for (let i = 0; i < 2; i++) {
    const u = (i ? w : -w) * amp, lift = Math.max(0, u);
    ft[i].position.set((i ? .17 : -.17) * (1 + fw * .3), lift * .08 + (s.mv ? 0 : eb * .1), .06 + u * .05 + (i ? -eb * .12 - gd * .1 : eb * .1 + gd * .06));
    ft[i].rotation.set(-lift * .35 - eb * .35, 0, 0);
  }
  // ── 上半身：左の ひれ（ゆれる・歩くと 前後に・踏みこみは うしろへ）・右の ひれと 武器
  fl.rotation.set(s.mv ? -w * .35 : e * .7, 0, .3 + bob * .04 + aw * .25 + e * .35);
  wg.position.z = .02;
  let tw = 0;   // 体の ひねり
  const specialGrip = grips.has(W.model);
  if (specialGrip) {
    fr.rotation.set(-.7,0,-.6);
  } else if (kind === 'arc') {
    // 剣：次の 一撃の 少し 前に 剣を うしろへ ひいて ため（ch）→ ひねりながら 横に ふりぬく → 余韻
    const w0 = W.wind && W.wind.f < 1 ? Math.min(.78, 1 - W.wind.f) : .78;   // 重い 武器は 早くから かまえる（data/weapons.js の wind）
    const a = !atk && ch > w0 ? (ch - w0) / (1 - w0) : 0;
    const f = atk ? (p < .7 ? 1 : (1 - p) / .3) : 0, q = ease(Math.min(1, p / .32)), sweep = -1.45 + 2.25 * q;
    const ix = s.hold ? -1.15 : -.75 + w * .15, iz = s.hold ? -.25 : -.7;
    if (W.quake) {   // ハンマー：頭の 上まで 振りかぶって、前の 地面へ たたきつける
      const up = ease(Math.min(1, a * 1.4)), dn = ease(Math.min(1, p / .28));
      fr.rotation.set(atk ? lerp(lerp(-2.95, -1.3, dn), ix, p < .75 ? 0 : (p - .75) / .25) : lerp(ix, -2.95, up), 0, atk ? 0 : lerp(iz, 0, up));
      tw = 0; body.rotation.x += atk ? -.14 * f : -.2 * up;   // 前かがみ（踏みこみの e）を 少し もどす：顔が かくれない
    } else {
      fr.rotation.set(lerp(lerp(ix, -1.35, a), -1.5, f), atk ? sweep * f : -1.1 * a, lerp(lerp(iz, -.2, a), 0, f));
      tw = (atk ? lerp(.3, -.3, q) * f : .22 * a) * heavy;
    }
  } else if (kind === 'bash') {
    // 盾：ためで 盾を 胸へ ひく → 強く 前へ 押し出す。受けた ときは 前に かまえて ふんばる
    const a = !atk && ch > .72 ? (ch - .72) / .28 : 0;
    fr.rotation.set(-.85 - e * .3 + w * .08 - gd * .3, .35 - e * .3 - gd * .2, 0);
    wg.position.z = .1 + e * .22 - a * .1 + gd * .1; tw = -e * .15;
    body.rotation.x -= a * .06; body.scale.y -= a * .04;
    if (atk || gd) fl.rotation.set(.5 * Math.max(e, gd), 0, .6);
  } else if (kind === 'flip') {
    // フリッパー：両方の ひれを 前に かまえて、左右 かわりばんこに 前へ パンチ（s.side）・なぐる 方の 肩が 前へ
    const j = atk ? (p < .3 ? ease(p / .3) : 1 - ease((p - .3) / .7)) : 0, jr = s.side ? 0 : j, jl = s.side ? j : 0, a = !atk && ch > .7 ? (ch - .7) / .3 : 0;
    fr.rotation.set(-1.35 + w * .1 - jr * .35 - a * .1, 0, -.4 + jr * .45); fl.rotation.set(-1.35 - w * .1 - jl * .35 - a * .1, 0, .4 - jl * .45);
    tw = .28 * (jr - jl);
  } else if (kind === 'sled') {
    fr.rotation.set(-.2, 0, -1.2); fl.rotation.set(-.2, 0, 1.2);   // ソリは あとで 全身を 上書き（pose_sled）
  } else if (kind === 'staff') {
    // 杖：ためで 先を ふり上げて 光を 集める → ねらう 方へ ふり下ろして 放つ
    const up = ease(ch) * 2.1, x0 = -.3 + w * .1 - up;
    fr.rotation.set(atk ? lerp(-1.3, x0, ease(Math.min(1, p / .7))) : x0, 0, -.6 + up * .1);
    if (pg.tip) { pg.tip.visible = !pg.noWeapon; const k = atk ? Math.max(0, 1 - p * 3) : ch; pg.tip.scale.setScalar(.3 + k * .6 + (atk && p < .3 ? .4 : 0)); pg.tip.material.opacity = .35 + k * .65; }
    tw = atk ? -.15 * sw : .08 * ch;
    // 杖・聖具・投網・魚型ブーメランは 先を 上に 立てて 持つ（ひれの かたむきを 打ち消す）：ためは 少し 後ろへ・放つ ときだけ 先を 前へ たおす
    if (UP[W.model]) upright(fr, wg, atk ? HOLD.staffAim * (1 - ease(Math.min(1, p / .7))) : -HOLD.staffBack * ease(ch));
  } else {
    // 弓：前に かまえて 左の ひれで 弦を ひく → 放つ しゅんかんに ひれが 前へ・弓が はねる
    const d = atk ? 0 : ease(ch);
    fr.rotation.set(-1.3 + (atk ? .18 * sw : 0) + w * .06, .25, -.1);
    if (!s.mv || ch > .1 || atk) fl.rotation.set(atk ? -1.25 + .4 * p : lerp(-1.25, -.35, d), atk ? .3 * sw : -.4 * d, .25 + d * .2);
    tw = .22 * d - (atk ? .12 * sw : 0);
    if (W.model === 'bow') { upright(fr, wg, HOLD.bowLean); wg.position.y -= HOLD.bowOut; }   // 弓は 立てて 前に かまえる（弦が 体の がわ）
  }
  if (!sW && !(sR>0 && sR<1)) tw=weaponMotion(pg,s,tw);
  // 持ち直し（待機の とき・ときどき）：ひれを 少し 上げて 武器を くるっ
  if (L.gr > 0) { const u = 1 - L.gr / .7, b = Math.sin(Math.PI * u); fr.rotation.x -= b * .45; wg.position.y += b * .07; wg.rotation.y = Math.sin(Math.PI * 2 * u) * .5; body.position.y += b * .015; }
  body.rotation.y = tw + L.ty * .3;
  // 必殺技：ため（体を ちぢめて 両方の ひれを うしろへ ふりかぶる）→ 解放（ひれを 大きく ひろげて ぴょん）→ 余韻
  if (sW > 0) {
    const k = ease(sW);
    fr.rotation.set(lerp(fr.rotation.x, .7, k), 0, lerp(fr.rotation.z, -1.1, k)); fl.rotation.set(lerp(fl.rotation.x, .7, k), 0, lerp(fl.rotation.z, 1.1, k));
  } else if (sR > 0 && sR < 1) {
    const k = sR < .18 ? ease(sR / .18) : 1 - ease((sR - .18) / .82), j = Math.sin(Math.min(1, sR / .45) * Math.PI);
    fr.rotation.set(lerp(fr.rotation.x, -1.6, k), 0, lerp(fr.rotation.z, -1.9, k)); fl.rotation.set(lerp(fl.rotation.x, -1.6, k), 0, lerp(fl.rotation.z, 1.9, k));
    body.position.y += j * .14; body.scale.y += k * .08 - (sR > .4 && sR < .55 ? .06 : 0);
  }
  if (specialGrip && !sW && !(sR>0 && sR<1)) carry(pg,W.model,ch,sw,s.mv?w:0,dt);
  // マフラーの 尾：たれて 軽く 流れる → 歩くと うしろへ → 攻撃・解放で 強く なびく。曲がると 外へ おくれて ついてくる
  const wind = Math.max(s.mv ? .55 : 0, atk && kind !== 'staff' && kind !== 'bow' ? 1 : 0, sR > 0 && sR < .6 ? 1 : 0, s.mom || 0);
  pg.wind = lerp(pg.wind || 0, wind, Math.min(1, dt * 7));
  const k = pg.wind;
  tail[0].rotation.set(lerp(-1.05, -.15, k) + Math.sin(t * lerp(2.6, 20, k)) * lerp(.07, .12, k), lerp(-.55, -.3, k) + Math.sin(t * 1.3) * .12 - L.ty * 1.6, 0);
  tail[1].rotation.set(Math.sin(t * lerp(3, 19, k) + 1) * lerp(.15, .3, k) - .15 * (1 - k), Math.sin(t * 2.1) * .2 * (1 - k) - L.ty * .8, 0);
  if (kind === 'sled') pose_sled(pg, s, L, w, e, sW, sR);
  // 目
  eyes(pg, hu > .35 && !gd || sW > 0 ? 'squint' : L.bl > 0 ? 'blink' : 'open');
  // 必殺技が 使える：体の ふちに 金の うすい 光・4方向の きらめき（ためと 余韻は 強く）
  const rd = !!s.ready || sW > 0, glow = sW > 0 ? 1 : sR > 0 && sR < 1 ? 1 - sR : 0; pg.hullG.visible = rd;
  if (rd) { const f = sW > 0 ? 1 : .78 + .12 * Math.sin(t * 5); pg.hullMat.color.setRGB(1, f, sW > 0 ? .6 : .27 + .25 * Math.sin(t * 5)); }
  pg.sparks.forEach((m, i) => { const v = rd || glow > 0; m.visible = v; if (v) m.scale.setScalar(m.userData.s * (glow > 0 ? .6 + glow * .9 : .45 + .55 * Math.abs(Math.sin(t * 2.6 + i * 1.9)))); });
}

// ダウン：横に ごろん・目は へ・頭の 上に 黄色い 星 3つ（流血なし）
function pose_down(pg, s, k) {
  const { body, fr, fl, ft, tail } = pg, t = s.t;
  body.rotation.set(-.35 * k, 0, 1.5 * k); body.position.set(0, .36 * k, 0);
  for (let i = 0; i < 2; i++) { ft[i].position.set(i ? .17 : -.17, 0, .06); ft[i].rotation.set(.3 * k, 0, 0); }
  fl.rotation.set(0, 0, .3 + .8 * k); fr.rotation.set(-.4, 0, -.3 - .5 * k);
  tail[0].rotation.set(-.6, -.4, 0); tail[1].rotation.set(-.2, 0, 0);
  eyes(pg, k < .5 ? 'squint' : 'shut'); pg.wg.visible = k < .4;   // たおれたら 武器は 見せない
  pg.stars.visible = k > .6; pg.stars.position.set(-.86, .92 + Math.sin(t * 3) * .03, -.05); pg.stars.rotation.y = t * 2.6;
}

// 起きる（蘇生）：ふらりと 起き上がって → 1回 体を ぶるっと ふる → すぐ 動ける 形へ
function pose_getup(pg, s, k) {
  const { body, fr, fl, ft, tail } = pg;
  const a = k < .45 ? 1 - ease(k / .45) : 0, wob = k >= .45 && k < .75 ? Math.sin((k - .45) * 26) * .16 * (1 - (k - .45) / .3) : 0, sh = k >= .75 ? Math.sin((k - .75) * 75) * .35 * (1 - (k - .75) / .25) : 0;
  body.rotation.set(-.35 * a, sh, 1.5 * a + wob); body.position.set(0, .36 * a, 0);
  for (let i = 0; i < 2; i++) { ft[i].position.set(i ? .17 : -.17, 0, .06); ft[i].rotation.set(0, 0, 0); }
  fl.rotation.set(0, 0, .3 + .8 * a + Math.abs(sh) * .8); fr.rotation.set(-.6, 0, -.3 - .5 * a - Math.abs(sh) * .8);
  tail[0].rotation.set(-.6 + Math.abs(sh), -.4 + sh * 2, 0); tail[1].rotation.set(-.2, sh, 0);
  eyes(pg, k < .4 ? 'shut' : k < .8 ? 'blink' : 'open'); pg.wg.visible = k > .5 && !pg.noWeapon;
  pg.stars.visible = k < .35; pg.stars.position.set(-.86 * a, .92, -.05); pg.stars.rotation.y = s.t * 2.6;
}

// 冒険終了：ちょこんと すわって、ときどき 小さく 肩を おとす（ため息）。目は ほそく、ときどき ちらっと 上を 見る
function pose_sit(pg, s, L) {
  const { body, fr, fl, ft, tail } = pg, t = s.t, u = ((t + L.seed) % 4.2) / 4.2, sigh = u > .7 ? Math.sin((u - .7) / .3 * Math.PI) : 0;
  body.position.set(0, -.14 - sigh * .02, 0); body.rotation.set(-.15 + sigh * .1, 0, Math.sin(t * .9 + L.seed) * .025);
  body.scale.set(1 + sigh * .02, 1 - sigh * .045 + Math.sin(t * 1.6) * .01, 1 + sigh * .02);
  for (let i = 0; i < 2; i++) { ft[i].position.set(i ? .19 : -.19, .05, .24); ft[i].rotation.set(-1.3 + (i ? .08 : -.08) * Math.sin(t * 1.3), 0, 0); }
  fl.rotation.set(.12, 0, .12 + sigh * .06); fr.rotation.set(.12, 0, -.12 - sigh * .06);
  tail[0].rotation.set(-1.1, -.55, 0); tail[1].rotation.set(-.1, Math.sin(t * .8) * .1, 0);
  const look = ((t + L.seed * 3) % 6.5) < 1.1;
  eyes(pg, look ? (L.bl > 0 ? 'blink' : 'open') : 'blink'); pg.wg.visible = false;
}

// 帰還：ぴょんと はねて、武器を ほこらしげに 高く かかげる・左の ひれで ばんざい
function pose_cheer(pg, s, L) {
  const { body, fr, fl, ft, tail } = pg, t = s.t, u = (t % 1.3) / 1.3;
  const air = u > .2 && u < .62 ? Math.sin((u - .2) / .42 * Math.PI) : 0, sq = u < .2 ? Math.sin(u / .2 * Math.PI) : u > .62 && u < .78 ? Math.sin((u - .62) / .16 * Math.PI) : 0;
  body.position.set(0, air * .32, 0); body.rotation.set(-.08 - air * .1, 0, Math.sin(t * 2.4) * .05);
  body.scale.set(1 + sq * .07, 1 - sq * .12 + air * .05, 1 + sq * .07);
  for (let i = 0; i < 2; i++) { ft[i].position.set(i ? .17 : -.17, air * .02, .06 + air * (i ? -.05 : .05)); ft[i].rotation.set(air * .5, 0, 0); }
  fr.rotation.set(-2.9 + air * .15, 0, -.3); fl.rotation.set(-.3, 0, 1.3 + Math.sin(t * 9) * .25 * (air > 0 ? 1 : .4));
  tail[0].rotation.set(-.4 + air * .3, -.35 + Math.sin(t * 6) * .15, 0); tail[1].rotation.set(Math.sin(t * 12) * .25, 0, 0);
  eyes(pg, air > .1 ? 'shut' : L.bl > 0 ? 'blink' : 'open');
}

// ソリ（指南書 40）：小さな ソリに 腹ばい・左右の ひれを ひろげて バランス・足で けって すすむ（勢いで 前かがみと しぶき）。止まっても 前へ ひれで はたく
function pose_sled(pg, s, L, w, e, sW, sR) {
  const { body, fr, fl, ft, tail } = pg, t = s.t, m = s.mom || 0, sw = s.sw || 0, atk = sw > 0, p = 1 - sw;
  body.position.set(0, .28 - sW * .04 + (sR > 0 && sR < .45 ? Math.sin(sR / .45 * Math.PI) * .12 : 0), -.3);
  body.rotation.x = .84 + .08 * m + Math.sin(t * 2.2 + L.seed) * .015;
  tail[0].rotation.x = -1.95 + Math.sin(t * 18) * .1 * (.3 + m); tail[1].rotation.x = Math.sin(t * 17 + 1) * .25 * (.3 + m);   // マフラーは うしろへ ながれる body.rotation.z = L.ty * .5 + Math.sin(L.ph) * .05 * L.wa;
  const k = Math.sin(L.ph * .8) * L.wa;   // 足で けって すすむ（うしろへ かわりばんこ）
  for (let i = 0; i < 2; i++) { const u = (i ? k : -k); ft[i].position.set(i ? .15 : -.15, .02, .02 + Math.max(0, u) * .06); ft[i].rotation.set(.9 + u * .8, 0, 0); }
  const flap = Math.sin(t * 9) * .12 * L.wa + m * .15, hit = atk ? (p < .3 ? ease(p / .3) : 1 - ease((p - .3) / .7)) : 0;
  fr.rotation.set(-.5 - hit * 1.1, 0, -1.25 - flap + hit * .9); fl.rotation.set(-.5, 0, 1.25 + flap);
  if (sW > 0) { fr.rotation.z = -1.6; fl.rotation.z = 1.6; }
  if (pg.sled) { pg.sled.rotation.z = -L.ty * .35; pg.sled.rotation.x = Math.sin(t * 22) * .015 * m; pg.sled.position.y = Math.abs(Math.sin(t * 22)) * .01 * m; }
}

