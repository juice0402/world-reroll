import { returning } from './returning.js';
// 自分の 攻撃：自動で いちばん 近い 敵へ（剣・大剣・盾＝まわりを 切る／杖・弓＝弾）。必殺技は キャラを タップ
// 強さは 攻撃力 × 武器の mult・速さは 攻撃速度・とどく 長さは 攻撃範囲・弾は 貫通と 分裂。当てるのは proc.js の dmgFoe
// 必殺技で たおした 敵は 必殺技の 待ちを ちぢめない（main の onKill）
import { createSwarm } from '../engine/swarm.js';
import { closeAccent,contact,attackNote,landingAccent,flight } from './weaponAccent.js';
import { RHYTHM as H } from './data/tune.js';
import { TUNE } from './data/tune.js';
import { flourish, releaseSound } from './skillStage.js';
import { SPECIALS } from './data/kit.js';
import { BOLT, ARROW, WAVE, NETM, BALL, FISH } from './data/models.js';
import { foesNear } from './enemies.js';
import { flyAt } from './field.js';
import { bit, burst } from './bits.js';
import { pushFx, ring } from './fx3d.js';
import { arcFx, burnFx } from './fx16.js';
import { sfx } from './sound.js';
import { dmgFoe, doAct, emit } from './proc.js';
import { cutArc, cutCircle, blast } from './grass.js';
import { updSled, sledBonus } from './sled.js';
import { feelRate, feelSlow, feelSwing, feelFoe, feelAfter, cleaveMul } from './wfeel.js';
import { zoneBuff } from './adventure.js';
import { ROOK_ITEMS } from './data/rook.js';
import { beginRook,endRook,perform,updateNests,nestHit,clearRook,makeRook } from './rook.js';
import { ctx } from './state.js';

const BL = [], SW = {};
export function makeCombat() {
  makeRook();
  SW.bolt = createSwarm(ctx.scene, BOLT, 160, { shadow: false, mat: { emissive: 0x2a6a88 } });
  SW.arrow = createSwarm(ctx.scene, ARROW, 160, { shadow: false });
  SW.wave = createSwarm(ctx.scene, WAVE, 24, { shadow: false, mat: { emissive: 0x6a5020 } });
  SW.net = createSwarm(ctx.scene, NETM, 24, { shadow: false }); SW.ball = createSwarm(ctx.scene, BALL, 24, { shadow: false }); SW.fish = createSwarm(ctx.scene, FISH, 24, { shadow: false });
}
export function clearCombat() { BL.length = 0; clearRook(); }

// 弾を 1つ（m：形・left：あと 何体 当たるか・dmg：当たった 強さ）
function shot(x, z, a, speed, range, m, left, dmg, o, back, big, w, fin) {
  const relic=w?.model==='relic', heavy=w?.model==='crossbow';
  const trailColor=relic?0xffd670:heavy?0xffb982:fin?0xb188ff:back?0x6fc5ff:w?.still&&!ctx.P.moving?0xf4ffdf:0;
  BL.push({ x, z, a, trailColor, relic, heavy, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, t: 0, life: range / speed, m, left, dmg, o, back, big: big || 1, hit: new Set() }); }
