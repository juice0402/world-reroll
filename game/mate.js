// ペアの 相手の ペンギン（冒険中）。自分の 位置を 送り、届いた 相手の 位置を なめらかな 動きに して 見せる（計算は net/smooth.js）
// 敵と ロールは game/net/world.js が そろえる（#106・ここから 毎こま 呼ぶ。M＝敵が ねらう「相手の 代わり」）。落とし物の 共有は net/loot.js。?net=1 で 通信の 札（おくれ・ゆれ・計算か 写しか）
import { resetLife, sendLife, life, height } from './reviveState.js';
import { ctx } from './state.js';
import { NET } from './data/net.js';
import { TUNE, RESCUE } from './data/tune.js';
import { link } from './net/link.js';
import { createSender, createTrack } from './net/smooth.js';
import { openWorld as open, closeWorld, tickWorld, worldStat } from './net/world.js';
import { buildPenguin, dress } from './penguin.js';
import { posePenguin } from './poses.js';
import { notePair } from './guideRecord.js';

const track = createTrack(NET), samplePos = {}, clock = () => performance.now() / 1000;
let receiving = -1, sending = -1;
let pg = null, sendPos, lookKey = '', lastLook, seen = 0, tag = null, tagT = 0;

link.onPos = m => {
  if (ctx.pair && m.r === link.cur() && m.s !== link.s.you && Number.isFinite(m.x) && Number.isFinite(m.z) &&
      Number.isFinite(m.f) && Number.isFinite(m.c)) {
    // 復帰直後は以前の回線の時計・予測を捨て、最初に届いた現在地から描き直す。
    if (receiving !== link.session) {
      receiving = link.session; track.reset(); seen = 0;
      if (pg) pg.g.visible = false;
    }
    track.push(m, clock());
  }
};

function wear() {
  const look = link.mate()?.look;
  if (lookKey && look === lastLook) return;   // 部屋の知らせで差し替わった時だけ装備を比べる
  lastLook = look;
  const key = JSON.stringify(look || {});
  if (key === lookKey) return; lookKey = key;
  try { dress(pg, look?.gear || ctx.B.gear, look?.body); } catch { dress(pg, ctx.B.gear); }   // 知らない 装備は 自分と 同じ 形で
}
function ready() { if (!pg) { pg = buildPenguin(true); ctx.scene.add(pg.g); pg.g.visible = false; lookKey = ''; } wear(); }

export const mateOf = () => pg;
export const M = { pos: { x: 0, z: 0 }, down: false, on: false };   // 相手の いま 見えて いる 位置（敵の ねらい・game/net/foes.js の aim）
// 既存の受信位置のみ。通信断・別の出撃・古い接続の位置では陣形を成立させない。
ctx.formationMate=()=>{
  if(!M.on || !link.s.on || receiving!==link.session) return null;
  const peer=link.mate();
  return peer?.on && peer.run===link.cur() && track.age(clock())<NET.lost ? M : null;
};
export function openWorld() {
  resetLife(); M.rise=0; notePair(ctx.pair);
  M.on = M.down = false; seen = 0; track.reset();
  receiving = sending = link.session;
  sendPos = ctx.pair ? createSender(NET) : null;
  open(M);
}
export function hideMate() {
  if (pg) pg.g.visible = false;
  M.on = M.down = false; seen = 0; track.reset();
}

// 冒険が 終わった：自分が 終えた ことを 部屋へ（2人とも 終えたら 部屋は ロビーへ もどる）
export function endMate() { if (!ctx.pair) return; ctx.pair = false; hideMate(); closeWorld(); link.end(); }

