// かけら（当たった・たおした・必殺技の 光る 箱）。むれ描き 1つ
import { budget } from './festivalBudget.js';
import { CLARITY as C } from './data/tune.js';
import { createSwarm } from '../engine/swarm.js';
import { BIT } from './data/models.js';
import { ctx } from './state.js';

const CAP = 900, L = [];
let sw = null, lastBurst=null, bolts=0;
let drawBolt=true;
const pal = {};
export function makeBits() { sw = createSwarm(ctx.scene, BIT, CAP, { shadow: false, mat: { emissive: 0x222222 } }); }

// 1つ 出す（c：色 s：大きさ life：秒 g：重さ）
export function bit(x, y, z, vx, vy, vz, c, s = .14, life = .5, g = 14) {
  const ry=Math.random()*6;
  // 雷は先頭から終端まで一つの線として間引く。
  if (!g && !vx && !vy && !vz && y>.6 && y<1.2 && (c===0xfff6b0||c===0xffffff)) {
    if (life===.16) drawBolt=++bolts<=C.bolt[+budget.busy];
    if (!drawBolt) return;
  }
  if (L.length >= (budget.busy ? C.particles : CAP)) return;
  L.push({ x, y, z, vx, vy, vz, c, s, life, t: 0, g, ry });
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
export function updBits(dt) {
  lastBurst=null;bolts=0;drawBolt=true;
  sw.begin();
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i]; b.t += dt;
    if (b.t >= b.life) { L[i] = L[L.length - 1]; L.pop(); continue; }
    b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < .05 && b.g > 0) { b.y = .05; b.vy *= -.3; b.vx *= .6; b.vz *= .6; }
    const k = b.s * (1 - b.t / b.life);
    pal.a = b.c; sw.put(b.x, b.y, b.z, b.ry + b.t * 6, k, k, k, pal);
  }
  sw.end();
}
export const clearBits = () => { L.length = 0; lastBurst=null;bolts=0;drawBolt=true; };
export const bitCount = () => L.length;