// 効果の 追加の 弾（proc.js の shot・分裂と 貫通と 射程が のる）
export function extraShot(dmg, e, a, o) {
  const P = ctx.P, S = ctx.B.S, ang = e ? Math.atan2(e.x - P.pos.x, e.z - P.pos.z) : P.aim, n = 1 + S.split;
  for (let k = 0; k < n; k++) shot(P.pos.x, P.pos.z, ang + (k - (n - 1) / 2) * .21, 16, (a.range || 8) * (1 + S.range / 100), 'bolt', 1 + (a.pierce || 0) + S.pierce, dmg, Object.assign({ proj: 1, elem: ctx.B.elem }, o));
}
// 投げる 武器（投網・雪玉砲）：山なりに 飛んで、落ちた 所の まわりを ぜんぶ（lob：r 半径・t 飛ぶ 秒・h 高さ・slow 足を おそくする 秒・c 色）
const ELC = { fire: 0xff8a3a, ice: 0xbfe8ff, poison: 0x9fd36a, bolt: 0xffe14a };
// 分裂：同じ 攻撃の 2発目からは、同じ 敵には 弱く 当たる（TUNE.splitSame。ブーメランの 帰りと 追加の 弾は べつに 数える）
const same = (e, b) => { if (b.o.aid == null) return 1; const k = b.o.aid * 4 + (b.o.depth ? 2 : 0) + (b.ret ? 1 : 0); if (e.sAid === k) return TUNE.splitSame; e.sAid = k; return 1; };
function land(b) {
  const L = b.lob, r = L.r * (1 + ctx.B.S.area / 100), col = ELC[b.o.elem] || L.c;
  foesNear(b.x1, b.z1, r, (e, dd) => { const k = dd || 1, pull=L.slow && !e.d.boss && !e.big && !e.d.loot ? -H.netPull : L.knock; dmgFoe(e, b.dmg * same(e, b), Object.assign({ kx: (e.x - b.x1) / k * pull, kz: (e.z - b.z1) / k * pull }, b.o)); if (L.slow && !e.d.boss && !e.big) e.slw = ctx.t + L.slow; return false; });
  landingAccent(b,r);
  ring(b.x1, b.z1, .2, r, .3, col, .8); burst(b.x1, .4, b.z1, col, 8, 3, .14, .4); blast(b.x1, b.z1, r); if (L.shake) ctx.shake = Math.max(ctx.shake || 0, L.shake);
}
// 魚型ブーメラン：はしまで 行ったら（かべでも）もどる。行きと 帰りで 1回ずつ 当たる（同じ 攻撃ID）
function comeBack(b, end, P) {
  if (!b.ret) { if (!end) return false; b.ret = 1; b.hit.clear(); b.vx*=H.returnSpeed; b.vz*=H.returnSpeed; }
  const dx = P.pos.x - b.x, dz = P.pos.z - b.z, L = Math.hypot(dx, dz) || 1, sp = Math.hypot(b.vx, b.vz);
  b.a=Math.atan2(dx,dz); b.vx = dx / L * sp; b.vz = dz / L * sp; return L < .6 || b.t > b.life * 4;
}

// 低fpsでも高速の矢が小さな敵を飛び越えないよう移動を分ける。
function advanceShot(b,dt,P,onHit){
  const span=b.back?dt:Math.min(dt,Math.max(0,b.life-b.t+dt));
  const parts=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vz)*span/H.sweepStep));
  let gone=false;
  for(let part=1;part<=parts&&!gone;part++){
    b.x+=b.vx*span/parts; b.z+=b.vz*span/parts;
    gone=b.m!=='wave'&&!flyAt(b.x,b.z);
    if(b.back)gone=comeBack(b,gone||b.t-dt+dt*part/parts>=b.life,P);
    if(!gone)foesNear(b.x,b.z,b.m==='wave'?.8:.35*b.big,onHit);
    if(b.left<=0)return true;
  }
  return gone||(!b.back&&b.t>=b.life);
}

// 大剣の 斬撃（効果の wave から）
export function spawnWave(dmg, depth, origin, src='wave') {
  const P = ctx.P; shot(P.pos.x, P.pos.z, P.aim, 12, 7 * (1 + ctx.B.S.area / 100), 'wave', 99, dmg, { src, depth, origin, elem: ctx.B.elem });
  sfx('swing');
}

