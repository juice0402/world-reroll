// 命中の手応えは戦闘の時計・乱数・報酬から独立。操作は止めず、強打の絵だけ短く残す。
import { T } from '../engine/core.js';
import { ctx } from './state.js';
import { IMPACT as I, RHYTHM as H } from './data/tune.js';
import { sfx } from './sound.js';
import { feel, updFeel, clearFeel } from './hitFeel.js';
import { updNums, clearNums } from './dmgNum.js';

const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const quiet = () => ctx.lite || reduce?.matches;
const pool = [], point = new T.Vector3();
let heavy=false;
let badge, chain, last, finisher, wonAt, pitch, beat, wait, freeze, strike, kills;
export function clearImpact() {
  clearFeel(); clearNums();
  for (const fx of pool) fx.canvas.hidden = true;
  if (badge) badge.canvas.hidden = true;
  heavy=false;
  chain = pitch = beat = wait = freeze = strike = kills = 0;
  last = wonAt = -Infinity;
  finisher = '';
}
clearImpact();

// 小さな透過面だけを再利用。戦場の上、危険表示・操作・カードより下。
function surface(name,w,h) {
  const canvas = document.createElement('canvas');
  canvas.className = name;
  canvas.setAttribute('aria-hidden','true');
  const ratio = Math.min(devicePixelRatio || 1,2);
  canvas.width = w*ratio; canvas.height = h*ratio;
  canvas.style.cssText = 'position:absolute;pointer-events:none;left:0;top:0;width:'+w+'px;height:'+h+'px';
  ctx.stageEl.after(canvas);
  const c = canvas.getContext('2d');
  c.scale(ratio,ratio); c.translate(w/2,h/2);
  return {canvas,c};
}
function project(x,y,z) { return ctx.cam.project(point.set(x,y,z)); }
function slot(rank) {
  let low;
  for (const p of pool) {
    if (p.canvas.hidden) return p;
    if (!low || p.rank < low.rank || (p.rank === low.rank && p.start < low.start)) low = p;
  }
  if (pool.length < I.limit) {
    const p = surface('impact',I.size,I.size);
    pool.push(p); return p;
  }
  return low.rank <= rank ? low : null;
}

export function impact(e, o, crit, killed, dmg) {
  if (ctx.mode === 'battle') feel(e, o, crit, killed, dmg);   // 3D の 手ごたえ（止まり・火花・のこる かけら・数字）は hitFeel.js
  if (ctx.mode !== 'battle' || e.d.loot || ctx.P.down) return;
  const boss = killed && e.d.boss;
  if (killed) {
    chain = ctx.t-last <= I.window ? chain+1 : 1;
    last = ctx.t; kills++;
    if (boss) { finisher = e.d.name; wonAt = ctx.t; }
  }
  if (o.noHit && !killed) return;
  const y = e.y + (e.d.boss ? 1 : .52);
  const [x,z] = project(e.x,y,e.z);
  if (x<0 || x>ctx.cam.v.w || z<0 || z>ctx.cam.v.h) return;
  if(o.accent)heavy=true;
  const rank = boss ? 4 : o.accent || crit || o.origin === 'sp' ? 3 : killed ? 2 : 1;
  strike = Math.max(strike,rank);
  if (quiet()) return;
  const p = slot(rank);
  if (!p) return;
  p.cut = !o.proj && !o.summon && o.depth===0 && ctx.B.W.kind==='arc';
  p.rank = rank; p.x = e.x; p.z = e.z; p.y = y; p.start = ctx.t;
  const directed = o.kx || o.kz;
  p.angle = Math.atan2((directed ? o.kz || 0 : e.z-ctx.P.pos.z)*.7, directed ? o.kx || 0 : e.x-ctx.P.pos.x);
  p.tint = rank >= 3 ? '#ffbd45' : o.elem === 'ice' ? '#66eaff' : o.elem === 'poison' ? '#adff72' : killed ? '#ffd87a' : '#a0eaff';
  p.canvas.hidden = false;
}

