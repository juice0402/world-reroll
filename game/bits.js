import { BATTLE as B } from './data/battle/tune.js';
// かけら（当たった・たおした・必殺技の 光る 箱）。むれ描き 1つ
import { budget } from './festivalBudget.js';
import { CLARITY as C, TUNE } from './data/tune.js';
import { createSwarm } from '../engine/swarm.js';
import { BIT } from './data/models.js';
import { ctx } from './state.js';
import { FEEL as F } from './data/feel.js';
import { sideOf, walkAt } from './field.js';

const CAP = 900, L = [];
// 先頭の count 個だけが生存中。末尾は次の撃破で再利用（最大 CAP 個）。
let count=0, chips=0, rests=0;   // rests：地面に のこって いる かけらの 数
let sw = null, lastBurst=null, bolts=0;
let drawBolt=true;
const pal = {};
export function makeBits() { sw = createSwarm(ctx.scene, BIT, CAP, { shadow: false, mat: { emissive: 0x222222 } }); }

// 1つ 出す（c：色 s：大きさ life：秒 g：重さ・spin：向き〔手ごたえの 火花は 自分で わたす＝戦闘の 乱数を 使わない〕）
export function bit(x, y, z, vx, vy, vz, c, s = .14, life = .5, g = 14, spin) {
  const ry=spin ?? Math.random()*6;
  // 雷は先頭から終端まで一つの線として間引く。
  if (!g && !vx && !vy && !vz && y>.6 && y<1.2 && (c===0xfff6b0||c===0xffffff)) {
    if (life===.16) drawBolt=++bolts<=C.bolt[+budget.busy];
    if (!drawBolt) return;
  }
  if (count >= (budget.busy ? C.particles : CAP)) return;
  const b=L[count] ??= {};
  count++;
  b.x=x; b.y=y; b.z=z; b.vx=vx; b.vy=vy; b.vz=vz;
  b.c=c; b.s=s; b.life=life; b.t=0; b.g=g; b.ry=ry;
  b.rest=b.still=b.len=b.drop=0;   // 使い回すので、のこる かけらと すじの しるしを 消す
  return b;
}
// のこる かけら（hitFeel.js・scatter）：とんで 地面で 止まり、rest 秒 のこってから 小さく なって 消える。上限を こえたら ふつうの かけら
export function chip(x, y, z, vx, vy, vz, c, s, rest, spin) {
  if (rests >= F.restCap[+(ctx.lite || budget.busy)]) rest = 0;
  const b = bit(x, y, z, vx, vy, vz, c, s, rest ? rest + .7 : B.chipLife, 20, spin);
  if (b && rest) { b.rest = 1; rests++; }
}
// 当たった 所の すじ（hitFeel.js）：ry の 向きの 横（along なら 前）へ のびる 細い 箱。うごかない・まわらない
export function streak(x, y, z, ry, len, thick, life, c, along) {
  const b = bit(x, y, z, 0, 0, 0, c, thick, life, 0, ry);
  if (b) { b.len = len; b.along = along; }
}
// 片側が くずれた：そこに のこって いた かけらも 落ちる（roll.js）
export function fallChips(i) {
  for (let k = 0; k < count; k++) { const b = L[k]; if (b.rest && sideOf(b.x, b.z) === i) { b.rest = b.still = 0; b.drop = 1; b.life = b.t + .7; } }
}
// まとめて はじける
export function burst(x, y, z, c, n = 8, sp = 4, s = .14, life = .5) {
  const joint=budget.busy && lastBurst && (x-lastBurst.x)**2+(z-lastBurst.z)**2<C.spark**2;
  if (!joint) lastBurst={x,z};
  const limit=joint ? 0 : budget.busy ? C.burst : n;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = sp * (.4 + Math.random() * .8);
    const up=2+Math.random()*sp,size=s*(.6+Math.random()*.8),ttl=life*(.7+Math.random()*.6);
    if (i<limit) bit(x,y,z,Math.cos(a)*v,up,Math.sin(a)*v,c,size,ttl);
    else Math.random(); // 省略した箱の回転分も消費し、乱数の順序を保つ
  }
}
// 既存の箱のむれで、打撃方向へ扇状に散らす。味方の撃破は呼び出し側で省く。
export function scatter(e,kx,kz){
  if(chips>=B.chipBudget)return;
  const n=Math.min(B.chipBudget-chips,ctx.lite||budget.busy?B.lightChips:B.chips);
  const a=kx||kz?Math.atan2(kz,kx):Math.atan2(e.z-ctx.P.pos.z,e.x-ctx.P.pos.x);
  for(let i=0;i<n;i++){
    const dir=a+(i%2?1:-1)*(.24+.18*i), v=3+i%3;
    const color=i%2?e.pal.a:(e.pal.b??e.pal.a);
    // はじめの 何こかは 地面に のこる（data/feel.js の chipsKill・rest）
    if(i<F.chipsKill && TUNE.feelChip>0) chip(e.x,e.y+.45,e.z,v*Math.cos(dir),2+i%3,v*Math.sin(dir),color,.18+.055*(i%3),F.rest*TUNE.feelChip);
    else bit(e.x,e.y+.45,e.z,v*Math.cos(dir),2+i%3,v*Math.sin(dir),color,.18+.055*(i%3),B.chipLife,20);
  }
  chips+=n;
}
export function updBits(dt) {
  chips=0;lastBurst=null;bolts=0;drawBolt=true;rests=0;
  sw.begin();
  for (let i = count - 1; i >= 0; i--) {
    const b = L[i]; b.t += dt;
    if (b.t >= b.life) { L[i]=L[--count]; L[count]=b; continue; }
    pal.a = b.c;
    if (b.len) {   // すじ：さっと のびて 細く なる
      const u = b.t / b.life, n = b.len * Math.min(1, .35 + u * 2.6), w = b.s * (1 - u);
      sw.put(b.x, b.y, b.z, b.ry, b.along ? w : n, w, b.along ? n : w, pal, 1); continue;
    }
    if (b.still) {   // 地面に のこって いる：うごかさない
      rests++; const k = b.s * Math.min(1, (b.life - b.t) / F.fade);
      sw.put(b.x, k * .5, b.z, b.ry, k, k, k, pal); continue;
    }
    b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < .05 && b.g > 0 && !b.drop) {
      b.y = .05; b.vy *= -.3; b.vx *= .6; b.vz *= .6;
      if (b.rest && b.vy < 1.2) { if (walkAt(b.x, b.z)) { b.still = 1; b.s *= F.restSize; } else { b.rest = 0; b.drop = 1; b.life = b.t + .5; } }   // 島の 外なら そのまま 落ちる
    }
    if (b.rest) { rests++; sw.put(b.x, b.y, b.z, b.ry + b.t * 6, b.s, b.s, b.s, pal); continue; }
    const k = b.s * (1 - b.t / b.life);
    sw.put(b.x, b.y, b.z, b.ry + b.t * 6, k, k, k, pal);
  }
  sw.end();
}
export const clearBits = () => { count = 0; chips=0; rests=0; lastBurst=null;bolts=0;drawBolt=true; };
export const bitCount = () => count;
export const restCount = () => rests;
