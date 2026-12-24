import { GROW } from './data/tree/tune.js';
import { BATTLE } from './data/battle/tune.js';
// きっかけで 動く 効果（データは game/build.js の いちばん上の 形）。当てる・状態異常・回復・バリア・成績も ここ
// 連鎖は TUNE.chainMax 段まで（ふつうの 攻撃が 0 段・そこから 動いた 効果が 1 段…）。1こまに 動く 数も TUNE.procBudget まで
// origin：'atk' ふつう／'sp' 必殺技から 始まった（必殺技の 待ちを ちぢめない）
import { sign, flourish } from './skillStage.js';
import { BALANCE, TUNE, SKILL_SHOW } from './data/tune.js';
import { SAVE } from './build.js';
import { formationRange } from './data/links/tune.js';
import { impact } from './impact.js';
import { foesNear, hitFoe, nearest } from './enemies.js';
import { scorch, burnFx, healFx } from './fx16.js';
import { ring } from './fx3d.js';
import { bit, burst } from './bits.js';
import { sfx } from './sound.js';
import { spawnSummon, summonCount } from './summon.js';
import { blast, cutCircle } from './grass.js';
import { spawnWave, extraShot } from './combat.js';
import { SKILLS, SPECIALS } from './data/kit.js';
import { quakeFx, frostFx, starFx, smiteFx, torrentFx, auroraFx, marchFx, boltFx } from './spfx.js';
import { ctx } from './state.js';

const EVS = ['tick', 'move', 'attack', 'lowhp', 'hpCross', 'hit', 'crit', 'sumHit', 'kill', 'hurt', 'blocked', 'status', 'heal', 'overheal', 'barrierBreak', 'ultimate'];
const DEF_TAGS = { hit: ['direct'], crit: ['direct'] };   // 書かなければ 武器の 直接だけ（指南書 42 の DirectHit）
const ELEM_STAT = { none: 'dmgNone', ice: 'dmgIce', poison: 'dmgPoison', fire: 'dmgFire', bolt: 'dmgBolt' };
const TIMED = { tick: 1, move: 1, lowhp: 1 };
let H = {}, budget = 0, lx = 0, lz = 0, galeK = 0, low = false;
const later = [];
// 同じ倍率は長い方を残す。強い加速が終わった時だけ残りを探し直す。
const tempos=new Map();
function selectTempo(P){
  P.tempoT=P.tempoV=0;
  for(const [v,end] of tempos){
    if(end<=ctx.t)tempos.delete(v);
    else if(v>P.tempoV){P.tempoV=v;P.tempoT=end;}
  }
}
let bonusTime=0, hasMark=false;

export function initProc() {
  bonusTime=0;
  tempos.clear();ctx.P.tempoV=0;ctx.P.ctrCd=0;
  budget=TUNE.procBudget;
  hasMark=SAVE.skills.includes('aimMark');
  H = {}; for (const e of EVS) H[e] = [];
  for (const h of ctx.B.hooks) H[h.fx.ev].push({ fx: h.fx, src: h.src, cdT: 0, acc: 0, k: SKILLS[h.src] ? 1 - ctx.B.S.haste / 100 : 1 });   // k：自動スキルの 待ち短縮（haste）
  later.length = 0; lx = ctx.P.pos.x; lz = ctx.P.pos.z; low = false; ctx.P.ctr = 0; ctx.P.ctrT = 0; ctx.P.bless = 0; ctx.P.tempoT = 0; ctx.P.stillT = 0;
  ctx.REP = { dmg: {}, fires: {}, kills: 0, healed: 0, barrier: 0, capped: 0, deep: 0 };
}