export function updMate(dt) {
  if (!ctx.pair || ctx.mode !== 'battle') { if (pg && pg.g.visible) hideMate(); return; }
  // 終了通知が届いた相手は無受信の猶予を待たず外す。残った側の世界は更新し続ける
  if (link.mate()?.run !== link.cur()) {
    if (M.on || track.run() !== -1) { if (ctx.R.phase === 'warn') ctx.R.redraw = true; hideMate(); }
    tickWorld(dt);
    return;
  }
  const now = clock();
  see(dt, now, ctx.R.phase === 'warn');
  link.beginFrame();
  try {
    tickWorld(dt);
    if (link.s.on && link.mate()?.on) {
      // 静止中も復帰した最初のこまで現在地を通知する。
      if (sending !== link.session) { sending = link.session; sendPos = createSender(NET); }
      sendLife(ctx.P);
      const msg = sendPos(ctx.P, dt, now, link.cur(), link.withSnapshot());
      if (msg) {
        msg.hp=Math.max(1,Math.min(31,Math.round(31*ctx.P.hp/ctx.P.max)));
        link.pos(msg);
      }
    }
  } finally { link.endFrame(); }
}
function see(dt, now, locked) {
  ready();   // 相手の 形は 出撃の しゅんかんに 作って おく（はじめて 届いた こまで 止まらない）
  const fresh = track.run() === link.cur() && track.age(now) < NET.lost;
  const g = fresh ? (locked ? track.stopped() : track.sample(now, dt, samplePos)) : null;
  if (locked) {
    // 動いている便からの先読みはしない。最後の停止位置が届いた時だけ反映する。
    if (fresh && !g) return;
    if (!g ? !M.on : pg.g.visible && g.x === M.pos.x && g.z === M.pos.z && g.f === pg.g.rotation.y && !!g.d === M.down) return;
    ctx.R.redraw = true; seen = dt = 0;
  }
  M.on = !!g; if (!g) { pg.g.visible = false; return; }
  const peer = life.peer?.session===link.session ? life.peer : null;
  if (peer?.state===3) {
    g.x=peer.x; g.z=peer.z;
  }
  if (M.down && !g.d) M.rise = RESCUE.rise;
  if (g.d) M.rise = 0;
  M.rise = Math.max(0,M.rise-dt);
  M.health = g.d ? 0 : (g.hp || 31)/31;
  M.pos.x = g.x; M.pos.z = g.z; M.down = !!g.d;
  const p = pg.g.position, v = pg.g.visible && dt > 0 ? Math.hypot(g.x - p.x, g.z - p.z) / dt : 0;
  seen += (v - seen) * Math.min(1, dt * 12);   // 見えて いる 速さ（歩く 動きは これに 合わせる＝足が すべらない）
  const y = g.d && peer?.state===3 ? height(peer.air-(ctx.t-peer.at)) : 0;
  p.set(g.x, y, g.z); pg.g.rotation.y = g.f; pg.g.visible = true; pg.g.scale.setScalar(ctx.fest?.scale || 1);   // 巨大化は 2人とも
  posePenguin(pg, M.rise>0 ? { t:ctx.t, dt, pose:'getup', k:1-M.rise/RESCUE.rise } : g.d ? { t: ctx.t, dt, down: 4 } : { t: ctx.t, dt, mv: seen > .5, spd: Math.max(.6, Math.min(1.8, seen / TUNE.speed)), sw: g.w || 0 });
  if (NET.show) showTag(dt);
}

// ?net=1：通信の 札（おくれ＝見せて いる 姿の 古さ・ゆれ・往復・先読みの 回数）
function showTag(dt) {
  tagT -= dt; if (tagT > 0) return; tagT = .5;
  if (!tag) { tag = document.createElement('div'); tag.style.cssText = 'position:absolute;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:30;padding:4px 8px;border-radius:6px;background:rgba(10,13,18,.7);color:#f2ebda;font:700 11px/1.4 ui-monospace,Menlo,monospace;pointer-events:none'; (document.getElementById('app') || document.body).appendChild(tag); }
  const S = track.stat;
  tag.textContent = `おくれ ${Math.round(S.delay * 1000)}ms・ゆれ ${Math.round(S.jit * 1000)}ms・往復 ${link.rtt ? Math.round(link.rtt) : '-'}ms・先読み ${S.under}・受信 ${S.n}・${worldStat()}`;
}