function shard(c,x,y,w,h,color) {
  c.fillStyle = color;
  c.beginPath(); c.moveTo(x-w,y); c.lineTo(x,y-h);
  c.lineTo(x+w,y); c.lineTo(x,y+h); c.closePath(); c.fill();
}
function drawSpark(p) {
  const r = p.rank, c = p.c, half = I.size/2;
  const t = Math.min(1,(ctx.t-p.start)/I.life[r]);
  if (t>=1 || quiet()) { p.canvas.hidden = true; return; }
  const [x,y] = project(p.x,p.y,p.z);
  p.canvas.style.transform = 'translate('+Math.round(x-half)+'px,'+Math.round(y-half)+'px)';
  c.clearRect(-half,-half,I.size,I.size);
  c.save(); c.rotate(p.angle);
  const u = 1-(1-t)**3, length = I.radius[r];
  c.globalAlpha = 1-t*t;
  if(p.cut && t<.6){
    const size=Math.min(half*.85, length*(1.3+u));
    c.save(); c.rotate(-.72);
    c.fillStyle='#fffde6';
    c.beginPath(); c.moveTo(-size,2);
    c.quadraticCurveTo(0,-size*.48,size,0);
    c.quadraticCurveTo(0,-size*.12,-size,2); c.fill();
    c.restore();
  }
  if (r>=2) {
    c.strokeStyle = p.tint; c.lineWidth = (1-t)*r;
    for (let i=0;i<3;i++) {
      const a = i*2.094+u;
      c.beginPath(); c.arc(0,0,length*(.16+.78*u),a,a+1.6*(1-t)); c.stroke();
    }
  }
  c.save();
  for (let i=0;i<I.rays[r];i++) {
    c.rotate(2.4);
    const d = length*(.17+u*(.55+.12*(i%3)));
    shard(c,d,0,length*(1-t)*.23,1.2+r*.4,i%2 ? p.tint : '#fffceb');
  }
  c.restore();
  if (t<.55) {
    const k = 1-t/.55;
    c.rotate(-.45); shard(c,0,0,length*k,3*r*k,p.tint);
    shard(c,0,0,length*k,1.5*r*k,'white');
    c.rotate(1.57); shard(c,0,0,length*k*.56,2*r*k,'#fffef0');
  }
  c.restore();
}