const mixed=e=>e && Number(e.frz>0)+Number(e.brn>0)+Number(e.psn>0)>=2;
const need = (n, d) => n==='mixed'?mixed(d.e): n === 'crit' ? !!d.crit : n === 'frz' ? !!(d.e && d.e.frz > 0) : n === 'psn' ? !!(d.e && d.e.psn > 0) : n === 'brn' ? !!(d.e && d.e.brn > 0) : n === 'sum' ? summonCount() > 0 : n === 'still' ? ctx.P.stillT > .6 : true;
const hasAll = (want, tags) => !want || want.every(t => tags && tags.includes(t));
function inFormation(kind,d) {
  if(!ctx.pair || ctx.practice) return false;
  const mate=ctx.formationMate?.();
  if(!mate || mate.down!==(kind==='rescue')) return false;
  const at=kind==='cover'?d.e:ctx.P.pos;
  if(!at) return false;
  const dist=(at.x-mate.pos.x)**2+(at.z-mate.pos.z)**2;
  return kind==='apart'?dist>formationRange**2:dist<=formationRange**2;
}
function ready(h, d, depth) {
  const fx = h.fx;
  // 短縮できないときは発動回数と内部待ち時間も消費しない。
  if(fx.act.do==='cdr'&&(d.origin==='sp'||ctx.P.spT<=0||ctx.P.spCut<=0))return false;
  // 加護中の経過分だけスキルの時計を速める。装備とカスタムは実時間のまま。
  const clock=ctx.t+(SKILLS[h.src]?bonusTime:0);
  if (h.cdT > clock || (fx.need && !need(fx.need, d))) return false;
  if (!hasAll(fx.tags || DEF_TAGS[fx.ev], d.tags) || (fx.notTags && d.tags && fx.notTags.some(t => d.tags.includes(t)))) return false;   // タグ
  if (fx.gen && depth + 1 > fx.gen) return false;   // 世代の 上限
  if (fx.formation && !inFormation(fx.formation,d)) return false;
  if (fx.perAtk && d.aid != null) { if (h.aid !== d.aid) { h.aid = d.aid; h.n = 0; } if (h.n >= fx.perAtk) return false; }   // 1回の 攻撃で 何回まで
  if (fx.p && Math.random() >= fx.p) return false;
  if (fx.formation && !inFormation(fx.formation,d)) return false;
  if (fx.perAtk && d.aid != null) h.n++;
  h.cdT = clock + Math.max(.05, (fx.cd || .05) * h.k); return true;   // 星の加護：待ちが 半分（下は .05）
}
function fire(h, d, depth) {
  if (--budget < 0) { ctx.REP.capped++; return; }
  const R = ctx.REP; R.fires[h.src] = (R.fires[h.src] || 0) + 1; R.deep = Math.max(R.deep, depth);
  const a=h.fx.act;
  if(h.src.startsWith('link_'))sign(h.src,d.e);
  if(SKILLS[h.src]){
    const target=a.at==='target'||['killBreath','lifeStrike','chainBolt'].includes(h.src);
    sign(h.src,target?d.e:null,0,(a.r||0)*(1+ctx.B.S.area/100));
  }
  // 同種の必殺に短い奥義を上書きしない。同時発動の一回分だけ時間と回数を足す。
  const sp=d.sp&&SPECIALS[d.sp]?.act;
  if(sp && h.src.startsWith('tree_') && sp.do===a.do && ['guard','bless','guardian'].includes(a.do)){
    const duration=a.sec*(1+ctx.B.S.dur/100);
    if(a.do==='guard'){ctx.P.ctr+=a.n;ctx.P.ctrT+=duration;}
    if(a.do==='bless')ctx.P.bless+=duration;
    if(a.do==='guardian')spawnSummon(duration+sp.sec*(1+ctx.B.S.dur/100),'sp',0,true);
    return;
  }
  doAct(a, d, depth, h.src, d.origin || 'atk');
}

// きっかけを 知らせる（depth：いまの 段）
export function emit(ev, d = {}, depth = 0) {
  const P0 = ctx.P; if (P0.down) return;
  if ((ev === 'hurt' || ev === 'blocked') && P0.ctr > 0 && P0.ctrT > ctx.t && !(P0.ctrCd > ctx.t) && depth < 1) { P0.ctr--; P0.ctrCd = ctx.t + .4; doAct({ do: 'nova', pow: P0.ctrPow, r: 3.2, look: 'quake', at: 'self' }, d, 1, 'counterEcho', 'sp'); }   // 反撃の響き（のこり 回数）
  const L = H[ev]; if (!L || !L.length) return;
  if (depth >= TUNE.chainMax) { ctx.REP.capped++; return; }
  for (const h of L) {
    if (h.fx.every && ev === 'attack') { if (++h.acc < h.fx.every) continue; h.acc = 0; }
    else if (TIMED[ev]) continue;
    if (ready(h, d, depth)) fire(h, d, depth + 1);
  }
}