export function updCombat(dt) {
  if (returning()) {
    if (!ctx.R.cleaned) {
      ctx.R.cleaned=true; clearCombat();
      for (const k in SW) { SW[k].begin(); SW[k].end(); }
      ctx.P.slowK=1; ctx.P.spW=ctx.P.ch=0;
    }
    return;
  }
  const P = ctx.P, B = ctx.B, S = B.S, W = B.W;
  const item=ROOK_ITEMS[B.weapon];
  if(item && P.down) clearRook();
  if(item && !P.down) beginRook(dt);
  if (!P.down) {
    const zb = zoneBuff();   // 覚醒領域：攻撃と 攻撃速度が 上がる
    const size = ctx.fest?.scale || 1;   // 突発イベント（game/festival.js）：大きさ・速さ・強さ
    const speed = (ctx.fest?.speed || 1) * TUNE.atkRate * S.aspd / 100 * (zb && zb.aspd ? 1 + zb.aspd / 100 : 1) * (P.tempoT > ctx.t ? 1 + P.tempoV / 100 : 1) * feelRate(P,W);   // tempo：疾風の歩み など
    P.atkT -= dt*speed;
    const area = (1 + S.area / 100) * size, far = W.kind === 'arc' ? W.reach * area * (1 + S.range / 200) : W.range * size * (1 + S.range / 100), x = P.pos.x, z = P.pos.z;   // 射程：弾は その まま・近接は 半分
    const tg = pick(x, z, W.kind === 'arc' ? far + .4 : far, far);
    if (tg) { P.aim = Math.atan2(tg.x - x, tg.z - z); P.aimT = 0; }
    // 次の 一撃までの ため（剣を ひく・盾を 胸へ・杖の 先に 光・弓を ひく〔game/poses.js〕）。ねらう 敵が いない ときは ほどく
    P.ch = tg ? Math.max(0, Math.min(1, 1 - P.atkT * W.rate)) : Math.max(0, P.ch - dt * 4);
    const inR = !!tg && (W.kind !== 'arc' || Math.hypot(tg.x - x, tg.z - z) <= far + tg.d.r + .5);
    P.slowK = feelSlow(P, W, inR);   // 重い 武器：かまえの あいだは 足が おそい（game/player.js）
    if (P.spW > 0) { if ((P.spW -= dt) <= 0) release(P, B); }   // 必殺技の ため → 解放
    if (W.sled) updSled(dt);   // ソリの 勢いと 体あたり（game/sled.js）
    // 剣などは とどく 所に 入ってから 振る（ねらうのは 少し 先から・遠い 宝箱に 空振りしない）
    if(item?.kind==='nestbox'){
      const damage=S.atk*(ctx.fest?.power||1)*W.mult*(zb?.atk?1+zb.atk/100:1);
      updateNests(dt,tg,far,damage,speed,pick,shot);
    } else if (tg && P.atkT <= 0 && (W.kind !== 'arc' || Math.hypot(tg.x - x, tg.z - z) <= far + tg.d.r)) {
      const F = feelSwing(P, W);   // 何回目の 大技・止まって 撃つ（game/wfeel.js）
      P.atkT = 1 / W.rate; P.swing = 1; P.ch = 0; if (W.twin) P.side = 1 - (P.side || 0);   // フリッパーは 左右 かわりばんこ
      const aid = ctx.aid = (ctx.aid || 0) + 1;   // 攻撃ID（1回の 攻撃で 何回まで・指南書 42）
      const dmg = S.atk * (ctx.fest?.power || 1) * W.mult * F.mult * sledBonus() * (zb && zb.atk ? 1 + zb.atk / 100 : 1), o = { src: B.weapon, depth: 0, origin: 'atk', elem: B.elem, aid, proj: W.kind === 'bolt' ? 1 : 0 };
      if(item) perform(item,tg,dmg,far,o);
      else if (W.kind === 'arc') slash(P, W, dmg, far / W.reach, o, F);
      else if (W.lob) {   // 投網・雪玉砲：ねらった 敵の 所へ 落とす（分裂は 落ちる 所が ふえる）
        const n = 1 + S.split, d0 = Math.min(far, Math.hypot(tg.x - x, tg.z - z));
        for (let k = 0; k < n; k++) { const a = P.aim + (k - (n - 1) / 2) * .4; BL.push({ lob: W.lob, x, z, x0: x, z0: z, x1: x + Math.sin(a) * d0, z1: z + Math.cos(a) * d0, a, t: 0, life: W.lob.t, m: W.shot, dmg, o }); }
        attackNote(W,P);
      } else {
        const n = 1 + S.split, left = 1 + (W.pierce || 0) + S.pierce + F.pierce;
        for (let k = 0; k < n; k++) shot(x, z, P.aim + (k - (n - 1) / 2) * (W.back ? .5 : .21), W.speed, far, W.shot, W.back ? 99 : left, dmg, o, W.back, F.big, W, F.fin);
        attackNote(W,P,F.fin,F.mult>1 || !!W.shake); if (W.shake) ctx.shake = Math.max(ctx.shake || 0, W.shake);   // 石弓：重い 1発の 反動
      }
      emit('attack', { aid }, 0);
    }
  }
  if(item && !P.down) endRook();
  for (const k in SW) SW[k].begin();
  for (let i = BL.length - 1; i >= 0; i--) {
    const b = BL[i]; b.t += dt;
    if (b.lob) {
      const u = Math.min(1, b.t / b.life); b.x = b.x0 + (b.x1 - b.x0) * u; b.z = b.z0 + (b.z1 - b.z0) * u;
      if (u >= 1) { land(b); BL[i] = BL[BL.length - 1]; BL.pop(); } else SW[b.m].put(b.x, .7 + Math.sin(u * Math.PI) * b.lob.h, b.z, b.a + b.t * (b.lob.spin || 0), 1 + (b.lob.grow || 0) * u);
      continue;
    }
    const gone=advanceShot(b,dt,P,e => {
      if (b.hit.has(e)) return false;
      contact(b,e);
      b.hit.add(e); const k = b.m === 'wave' ? 3 : W.knock * 8;
      dmgFoe(e, b.dmg * (b.m === 'wave' ? 1 : same(e, b)), Object.assign({ kx: Math.sin(b.a) * k, kz: Math.cos(b.a) * k }, b.o));
      if(b.o.mark) nestHit(b.o,e);
      burst(b.x, .6, b.z, b.m === 'arrow' ? 0xf1efe8 : b.m === 'wave' ? 0xffe2a0 : 0x9fe4ff, 4, 2.5, .1, .3);
      if (--b.left <= 0) return true;
      if (!b.back && b.m !== 'wave') b.dmg *= TUNE.pierceUp;   // 貫通する たびに 少し 強く
      return false;
    });
    if (gone) { BL[i] = BL[BL.length - 1]; BL.pop(); continue; }
    flight(b,dt);
    if (b.m === 'wave') cutCircle(b.x, b.z, .9);
    const s = b.m === 'wave' ? 1 + b.t * 1.2 : b.big;
    SW[b.m].put(b.x, .6, b.z, b.back ? b.t * 13 : b.a, s, b.big, b.big, null, 0, 0, b.m === 'bolt' ? b.t * 10 : 0);
  }
  for (const k in SW) SW[k].end();
}