function drawBadge() {
  const boss = ctx.t-wonAt < I.victory, age = ctx.t-(boss ? wonAt : last);
  const left = (boss ? I.victory : I.window)-age;
  if ((!boss && chain<I.steps[0]) || left<=0 || ctx.P.down) {
    if (badge) badge.canvas.hidden = true;
    return;
  }
  badge ||= surface('impactBadge',288,84);
  const {canvas,c} = badge, {w,h} = ctx.cam.v;
  canvas.hidden = false;
  const x = boss ? w/2 : w-Math.min(90,w*.23);
  canvas.style.transform = 'translate('+Math.round(x-144)+'px,'+Math.round(h*I.badgeY-42)+'px)';
  c.clearRect(-144,-42,288,84);
  c.save();
  c.globalAlpha = Math.min(1,left/.28);
  const k = quiet() ? 1 : 1+I.pop*Math.max(0,1-age/I.popTime)**2;
  c.scale(k,k);
  const half = boss ? 117 : 61;
  const gold = chain>=I.steps[1] || boss ? '#ffcb65' : '#ffe5a2';
  if (!boss) {   // 連続撃破：台・線・字は 数が 変わった ときだけ 描いて、毎こまは その 絵を はる（影つきの 字を 毎こま 書かない）
    c.drawImage(plate(gold),-144,-42,288,84);
    c.shadowColor = '#231629'; c.shadowBlur = 4;
    shard(c,-half*left/I.window,18,3,3,'white');
    shard(c,half*left/I.window,18,3,3,'white');
    c.restore(); return;
  }
  const g = c.createLinearGradient(-half,0,half,0);
  g.addColorStop(0,'#19182600'); g.addColorStop(.25,'#191826dc');
  g.addColorStop(.75,'#191826dc'); g.addColorStop(1,'#19182600');
  c.fillStyle = g; c.fillRect(-half,-16,half*2,34);
  shard(c,0,18,half,1,gold);
  shard(c,0,-16,half,1,gold);
  c.textAlign = 'center'; c.fillStyle = '#fff6df'; c.shadowColor = '#231629'; c.shadowBlur = 4;
  {
    const span = quiet() ? 1 : Math.min(1,age/.35);
    for (const side of [-1,1]) {
      shard(c,0,side*22,86*span,1,gold);
      shard(c,0,side*22,5,5,'#fff6df');
      for (let i=0;i<4;i++) {
        const dx = (69+i*15)*span;
        shard(c,dx,side*(32-i*3),3,2,gold);
        shard(c,-dx,side*(32-i*3),3,2,gold);
      }
    }
    c.font = '900 17px sans-serif'; c.fillText(finisher+'  撃破',0,7,192);
    for (const dx of [-1,1]) shard(c,dx*105,1,5,5,gold);
  }
  c.restore();
}
// 連続撃破の 札の うごかない 部分（台・金の 線・数字・「連続 撃破」）。数か 色が 変わった ときだけ 描き直す
let plateOf, plateKey;
function plate(gold) {
  const key = chain+gold;
  if (plateOf && plateKey === key) return plateOf.canvas;
  plateOf ||= (() => { const ratio = Math.min(devicePixelRatio || 1,2), canvas = document.createElement('canvas'); canvas.width = 288*ratio; canvas.height = 84*ratio; const c = canvas.getContext('2d'); c.scale(ratio,ratio); c.translate(144,42); return {canvas,c}; })();
  plateKey = key;
  const c = plateOf.c, half = 61;
  c.clearRect(-144,-42,288,84);
  const g = c.createLinearGradient(-half,0,half,0);
  g.addColorStop(0,'#19182600'); g.addColorStop(.25,'#191826dc');
  g.addColorStop(.75,'#191826dc'); g.addColorStop(1,'#19182600');
  c.shadowBlur = 0; c.fillStyle = g; c.fillRect(-half,-16,half*2,34);
  shard(c,0,18,half,1,gold);
  shard(c,0,-16,half,1,gold);
  c.textAlign = 'center'; c.shadowColor = '#231629'; c.shadowBlur = 4;
  c.font = 'italic 1000 38px sans-serif'; c.fillStyle = gold; c.fillText(chain,-18,11,48);
  c.font = '900 12px sans-serif'; c.fillStyle = '#fff9de';
  c.fillText('連続',22,-1); c.fillText('撃破',22,13);
  return plateOf.canvas;
}

// 同じこまの多段攻撃は最も強い1音に集約。連続撃破の節目だけ音程を上げる。
export function updateImpact(dt) {
  updFeel(dt); updNums(dt);
  beat -= dt; wait -= dt; freeze = Math.max(0,freeze-dt);
  if (kills) {
    const level = I.steps.filter(n => chain>=n).length;
    if (level && (level>pitch || chain-kills<I.steps[0])) sfx('streak'+level);
    pitch = level;
  }
  if (strike===4) sfx('finish');
  else if (strike===3 && beat<=0) { sfx('impact'); beat = I.beat; }
  if (quiet()) freeze = 0;
  else if (strike===4 || (wait<=0 && (strike===3 || (kills>=I.steps[0] && strike>0)))) {
    freeze = strike===4 ? I.stopBoss : heavy ? H.heavyStop : I.stop;
    wait = I.cooldown;
  }
  heavy=false;
  kills = strike = 0;
  for (const p of pool) if (!p.canvas.hidden) drawSpark(p);
  drawBadge();
}
export function holdPicture() { return freeze>0 && !quiet(); }