// 効果を 動かす
export function doAct(a, d, depth, src, origin) {
  const P = ctx.P, S = ctx.B.S, tg = (a.at === 'target' || (!a.at && d.e)) && d.e;
  const x = tg ? d.e.x : P.pos.x, z = tg ? d.e.z : P.pos.z;
  const amount = a.do === 'heal' ? d.dealt ?? d.amt : d.amt;
  const base = a.of === 'amt' ? (amount || 0) : a.of === 'bar' ? P.bar : S[a.of || 'atk'] || 0, v = base * (a.pow || 0) / 100;
  const o = { src, depth, origin, aid: d.aid }, dur = 1 + S.dur / 100;
  switch (a.do) {
    case 'nova': {
      const r = (a.r || 2) * (1 + S.area / 100);
      let n = 0; foesNear(x, z, r, (e, dd) => { const L = dd || 1; o.kx = (e.x - x) / L * (a.big ? 6 : 2.5); o.kz = (e.z - z) / L * (a.big ? 6 : 2.5); dmgFoe(e, v, o); return a.max && ++n >= a.max; });   // max：何体まで
      blast(x, z, r);   // 草が 外へ たおれる（大きい 衝撃は 切れる）
      if (a.look === 'quake') { cutCircle(x, z, r * .7); quakeFx(x, z, r); }
      else if (a.big) {
        cutCircle(x, z, r * .8);
        for (let k = 0; k < 36; k++) { const q = k / 36 * Math.PI * 2; bit(x, .4, z, Math.sin(q) * r * 2.4, 1.5, Math.cos(q) * r * 2.4, k % 2 ? 0xffe2a0 : 0xfff6e0, .26, .42, 2); }
        burst(x, .6, z, 0xffd27a, 24, 7, .22, .7); ring(x, z, .4, r, .45, 0xffe2a0, 1); ring(x, z, .2, r * .6, .3, 0xffffff, .8); ctx.shake = .35; sfx('boom');
        scorch(x, z, r * .55); foesNear(x, z, r, e => { burnFx(e, 2); return false; });   // 炎の 見た目：こげ跡と 燃える 敵
      } else ring(x, z, .2, r, .28, a.of === 'def' ? 0xd8c08a : 0xfff1d0, .75);
      break;
    }
    case 'freeze': case 'poison': case 'burn': {
      const put = e => a.do === 'freeze' ? freeze(e, a.sec, depth, origin) : a.do === 'burn' ? burn(e, a.sec, depth, origin) : poison(e, a.sec, depth, origin);
      const bx = a.do === 'burn' && tg ? tg.x : P.pos.x, bz = a.do === 'burn' && tg ? tg.z : P.pos.z;   // 燃焼の 輪は 当てた 敵の まわりにも 置ける
      if (a.r) { foesNear(bx, bz, a.r, e => { put(e); return false; }); ring(bx, bz, .3, a.r, .4, a.do === 'freeze' ? 0xbfe8ff : a.do === 'burn' ? 0xff8a3a : 0x9fd36a, .7); }
      else if (d.e) put(d.e);
      break;
    }
    case 'heal': healP(v, depth, origin); break;
    case 'barrier':
      addBarrier(v);
      if (a.push) foesNear(P.pos.x, P.pos.z, 3, (e, dd) => { const L = dd || 1; e.kx += (e.x - P.pos.x) / L * 9; e.kz += (e.z - P.pos.z) / L * 9; return false; });
      break;
    case 'boom': {
      const r = a.r * (1 + S.area / 100);
      foesNear(x, z, r, e => { dmgFoe(e, v, Object.assign({ elem: 'poison' }, o)); poison(e, a.sec, depth, origin); return false; });
      burst(x, .5, z, 0x8fc25a, 10, 4, .16, .45); ring(x, z, .2, r, .3, 0x9fd36a, .8);
      break;
    }
    case 'summon': spawnSummon(a.sec * dur, origin); break;
    case 'wave': spawnWave(v, depth, origin, src?.startsWith('tree_')?src:'wave'); break;
    case 'shot': extraShot(v, tg || null, a, o); break;   // 追加の 弾（双影の弾・貫流弾）
    case 'tempo':
      tempos.set(a.v,Math.max(tempos.get(a.v)||0,ctx.t+a.sec*dur));
      selectTempo(P);break;
    case 'gale': P.galeT = a.sec * dur; P.iT = Math.max(P.iT, .6); galeK = 0; sfx('ready'); break;
    case 'pull':
      foesNear(P.pos.x, P.pos.z, a.r, e => { e.kx += (P.pos.x - e.x) * 3.2; e.kz += (P.pos.z - e.z) * 3.2; if (e.pk) e.pk.aggro = true; return false; });
      ring(P.pos.x, P.pos.z, a.r, .4, .35, 0xd6c2ff, .8);
      later.push({ t: ctx.t + .35, a: { do: 'nova', pow: a.pow, r: 3, big: 1 }, d: {}, depth, src, origin });
      break;
    // 必殺技の 足した 分（指南書 41・見た目は game/spfx.js）
    case 'chain': {   // 雷：当てた 敵（いなければ 近い 敵）から、近い 敵へ n 体まで つながる。1体ごとに 少し 弱く
      const seen = new Set(), r = (a.r || 4) * (1 + S.area / 100); let cur = tg || null, px = P.pos.x, pz = P.pos.z;
      // 撃破時は倒れた敵が起点。生きている最初の敵まで回数・減衰を進めない。
      if(cur && cur.hp<=0){
        px=cur.x;pz=cur.z;cur=nearest(px,pz,r);
      }else if(!cur)cur=nearest(px,pz,7);
      if(a.big)flourish(src,0,cur);
      for (let k = 0; cur && k < (a.n || 3); k++) {
        seen.add(cur); boltFx(px, pz, cur.x, cur.z); px = cur.x; pz = cur.z;
        dmgFoe(cur, v * Math.max(.4, 1 - k * (a.fall ?? .12)), Object.assign({ elem: 'bolt' }, o));
        let nx = null, bd = 1e9; foesNear(px, pz, r, (e, dd) => { if (!seen.has(e) && e.hp > 0 && dd < bd) { bd = dd; nx = e; } return false; }); cur = nx;
      }
      if (a.big) sfx('boom');
      break;
    }
    case 'guard': P.ctr = a.n; P.ctrPow = a.pow; P.ctrT = ctx.t + a.sec * dur; addBarrier(S.def * (a.bar || 0) / 10 + 1); ring(P.pos.x, P.pos.z, .3, 2.2, .5, 0xffe2a0, .9); break;   // 反撃の響き：受けたら 反撃（n 回）
    case 'bless': P.bless = ctx.t + a.sec * dur; for (let i = 0; i < 6; i++) starFx(P.pos.x + Math.cos(i) * 1.4, P.pos.z + Math.sin(i) * 1.4, i); break;   // 星の加護
    case 'guardian': spawnSummon(a.sec * dur, origin, 0, true); marchFx(P.pos.x, P.pos.z); break;   // 守護の大精霊（1体・強い）
    case 'blaze': {   // まわりを 焼きはらう（炎の ダメージ＋燃焼）
      const r = a.r * (1 + S.area / 100);
      foesNear(P.pos.x, P.pos.z, r, e => { dmgFoe(e, v, Object.assign({ elem: 'fire' }, o)); burn(e, a.sec, depth, origin); return false; });
      ring(P.pos.x, P.pos.z, .4, r, .45, 0xff8a3a, .9); ring(P.pos.x, P.pos.z, .2, r * .6, .6, 0xffd23a, .8); for (let i = 0; i < 14; i++) { const an = i * 2.4, q = r * (.3 + (i % 5) * .15); bit(P.pos.x + Math.cos(an) * q, .3, P.pos.z + Math.sin(an) * q, 0, 4 + i % 3, 0, i % 2 ? 0xff7119 : 0xffdb32, .2, .6, 3); }
      break;
    }
    case 'frost': {   // まわりを こおらせて 氷の ダメージ
      const r = a.r * (1 + S.area / 100);
      foesNear(P.pos.x, P.pos.z, r, e => { dmgFoe(e, v, Object.assign({ elem: 'ice' }, o)); freeze(e, a.sec, depth, origin); return false; }); frostFx(P.pos.x, P.pos.z, r);
      break;
    }
    case 'strike': {   // 近い 順に n 体へ 1発ずつ（少し ずつ おくれて 落ちる）
      const T = []; foesNear(P.pos.x, P.pos.z, a.r, (e, dd) => { T.push([dd, e]); return false; });
      if(!T.length)flourish(src);
      T.sort((p, q) => p[0] - q[0]).slice(0, a.n).forEach(([, e], i) => later.push({ t: ctx.t + i * .07, a: { do: 'hit1', pow: a.pow, i }, d: { e }, depth, src, origin }));
      break;
    }
    case 'hit1': if (d.e && d.e.hp > 0) { flourish(src,0,d.e); starFx(d.e.x, d.e.z, a.i); o.kx = o.kz = 0; dmgFoe(d.e, v, o); } break;
    case 'smite': {   // ねらいの 切りかえ どおりの 1体へ（ボス優先なら ボス → かたい 敵・ふつうは 近い 敵）
      let best = null, bv = -Infinity; foesNear(P.pos.x, P.pos.z, a.r, (e, dd) => { const q = ctx.tgt === 'boss' ? (e.d.boss ? 1e6 : 0) + e.max : -dd; if (q > bv) { bv = q; best = e; } return false; });
      flourish(src,0,best||{x:P.pos.x+Math.sin(P.aim)*3,z:P.pos.z+Math.cos(P.aim)*3});
      if (best) { smiteFx(P.pos.x, P.pos.z, best.x, best.z); const L = Math.hypot(best.x - P.pos.x, best.z - P.pos.z) || 1; o.kx = (best.x - P.pos.x) / L * 5; o.kz = (best.z - P.pos.z) / L * 5; dmgFoe(best, v, o); }
      break;
    }
    case 'multi':   // 衝撃波を n 回（gap 秒おき・だんだん 広く）
      for (let i = 0; i < a.n; i++) later.push({ t: ctx.t + i * a.gap, a: { do: 'wave1', pow: a.pow, r: a.r * (1 + i * .18), i }, d: {}, depth, src, origin });
      break;
    case 'wave1': { const r = a.r * (1 + S.area / 100), px = P.pos.x, pz = P.pos.z; foesNear(px, pz, r, (e, dd) => { const L = dd || 1; o.kx = (e.x - px) / L * 3; o.kz = (e.z - pz) / L * 3; dmgFoe(e, v, o); return false; }); blast(px, pz, r); flourish(src,r,null,a.i); torrentFx(px, pz, r, a.i); break; }
    case 'march': { const n = Math.max(a.min || 2, S.summon); for (let k = 0; k < n; k++) spawnSummon(a.sec * dur, origin, n); marchFx(P.pos.x, P.pos.z); break; }   // 召喚数 いっぱいまで
    case 'aurora': healP(S.hp * a.pow / 100, depth, origin); addBarrier(S.hp * a.bar / 100); auroraFx(P.pos.x, P.pos.z); break;
    case 'cdr': if (origin !== 'sp' && P.spT > 0 && P.spCut > 0) { const c = Math.min(a.sec, P.spCut, P.spT); P.spT -= c; P.spCut -= c; } break;   // たおした ときの 短縮と 同じ 上限（TUNE.spCutMax）・必殺技から 始まった 分は ちぢめない
  }
}

