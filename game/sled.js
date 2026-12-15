// ソリ（指南書 40 の SL・数は data/weapons.js の sled.glide）：小さな ソリに 腹ばいで のって、足で けって すべる
// 勢い P.mom（0〜1）：自分で 歩いた 距離で たまる・止まると へる。専用の ゲージは 出さない（姿勢・しぶき・すべった あとで 見せる）
// 移動の 速さ・止まる・曲がるは いつもと 同じ（強制ダッシュ・止まれない 慣性・崩落への 押し出しは なし）
// 勢いが あって 動いている あいだ：前の 扇に 体あたり（G.ram 秒ごと・タグ direct と movement・1回ごとに べつの 攻撃ID）
// 止まって いても ふつうの 攻撃（前に 短い 打撃・game/combat.js）は へらない。勢いで 少し 強く（sledBonus）
import { foesNear } from './enemies.js';
import { dmgFoe } from './proc.js';
import { cutArc } from './grass.js';
import { bit } from './bits.js';
import { sfx } from './sound.js';
import { DIMS } from './data/dims.js';
import { sideDim, sideOf } from './field.js';
import { ctx } from './state.js';

export const sledBonus = () => { const P = ctx.P, W = ctx.B.W; return W.sled ? 1 + W.glide.bonus * (P.mom || 0) : 1; };

export function updSled(dt) {
  const P = ctx.P, B = ctx.B, G = B.W.glide;
  const mv = P.sx == null ? 0 : Math.hypot(P.pos.x - P.sx, P.pos.z - P.sz); P.sx = P.pos.x; P.sz = P.pos.z;
  if (P.moving && mv > 0 && mv < 1) P.mom = Math.min(1, (P.mom || 0) + mv / G.full); else P.mom = Math.max(0, (P.mom || 0) - dt / G.decay);
  if (!P.moving) return;
  if (P.mom > .15 && (P.ramT = (P.ramT || 0) - dt) <= 0) { P.ramT = G.ram; ram(P, B, G); }
  if (P.mom > .2 && !ctx.lite && Math.random() < dt * 28 * P.mom) spray(P);
}

function ram(P, B, G) {
  const S = B.S, r = G.r * (1 + S.area / 100), f = P.face, x = P.pos.x + Math.sin(f) * .4, z = P.pos.z + Math.cos(f) * .4;
  const o = { src: 'move', depth: 0, origin: 'atk', elem: B.elem, aid: ctx.aid = (ctx.aid || 0) + 1, move: 1 }, dmg = S.atk * B.W.mult * G.ramMult * (.5 + P.mom);
  let n = 0;
  foesNear(x, z, r, e => {
    let a = Math.atan2(e.x - P.pos.x, e.z - P.pos.z) - f; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    if (Math.abs(a) > 1.4) return false;
    const dx = e.x - P.pos.x, dz = e.z - P.pos.z, L = Math.hypot(dx, dz) || 1; o.kx = dx / L * 5; o.kz = dz / L * 5; dmgFoe(e, dmg, o); n++; return false;
  });
  cutArc(P.pos.x, P.pos.z, r + .4, f, 1.2);
  if (n) { sfx('hit'); for (let k = 0; k < 4; k++) bit(x + Math.sin(f) * .3, .35, z + Math.cos(f) * .3, Math.sin(f + (Math.random() - .5) * 2) * 3, 1.5, Math.cos(f + (Math.random() - .5) * 2) * 3, 0xfff1d0, .1, .25, 8); }
}

// しぶき：ソリの うしろから 土や 雪が はねる（勢いが 強いほど 多く）
function spray(P) {
  const D = DIMS[sideDim(sideOf(P.pos.x, P.pos.z))]; if (!D) return;
  const f = P.face, bx = P.pos.x - Math.sin(f) * .5, bz = P.pos.z - Math.cos(f) * .5, side = (Math.random() - .5) * .5;
  bit(bx + Math.cos(f) * side, .08, bz - Math.sin(f) * side, -Math.sin(f) * 2 + (Math.random() - .5), 1.2 + Math.random() * 1.5 * P.mom, -Math.cos(f) * 2 + (Math.random() - .5), D.puff || D.soil[0], .1 + Math.random() * .08, .45, 9);
}
