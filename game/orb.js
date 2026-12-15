// スティックの 玉：すきとおった ガラスの 玉（上は くらい 灰・下は 銀色・あいだに 虹色の 光の 波）。ふちは 線なし・まわりへ ぼやけて とける
// 押している 向きに 光の 波が よって うねる（たおすほど 大きく 速く・玉も 少し そちらへ）。キャンバス 1まい（毎こま 描く）
let cv = null, g = null, size = 0, ang = Math.PI / 2, off = .12, amp = .05, ph = 0, lx = 0, ly = 0, glow = 0;
const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

export function mountOrb(el) { cv = document.createElement('canvas'); cv.className = 'orb'; el.appendChild(cv); g = cv.getContext('2d'); }

// st：stick.state()（on・x・y〔-1〜1〕・k たおした 強さ）・R：玉の 半径（点）
export function drawOrb(dt, st, R) {
  if (!g) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), S = Math.ceil(R * 2 + 28);
  if (S !== size) { size = S; cv.width = cv.height = S * dpr; cv.style.width = cv.style.height = S + 'px'; cv.style.margin = `${-S / 2}px 0 0 ${-S / 2}px`; }
  const k = st.on ? st.k : 0, f = q => Math.min(1, dt * q);
  ang = turn(ang, st.on && k > .05 ? Math.atan2(st.y, st.x) : Math.PI / 2, f(9));
  off += ((st.on ? .1 + .4 * k : .12) - off) * f(6); amp += (.05 + .14 * k - amp) * f(6); glow += ((st.on ? .4 + .6 * k : 0) - glow) * f(8);
  ph += dt * (1.1 + 6 * k);
  lx += ((st.on ? st.x * k * R * .1 : 0) - lx) * f(10); ly += ((st.on ? st.y * k * R * .1 : 0) - ly) * f(10);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S, S); g.translate(S / 2 + lx, S / 2 + ly);
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.clip();
  // 中身：銀色の 側を 指の 向きへ（ふだんは 下）
  g.save(); g.rotate(ang - Math.PI / 2);
  const wave = x => R * off + R * amp * Math.sin(x / R * 3.1 + ph) + R * amp * .55 * Math.sin(x / R * 5.3 - ph * 1.4);
  const edge = () => { for (let x = R + 2; x >= -R - 2; x -= 3) g.lineTo(x, wave(x)); };
  let gr = g.createLinearGradient(0, -R, 0, R * off); gr.addColorStop(0, 'rgba(24,26,32,.62)'); gr.addColorStop(1, 'rgba(78,82,92,.4)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-R - 2, -R - 2); g.lineTo(R + 2, -R - 2); edge(); g.closePath(); g.fill();
  gr = g.createLinearGradient(0, R * off, 0, R); gr.addColorStop(0, 'rgba(238,241,246,.46)'); gr.addColorStop(1, 'rgba(170,176,188,.56)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-R - 2, R + 2); g.lineTo(R + 2, R + 2); edge(); g.closePath(); g.fill();
  // 虹色の 光の 波（白い 光 → 赤み と 青み を 上下に ずらす → まん中は 白）
  const line = dy => { g.beginPath(); for (let x = -R - 2; x <= R + 2; x += 3) { const y = wave(x) + dy; x === -R - 2 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.save(); g.shadowColor = 'rgba(255,255,255,.95)'; g.shadowBlur = 10 + 8 * k; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = R * (.08 + .05 * k); line(0); g.restore();
  g.lineWidth = R * .04; g.strokeStyle = 'rgba(255,132,96,.6)'; line(-R * .035); g.strokeStyle = 'rgba(255,222,140,.55)'; line(-R * .012);
  g.strokeStyle = 'rgba(96,176,255,.6)'; line(R * .035); g.strokeStyle = 'rgba(150,240,220,.45)'; line(R * .055);
  g.lineWidth = R * .02; g.strokeStyle = 'rgba(255,255,255,.95)'; line(0);
  g.restore();
  // ガラスの つや（回さない）：左上の 光・下の 照りかえし
  gr = g.createRadialGradient(-R * .34, -R * .46, 0, -R * .34, -R * .46, R * .55); gr.addColorStop(0, 'rgba(255,255,255,.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2);
  gr = g.createRadialGradient(0, R * .62, 0, 0, R * .62, R * .6); gr.addColorStop(0, 'rgba(255,255,255,.26)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2);
  // 押している ときは 中が ほのかに 明るく
  if (glow > .02) { gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, `rgba(220,238,255,${(.22 * glow).toFixed(2)})`); gr.addColorStop(1, 'rgba(220,238,255,0)'); g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2); }
  g.restore();
  // ふちを ぼかす：まん中は そのまま・外へ なめらかに 消える（線は 描かない）
  g.globalCompositeOperation = 'destination-in';
  gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.62, 'rgba(0,0,0,.95)'); gr.addColorStop(.86, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(-R - 2, -R - 2, R * 2 + 4, R * 2 + 4);
  g.globalCompositeOperation = 'source-over';
}