// 敵に 当てる（ふつうの 攻撃・効果・召喚 みんな ここ）。o：{ src, depth, origin, aid?, elem?, kx?, kz?, noCrit?, noHit?, summon?, proj?, move? }
// きっかけの タグ：depth 0 の ふつうの 攻撃＝direct・召喚獣＝summon・ほか＝secondary。属性・会心・弾・ソリの 体あたりも
export function dmgFoe(e, base, o) {
  if (e.hp <= 0) return false;
  const B = ctx.B, S = B.S, elem = o.elem || 'none';
  let crit = S.crit; for (const q of B.vs) if (e[q.st] > 0) crit += q.v;
  const isCrit = !o.noCrit && Math.random() * 100 < crit;
  let foc = 1;   // 連続命中（focus）：同じ 敵に ふつうの 攻撃を 当てるたび 強く（5回ぶんまで・3秒 あくと もどる）
  if (S.focus > 0 && o.depth === 0 && o.origin !== 'sp' && !o.summon) { const n = e.focT > ctx.t ? e.foc : 0; foc = 1 + n * S.focus / 100; e.foc = Math.min(5, n + 1); e.focT = ctx.t + 3; if (n<5 && hasMark) sign('aimMark',e,e.foc); }
  const f=B.flags;
  let bonus=B.goldBonus||0;
  if(f.fury && ctx.P.hp<=ctx.P.max*GROW.low)bonus+=GROW.fury;
  if(f.parade && !o.summon)bonus+=Math.min(GROW.allies,summonCount())*GROW.ally;
  const dmg = base * (1+bonus/100) * foc * (1 + (S[ELEM_STAT[elem]] || 0) / 100) * (isCrit ? S.critDmg / 100 : 1) * TUNE.atkDmg;
  const R = ctx.REP, actual = Math.min(dmg,e.hp);
  R.dmg[o.src] = (R.dmg[o.src] || 0) + actual;
  R.best = Math.max(R.best || 0,actual);
  if (ctx.practice && e.k==='straw') ctx.practice.hit(e,actual,isCrit);
  const meta = { elem,accent:o.accent,depth: o.depth, origin: o.origin, src: o.src };
  // 吸収と吸命の小環は敵の残りHPまで。反響撃には一撃の威力をそのまま渡す。
  const dealt = Math.min(dmg, e.hp);
  const killed = hitFoe(e, dmg, o.kx || 0, o.kz || 0, o.origin === 'sp' ? 'sp' : 'atk', meta);
  impact(e, o, isCrit, killed, dmg);
  if (isCrit) bit(e.x, .9, e.z, 0, 3, 0, 0xffe08a, .16, .3, 6);
  if (o.depth === 0 && S.leech > 0) healP(dealt * S.leech / 100, 0, o.origin);
  if (!o.noHit) {
    const tags = [o.summon ? 'summon' : o.depth === 0 && o.origin !== 'sp' ? 'direct' : 'secondary', elem];
    if (isCrit) tags.push('crit'); if (o.proj) tags.push('projectile'); if (o.move) tags.push('movement');
    const d = { e, amt: dmg, dealt, crit: isCrit, origin: o.origin, aid: o.aid, tags };
    emit('hit', d, o.depth); if (isCrit) emit('crit', d, o.depth); if (o.summon) emit('sumHit', d, o.depth);
  }
  return killed;
}
// たおした（main の onKill から）
export function onKilled(e, meta) { ctx.REP.kills++; if (meta) emit('kill', { e, origin: meta.origin }, meta.depth || 0); }

