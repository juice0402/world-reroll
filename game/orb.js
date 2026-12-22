// スティックの 玉：すきとおった 白い ガラスの 玉（上は うすい 白・下は 真珠の 白・あいだに 虹色の 光の 波・全体に うすい 虹の 膜）。ふちは 線なし・まわりへ ぼやけて とける
// こさは TUNE.orbA（12/15 しょーくん「透明度もっと上げて」「白基調で虹っぽく」）
// 押している 向きに 光の 波が よって うねる（たおすほど 大きく 速く・玉も 少し そちらへ）。キャンバス 1まい
import { WALK_VIEW as V } from './data/tune.js';
let paintT=0, last, ratio=0, radius=0, resting=false, opacity;
let shine, reflection, fade, inner;
const rainbow=[['#ff7896bf',-.075],['#ffaa5abf',-.05],['#ffe26ebf',-.025],
  ['#82e696bf',.025],['#6eb4ffbf',.05],['#b48cffbf',.075]];
let cv = null, g = null, size = 0, ang = Math.PI / 2, off = .12, amp = .05, ph = 0, lx = 0, ly = 0, glow = 0;
const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

export function mountOrb(el) { size=0; last=opacity=undefined; resting=false; cv = document.createElement('canvas'); cv.className = 'orb'; el.appendChild(cv); g = cv.getContext('2d'); }