// ねらう 敵：攻撃が とどく 相手（hit：武器の とどく 長さ＋相手の 半径）を 先に。その 中で、ふつうは いちばん 近い 敵・
// ボス優先（ctx.tgt 'boss'）なら ボス → いちばん かたい 敵。とどく 相手が いないときだけ、とどかない 相手へ 向きを あわせる
function pick(x, z, r, hit) {
  const boss = ctx.tgt === 'boss'; let best = null, bv = -Infinity;
  foesNear(x, z, r, (e, dd) => { const v = (dd <= hit + e.d.r ? 1e9 : 0) + (boss ? (e.d.boss ? 1e6 : 0) + e.max : -dd); if (v > bv) { bv = v; best = e; } return false; });
  return best;
}

// 剣・大剣・盾：向いた 方の 扇の 中を ぜんぶ 切る
function slash(P, W, dmg, area, o, F) {
  const x = P.pos.x, z = P.pos.z, half = (F.arc || W.arc) / 2 * Math.PI / 180, reach = W.reach * area * F.reach, kn = W.knock * F.knock * 8, fire = W.model === 'greatsword';   // こはくの 大剣は 炎の 見た目
  const hit = [];
  foesNear(x, z, reach, (e) => {
    let a = Math.atan2(e.x - x, e.z - z) - P.aim; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    if (Math.abs(a) <= half) hit.push(e);
    return false;
  });
  const all = dmg * cleaveMul(W, hit.length);   // 大剣：まとめて 当てるほど 強く
  const brace=W.bash && P.guardT>0;
  let accented=false;
  const strong=brace || W.quake || (W.cleave && hit.length>=H.crowd) || (W.sled && P.mom>=1);
  for(const e of hit){
    const dx=e.x-x,dz=e.z-z,L=Math.hypot(dx,dz)||1;
    const mult=feelFoe(W,e,L,reach);
    if(mult>1) accented=true;
    const push=brace&&!e.d.boss&&!e.big?kn*H.guardPush:kn;
    const accent=!!(strong||F.fin||mult>1);
    dmgFoe(e,all*mult,{...o,kx:dx/L*push,kz:dz/L*push,accent});
    if(fire)burnFx(e,1.2);
  }
  closeAccent(P,W,hit,F.fin,reach,strong||accented);
  feelAfter(P, W, hit.length, F, x, z, reach);
  cutArc(x, z, reach, P.aim, half);   // 草も 切れる
  if (W.bash) {   // 盾：前へ 押し出す 面の 衝撃波（金）と 吹き飛ぶ かけら
    pushFx(x, z, P.aim, reach, 0xffd87a); sfx('guard');
    for (let k = 0; k < 4; k++) { const a = P.aim - half * .7 + half * 1.4 * Math.random(), r = reach * (.7 + Math.random() * .3); bit(x + Math.sin(a) * r, .55, z + Math.cos(a) * r, Math.sin(a) * 3, 1.2, Math.cos(a) * 3, 0xe8d6b0, .12, .35, 8); }
  } else if (W.twin && !W.blade) {   // フリッパー：こぶしの 先に 白い ぽふっ（弧は 出さない）
    const s = P.side ? 1 : -1, px = x + Math.sin(P.aim) * reach * .7 + Math.cos(P.aim) * s * .12, pz = z + Math.cos(P.aim) * reach * .7 - Math.sin(P.aim) * s * .12;
    for (let k = 0; k < 4; k++) bit(px, .55, pz, Math.sin(P.aim + (Math.random() - .5) * 1.6) * 2.5, .8 + Math.random(), Math.cos(P.aim + (Math.random() - .5) * 1.6) * 2.5, 0xfff8ea, .09, .18, 4);
  } else if (!W.quake && !W.tip && !W.ball && !W.sled) arcFx(x, z, P.aim, reach, half, fire ? 'fire' : 'none');   // 白い 細い 弧（炎は 橙）と 細かい かけら（game/fx16.js）
  if (W.ball) { ring(x, z, reach * .55, reach, .26, 0xd8dde2, .7); ctx.shake = Math.max(ctx.shake || 0, .04); }   // 鉄球：鎖の 輪
}