// 状態異常（こおる：動けない・毒：0.5秒ごとに ダメージ）
export function freeze(e, sec, depth, origin) {
  // ボスは解凍後に行動できる間を確保。通常の敵は凍結を延長できる。
  if (e.hp <= 0 || e.thawUntil > ctx.t) return;
  e.frz = Math.max(e.frz || 0, sec * (1 + ctx.B.S.dur / 100));
  if (e.d?.boss) e.thawUntil = ctx.t + e.frz + BALANCE.thaw;
  ctx.onStatus && ctx.onStatus(e, 'frz'); emit('status', { e, kind: 'frz', origin }, depth);   // onStatus：ペアの 相手の 計算へ 伝える（game/net/foes.js）
}
export function poison(e, sec, depth, origin) {
  if (e.hp <= 0) return; e.psn = Math.max(e.psn || 0, sec * (1 + ctx.B.S.dur / 100)); e.psnD = ctx.B.S.atk * TUNE.psnAtk; e.psnDepth = depth; e.psnOrigin = origin; e.psnT = e.psnT || .5;
  ctx.onStatus && ctx.onStatus(e, 'psn'); emit('status', { e, kind: 'psn', origin }, depth);
}
// 燃焼：みじかく 強い（0.5秒ごとに 攻撃力の 50%・毒は 30%）。炎の ダメージの 数が のる
export function burn(e, sec, depth, origin) {
  if (e.hp <= 0) return; e.brn = Math.max(e.brn || 0, sec * (1 + ctx.B.S.dur / 100)); e.brnD = ctx.B.S.atk; e.brnDepth = depth; e.brnOrigin = origin; e.brnT = e.brnT || .5;
  ctx.onStatus && ctx.onStatus(e, 'brn'); emit('status', { e, kind: 'brn', origin }, depth);
}
export function burnDot(e) { dmgFoe(e, e.brnD * .5, { src: 'burnDot', depth: e.brnDepth || 1, origin: e.brnOrigin, elem: 'fire', noCrit: true, noHit: true }); bit(e.x, .8, e.z, 0, 2.2, 0, 0xff9a3a, .12, .3, 2); }
export function dot(e) { dmgFoe(e, e.psnD * .5, { src: 'poisonDot', depth: e.psnDepth || 1, origin: e.psnOrigin, elem: 'poison', noCrit: true, noHit: true }); }