// st：stick.state()（on・x・y〔-1〜1〕・k たおした 強さ）・R：玉の 半径（点）
export function drawOrb(dt, st, R, A = .55) {
  if (!g) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), S = Math.ceil(R * 2 + 28);
  const resize=S!==size || dpr!==ratio;
  if (resize) { size = S; ratio = dpr; cv.width = cv.height = S * dpr; cv.style.width = cv.style.height = S + 'px'; cv.style.margin = `${-S / 2}px 0 0 ${-S / 2}px`; }
  if (opacity!==A) { cv.style.opacity=A; opacity=A; }
  const fresh=resize || R!==radius;
  if (!fresh && !st.on && resting) return;
  if (fresh) {
    radius=R;
    const r=R*.45;
    // 玉の座標系で固定の光と縁。大きさが変わるときだけ作る。
    const light=(x,y,w,a)=>{
      const gr=g.createRadialGradient(r*x,r*y,0,r*x,r*y,r*w);
      gr.addColorStop(0,a); gr.addColorStop(1,'rgba(255,255,255,0)'); return gr;
    };
    shine=light(-.34,-.46,.55,'rgba(255,255,255,.32)');
    reflection=light(0,.62,.6,'rgba(255,255,255,.26)');
    inner=g.createRadialGradient(0,0,0,0,0,r);
    inner.addColorStop(0,'rgb(220,238,255)'); inner.addColorStop(1,'rgba(220,238,255,0)');
    fade=g.createRadialGradient(0,0,0,0,0,r);
    fade.addColorStop(0,'#000'); fade.addColorStop(.62,'#000000f2');
    fade.addColorStop(.86,'#00000080'); fade.addColorStop(1,'#00000000');
  }
  const k = st.on ? st.k : 0, f = q => Math.min(1, dt * q);
  ang = turn(ang, st.on && k > .05 ? Math.atan2(st.y, st.x) : Math.PI / 2, f(9));
  off += ((st.on ? .1 + .4 * k : .12) - off) * f(6); amp += (.05 + .14 * k - amp) * f(6); glow += ((st.on ? .4 + .6 * k : 0) - glow) * f(8);
  ph += dt * (1.1 + 6 * k);
  lx += ((st.on ? st.x * R * .58 : 0) - lx) * f(10); ly += ((st.on ? st.y * R * .58 : 0) - ly) * f(10);
  // 入力・追従は毎こま。押し始め・方向の変更・指を離した時はその場で描き、
  // 同じ向きの間だけガラスの波の再描画を減らす。
  paintT+=dt;
  // 指を離した直後は戻りきるまで描く。待機中は最終の絵を保持。
  const settled=!st.on && Math.abs(lx)+Math.abs(ly)<.1 && glow<.02 &&
    Math.abs(Math.cos(ang))<.01 && Math.sin(ang)>0 && Math.abs(off-.12)<.001;
  const changed=fresh || settled || !last || last.on!==st.on || last.x!==st.x || last.y!==st.y;
  if (!changed && paintT < 1/V.orbHz) return;
  paintT=changed ? 0 : paintT % (1/V.orbHz);
  last=st; resting=settled;
  if(settled){ lx=ly=glow=0; ang=Math.PI/2; off=.12; amp=.05; }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S, S); g.translate(S / 2, S / 2);
  // 外周は 固定。内側の 真珠だけが 指を 追う
  g.save();
  g.lineCap = 'round';
  const arc = (r, a, b, w, color) => {
    g.beginPath(); g.arc(0, 0, r, a, b); g.lineWidth = w; g.strokeStyle = color; g.stroke();
  };
  arc(R, 0, 2 * Math.PI, 3, '#33283075');
  g.fillStyle = '#38323c4a'; g.fill();
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    arc(R, .09, Math.PI / 2 - .09, 1.6, '#ffedbfcf');
    g.save(); g.translate(R - 3, 0); g.rotate(Math.PI / 4);
    g.fillStyle = '#fff1ce'; g.fillRect(-3, -3, 6, 6); g.restore();
  }
  if (k > .05) {
    g.rotate(Math.atan2(st.y, st.x));
    arc(R, -.42, .42, 5, '#ffdb86');
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(R + 12, 0); g.lineTo(R + 5, -7); g.lineTo(R + 5, 7); g.fill();
  }
  g.restore();
  g.translate(lx, ly); R *= .45;
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.clip();
  // 中身：銀色の 側を 指の 向きへ（ふだんは 下）
  g.save(); g.rotate(ang - Math.PI / 2);
  const wave = x => R * off + R * amp * Math.sin(x / R * 3.1 + ph) + R * amp * .55 * Math.sin(x / R * 5.3 - ph * 1.4);
  const edge = () => { for (let x = R + 2; x >= -R - 2; x -= 3) g.lineTo(x, wave(x)); };
  let gr = g.createLinearGradient(0, -R, 0, R * off); gr.addColorStop(0, 'rgba(255,255,255,.34)'); gr.addColorStop(1, 'rgba(236,244,255,.2)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-R - 2, -R - 2); g.lineTo(R + 2, -R - 2); edge(); g.closePath(); g.fill();
  gr = g.createLinearGradient(0, R * off, 0, R); gr.addColorStop(0, 'rgba(255,255,255,.62)'); gr.addColorStop(1, 'rgba(226,234,248,.7)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(-R - 2, R + 2); g.lineTo(R + 2, R + 2); edge(); g.closePath(); g.fill();
  // 虹色の 光の 波（白い 光 → 赤み と 青み を 上下に ずらす → まん中は 白）
  // 同じ曲線を8回計算せず、光と虹の各色で共有する。白い縁はぼかしの代わりに薄い太線。
  const path=new Path2D();
  path.moveTo(-R-2,wave(-R-2));
  for(let x=-R-2+3;x<=R+2;x+=3) path.lineTo(x,wave(x));
  g.lineCap='round'; g.lineJoin='round';
  g.strokeStyle='#ffffff40'; g.lineWidth=R*(.18+.06*k); g.stroke(path);
  g.strokeStyle='#ffffff80'; g.lineWidth=R*(.08+.05*k); g.stroke(path);
  g.lineWidth=R*.045;
  for(const [color,dy] of rainbow){
    g.translate(0,R*dy); g.strokeStyle=color; g.stroke(path); g.translate(0,-R*dy);
  }
  g.lineWidth=R*.02; g.strokeStyle='#fffffff2'; g.stroke(path);
  g.restore();
  // うすい 虹の 膜（ゆっくり 回る）
  if (g.createConicGradient) { gr = g.createConicGradient(ph * .15, 0, 0); ['255,150,180', '255,220,140', '150,235,170', '130,200,255', '190,160,255', '255,150,180'].forEach((c, i) => gr.addColorStop(i / 5, `rgba(${c},.22)`)); g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2); }
  // ガラスの つや（回さない）：左上の 光・下の 照りかえし
  g.fillStyle=shine; g.fillRect(-R,-R,R*2,R*2);
  g.fillStyle=reflection; g.fillRect(-R,-R,R*2,R*2);
  // 押している ときは 中が ほのかに 明るく
  if (glow > .02) {
    g.globalAlpha=.22*glow; g.fillStyle=inner; g.fillRect(-R,-R,R*2,R*2);
  }
  g.restore();
  // ふちを ぼかす：まん中は そのまま・外へ なめらかに 消える（線は 描かない）
  g.save(); g.beginPath(); g.arc(0, 0, R + 1, 0, Math.PI * 2); g.clip();
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle=fade; g.fillRect(-R - 2, -R - 2, R * 2 + 4, R * 2 + 4);
  g.restore();
  arc(R * .91, 0, Math.PI * 2, 4, '#44334288');
  arc(R * .91, 0, Math.PI * 2, 2, '#ffebbc');
  arc(R * .73, 3.7, 4.7, 3, '#ffffff');
}