// 必殺技（使えるときだけ）。タップ → 短い ため（TUNE.spWind 秒・光が 集まる・動ける）→ 解放 → 余韻。待ちは ビルドの spCd
// ためは 見た目と 同じ 時間（解放の しゅんかんに 効果が 出る）。たおれたら 取り消し（待ちは もどさない）
const SP_COL = { blast: 0xffd27a, heal: 0x9fe8a8, barrier: 0xbfe4ff, gale: 0xe8f6ff, vortex: 0xd6c2ff, quake: 0xd8c08a, silverBreath: 0xbfe8ff, starfall: 0xffe28a, bloom: 0xb48ad8, march: 0xc9b3ff, lance: 0xffffff, torrent: 0xf4f0e6, aurora: 0x9fe8a8, inferno: 0xff8a3a, thunderCall: 0xffe14a, counterEcho: 0xffe2a0, starBless: 0xfff6b0, guardianSpirit: 0xbfe8ff };
export function special() {
  const P = ctx.P, B = ctx.B; if (returning() || P.down || P.spT > 0 || P.spW > 0 || ctx.mode !== 'battle' || ctx.R?.phase === 'warn') return false;
  P.spT = B.spCd; P.spCut = B.spCd * TUNE.spCutMax;
  if (TUNE.spWind <= 0) { release(P, B); return true; }
  P.spW = TUNE.spWind; sfx('charge');
  const c = SP_COL[B.special] || 0xfff1d0, n = ctx.lite ? 6 : 12, w = TUNE.spWind;
  for (let k = 0; k < n; k++) {   // まわりから 光の つぶが 体へ 集まる
    const a = k / n * Math.PI * 2 + Math.random() * .4, r = 1.5 + Math.random() * .5, y = .3 + Math.random() * 1.1;
    bit(P.pos.x + Math.sin(a) * r, y, P.pos.z + Math.cos(a) * r, -Math.sin(a) * r / w, (.7 - y) / w, -Math.cos(a) * r / w, c, .16, w, 0);
  }
  return true;
}
function release(P, B) {
  P.spW = 0; if (P.down) return;
  P.spR = 0;
  const R = ctx.REP; R.fires[B.special] = (R.fires[B.special] || 0) + 1;
  const act=SPECIALS[B.special].act;
  releaseSound(B.special);
  // 対象・着弾ごとの4技は判定側で描く。
  if (!['chain','strike','smite','multi'].includes(act.do)) {
    flourish(B.special,(act.r||0)*(act.do==='pull'?1:1+B.S.area/100));
  }
  doAct(act, {}, 1, B.special, 'sp');
  emit('ultimate', { sp: B.special, origin: 'sp' }, 1);   // 必殺技を 使った（指南書 42 の UltimateActivated）
  const x = P.pos.x, z = P.pos.z, c = SP_COL[B.special] || 0xfff1d0;
  if (B.special === 'blast' || B.special === 'quake') {   // 外へ 向かう 波：地面の かけらが 外へ とぶ
    for (let k = 0; k < (ctx.lite ? 10 : 22); k++) { const a = k / (ctx.lite ? 10 : 22) * Math.PI * 2, v = 6 + Math.random() * 3; bit(x + Math.sin(a) * .5, .2, z + Math.cos(a) * .5, Math.sin(a) * v, 1.5 + Math.random() * 2, Math.cos(a) * v, Math.random() < .5 ? 0xffe2a0 : 0xc9a46a, .16, .55, 10); }
  } else {
    ctx.shake = Math.max(ctx.shake||0,.15); ring(x, z, .2, 1.6, .35, c, .7);
    if (B.special === 'heal') for (let k = 0; k < (ctx.lite ? 6 : 12); k++) { const a = Math.random() * 6.28, r = Math.random() * .7; bit(x + Math.sin(a) * r, .3, z + Math.cos(a) * r, 0, 1.6 + Math.random() * 1.2, 0, Math.random() < .5 ? 0xd8ffd8 : c, .1, .9, -.5); }   // 上る 光
  }
}