// 回復と バリア（あふれた 分は overheal）
export function healP(amt, depth = 0, origin) {
  const P = ctx.P; if (P.down || amt <= 0) return;
  amt *= BATTLE.heal;
  const got = Math.min(P.max - P.hp, amt), over = amt - got;
  P.hp += got; ctx.REP.healed += got;
  // HPに入った量と余剰分を分ける。全快時は余剰用の効果だけを呼ぶ。
  if (got > .5) { emit('heal', { amt: got, origin }, depth); if (got > 4) healFx(P.pos.x, P.pos.z, got > P.max * .2); }   // 緑の 二重の 輪・十字と 葉（game/fx16.js）
  if (over > .5) emit('overheal', { amt: over, origin }, depth);
}
export function addBarrier(amt) {
  const P = ctx.P; if (P.down || amt <= 0) return;
  const v = amt * (1 + ctx.B.S.barrier / 100), b0 = P.bar;
  P.bar = Math.min(P.max * BATTLE.shield, P.bar + v); ctx.REP.barrier += P.bar - b0;
}

// 毎こま：時間・歩いた・HPが 少ない・疾風・あとで 動く 効果
export function updProc(dt) {
  if (ctx.R?.lesson?.waves) return;
  budget = TUNE.procBudget;
  const P = ctx.P; if (P.down) return;
  if(tempos.size && P.tempoT<=ctx.t)selectTempo(P);
  // 端のフレームを分割。移動距離の条件は短縮しない。
  const extra=Math.max(0,Math.min(dt,P.bless-ctx.t+dt))*(SKILL_SHOW.blessRate-1);
  bonusTime+=extra;
  const elapsed=h=>SKILLS[h.src]?dt+extra:dt;
  const run = (h, add, k = 1) => { h.acc += add; const ev = h.fx.every * k; if (h.acc >= ev) { h.acc -= ev; if (ready(h, {}, 0)) fire(h, {}, 1); } };
  for (const h of H.tick) run(h, elapsed(h), h.k);
  const lo = P.hp < P.max * .3; for (const h of H.lowhp) if (lo) run(h, elapsed(h)); else h.acc = 0;
  if (lo && !low) { low = true; emit('hpCross', {}, 0); } else if (low && P.hp > P.max * .5) low = false;   // 下まわった しゅんかんに 1回（5割まで もどったら また）
  const mv = Math.hypot(P.pos.x - lx, P.pos.z - lz); lx = P.pos.x; lz = P.pos.z;
  if (mv < 2) for (const h of H.move) run(h, mv);
  P.stillT = mv < dt * .6 ? P.stillT + dt : 0;   // 立ち止まって いる 秒（不動の構え）
  if (P.galeT > 0) {
    P.galeT -= dt; galeK += dt;
    if (galeK > .22) { galeK = 0; doAct({ do: 'nova', pow: 60, r: 1.6 }, {}, 1, 'gale', 'sp'); }
    if (Math.random() < .5) bit(P.pos.x, .3, P.pos.z, (Math.random() - .5) * 2, 1, (Math.random() - .5) * 2, 0xe6f6ff, .14, .35, 0);
  }
  for (let i = later.length - 1; i >= 0; i--) { const l = later[i]; if (ctx.t >= l.t) { later.splice(i, 1); doAct(l.a, l.d, l.depth, l.src, l.origin); } }
}
