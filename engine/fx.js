// ボクセルエンジン：演出（かけら・湯気・ハート・雪しぶき・浮かぶ文字・お知らせ・タップの印）
import { T, bx, BOX } from './core.js';

export function createFx({ getWorld, rnd, fxEl, toastEl, camApi, onToast }) {   // onToast(文)：お知らせが 出たとき（音など）
  const F = { parts: [], floats: [], marker: null, sel: null, time: 0 };
  // うすく光る材料（重ねると明るくなる・うしろを消さない）
  const glowMat = new T.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: .3, blending: T.AdditiveBlending, depthWrite: false });
  const markMat = glowMat.clone(), plateMat = glowMat.clone();
  const W = () => getWorld();
  const part = (m, vx, vy, vz, life, g, spin) => F.parts.push({ m, vx, vy, vz, life, g, spin, base: m.scale.clone() });
  F.part = part;

  F.chips = (pos, c, n, sp) => {
    for (let i = 0; i < n; i++) {
      const m = bx(W(), .07 + rnd() * .06, .07, .07, pos.x + (rnd() - .5) * .4, .45 + rnd() * .3, pos.z + (rnd() - .5) * .4, c);
      part(m, (rnd() - .5) * sp * 2, 1.4 + rnd() * sp * 2, (rnd() - .5) * sp * 2 + .3, .55 + rnd() * .3, 9);
    }
  };
  F.steam = (x, y, z) => {
    const m = bx(W(), .12, .12, .12, x + (rnd() - .5) * .15, y, z, 0xffffff, { transparent: true, opacity: .8 });
    part(m, (rnd() - .5) * .2, .7, 0, 1.1, 0);
  };
  F.hearts = pos => {
    for (let i = 0; i < 5; i++) {
      const m = bx(W(), .1, .1, .1, pos.x + (rnd() - .5) * .4, .6, pos.z + (rnd() - .5) * .3, i % 2 ? 0xff9fb2 : 0xe84a3f);
      part(m, (rnd() - .5) * .4, .9 + rnd() * .5, 0, 1, -.6);
    }
  };
  F.spray = (pos, ang) => {
    const m = bx(W(), .09, .09, .09, pos.x - Math.sin(ang) * .35 + (rnd() - .5) * .2, .08, pos.z - Math.cos(ang) * .35 + (rnd() - .5) * .2, 0xffffff);
    part(m, (rnd() - .5) * 1.2, 1 + rnd(), (rnd() - .5) * 1.2, .4, 7);
  };

  // 浮かぶ文字（cls：big・warn・zz）。ふつうと big は、体から ポロっと とび出す（上へ はやく → ゆっくり・少し横へ）
  F.float = (text, pos, h, cls) => {
    const d = document.createElement('div'), s = document.createElement('span');
    d.className = 'fl' + (cls ? ' ' + cls : ''); s.textContent = text; d.appendChild(s); fxEl.appendChild(d);
    if (cls === 'sfx') return arcOut(d, pos, h);   // ぽいっ・すーっ など（擬音）は 山なり
    const pop = !cls || cls === 'big';
    F.floats.push({ d, p: new T.Vector3(pos.x, h || 1, pos.z), life: cls === 'warn' ? 1.8 : 1.2, vy: pop ? 2.4 : .7, vx: pop ? (rnd() - .5) * .9 : 0, pop, w: d.offsetWidth, h: d.offsetHeight, off: true });
    d.style.display = 'none';   // 大きさを はかったら、場所が きまる まで かくす（左上に 一瞬 出ない）
  };

  // 山なり（12/14 しょーくん「キャラから 飛び出て 山なりに 落ちる・セリフとは 区別」→「ぶっ飛びすぎ・キラって感じで キャラから 少し 出て」）
  // 体から ちょこんと 出て 少しだけ 山なりに 下がり、ちぢんで 消える（ほんの 少し かたむく）
  function arcOut(d, pos, h, o = {}) {
    const side = rnd() < .5 ? -1 : 1;
    F.floats.push({ d, p: new T.Vector3(pos.x + (o.dx || 0), h || 1.2, pos.z), life: o.life || .8, vy: 1.3 + rnd() * .3, vx: side * (.25 + rnd() * .2), arc: true, rot: 0, spin: side * (10 + rnd() * 15), w: d.offsetWidth, h: d.offsetHeight, off: true });
    d.style.display = 'none';
  }
  // しぐさの 絵（♪・キラッ・あせ など）。html は 小さな SVG。o：{ h 高さ, life 秒, dx 横に ずらす, arc 山なり（ないときは その場で ぱっと＝vy・vx）}
  F.emote = (html, pos, o = {}) => {
    const d = document.createElement('div'), s = document.createElement('span');
    d.className = 'fl emo'; s.innerHTML = html; d.appendChild(s); fxEl.appendChild(d);
    if (o.arc) return arcOut(d, pos, o.h, o);
    F.floats.push({ d, p: new T.Vector3(pos.x + (o.dx || 0), o.h || 1.2, pos.z), life: o.life || 1.2, vy: o.vy ?? 0, vx: o.vx ?? 0, w: d.offsetWidth, h: d.offsetHeight, off: true });
    d.style.display = 'none';
  };

  // タップした所に、光の四角がふわっと広がる
  F.mark = (X, Z) => {
    if (F.marker) F.marker.m.parent?.remove(F.marker.m);
    const m = new T.Mesh(BOX, markMat); m.position.set(X, .04, Z); W().add(m);
    F.marker = { m, life: .5 };
  };

  // えらんでいる物をうすく光らせる（下の四角＋ shell の高さぶんの箱。shell 0 は四角だけ・w は 四角の 大きさ・a は 四角の 明るさの 倍）
  F.select = (X, Z, shell, w = .98, a = 1) => {
    if (!F.sel || F.sel.parent !== W()) {
      F.sel?.parent?.remove(F.sel); F.sel = new T.Group();
      const plate = new T.Mesh(BOX, plateMat); plate.name = 'plate'; plate.position.y = .03; F.sel.add(plate);
      const box = new T.Mesh(BOX, glowMat); box.name = 'shell'; F.sel.add(box); W().add(F.sel);
    }
    F.sel.visible = true; F.sel.position.set(X, 0, Z);
    F.sel.getObjectByName('plate').scale.set(w, .03, w); F.selA = a;
    const sh = F.sel.getObjectByName('shell'); sh.visible = !!shell;
    if (shell) { sh.scale.set(.96, shell, .96); sh.position.y = shell / 2; }
  };
  F.unselect = () => { if (F.sel) F.sel.visible = false; };

  F.update = dt => {
    for (let i = F.parts.length - 1; i >= 0; i--) {
      const p = F.parts[i]; p.life -= dt;
      if (p.life <= 0) { p.m.parent?.remove(p.m); F.parts.splice(i, 1); continue; }
      p.vy -= p.g * dt; const m = p.m.position;
      m.x += p.vx * dt; m.y += p.vy * dt; m.z += p.vz * dt;
      if (p.spin) p.m.rotation.z += p.spin * dt;
      if (m.y < .04 && p.g > 0) { m.y = .04; p.vy *= -.3; p.vx *= .6; p.vz *= .6; }
      p.m.scale.copy(p.base).multiplyScalar(Math.max(.01, Math.min(1, p.life / .3)));
    }
    const VW = fxEl.clientWidth, VH = fxEl.clientHeight;   // 文字が 画面から はみ出さない（Codex の報告 art-irai#819 の 2）
    for (let i = F.floats.length - 1; i >= 0; i--) {
      const f = F.floats[i]; f.life -= dt;
      if (f.life <= 0) { f.d.remove(); F.floats.splice(i, 1); continue; }
      f.p.y += dt * f.vy; f.p.x += dt * f.vx;
      if (f.arc) { f.vy -= dt * 5; f.rot += f.spin * dt; }   // 少しだけ 山なりに
      else if (f.pop) { f.vy = Math.max(.15, f.vy - dt * 5.5); f.vx *= Math.max(0, 1 - dt * 3); }
      let [x, y] = camApi.project(f.p);
      if (VW > 0) {   // 出す所が 画面の外なら 出さない（はしに 寄せると かさなる）・はしに 近ければ 中に おさめる
        const off = x < 0 || x > VW || y < 0 || y > VH; if (off !== !!f.off) { f.off = off; f.d.style.display = off ? 'none' : ''; }
        x = Math.min(Math.max(x, f.w / 2 + 4), VW - f.w / 2 - 4); y = Math.min(Math.max(y, f.h + 4), VH - 4);
      }
      f.sx = x; f.sy = y;
    }
    // かさならない（12/15 しょーくん「なかまの セリフが 被ってる」）：古い 文字は そのまま・新しい 文字は かさなる 分だけ 上へ（下へは もどらない）
    const put = [];
    for (const f of F.floats) {
      if (f.off) continue;
      let oy = 0;
      for (let k = 0; k < 6; k++) {
        let moved = false;
        for (const g of put) if (Math.abs(f.sx - g.x) < (f.w + g.w) / 2 && f.sy - oy - f.h < g.b && f.sy - oy > g.t) { oy = f.sy - g.t + 2; moved = true; }
        if (!moved) break;
      }
      f.oy = f.oy == null ? oy : oy > f.oy ? f.oy + (oy - f.oy) * Math.min(1, dt * 14) : f.oy;
      const y = f.sy - f.oy; put.push({ x: f.sx, w: f.w, b: y, t: y - f.h });
      f.d.style.transform = `translate(${f.sx}px,${y}px) translate(-50%,-100%)` + (f.arc ? ` rotate(${f.rot.toFixed(1)}deg) scale(${Math.min(1, f.life / .25).toFixed(2)})` : '');   // 山なりは さいごに ちぢんで 消える
      f.d.style.opacity = Math.min(1, f.life / .35);
    }
    if (F.marker) {
      const mk = F.marker; mk.life -= dt; const k = 1 - mk.life / .5, s = .9 + k * .6;
      mk.m.scale.set(s, .03, s); markMat.opacity = .7 * (1 - k);
      if (mk.life <= 0) { mk.m.parent?.remove(mk.m); F.marker = null; }
    }
    F.time += dt; glowMat.opacity = .16 + .12 * (.5 + .5 * Math.sin(F.time * 5)); plateMat.opacity = Math.min(1, glowMat.opacity * (F.selA || 1));
  };

  F.clear = () => { F.parts.length = 0; F.floats.forEach(f => f.d.remove()); F.floats.length = 0; F.marker = null; F.sel = null; };

  // お知らせ（順番に1つずつ）
  const tq = []; let busy = false;
  const next = () => {
    if (!tq.length) { busy = false; return; }
    busy = true; toastEl.textContent = tq.shift(); toastEl.classList.add('on'); try { onToast?.(toastEl.textContent); } catch (e) { /* なにもしない */ }
    setTimeout(() => { toastEl.classList.remove('on'); setTimeout(next, 300); }, 2300);
  };
  // 同じ知らせは かさねない・まつのは 4つまで（古い物から すてる）
  F.toast = s => { if (tq.includes(s) || (busy && toastEl.textContent === s && !tq.length)) return; if (tq.length >= 4) tq.shift(); tq.push(s); if (!busy) next(); };
  F.toastClear = () => { tq.length = 0; };
  return F;
}
