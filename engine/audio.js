// ボクセルエンジン：音（BGM のループ・ジングル・効果音・コードの短い音）。Web Audio だけ
// ・BGM は AudioBufferSourceNode の loop（<audio loop> は つなぎ目で プツッとなるので 使わない）。曲の切りかえは ゆっくり クロスフェード
// ・スマホは さわるまで 鳴らせない → 最初の タッチで つくって resume（止まっていたら 次の タッチでも）
// ・うしろに回す（visibilitychange・pagehide）と 止めて、戻ると 再開
// ・音が 読めない・Web Audio が ない → 鳴らさないだけ（ゲームは 止めない）
// files：名前 → { f: index.html からの相対パス, loop: ループ1回の秒（BGM だけ）}
const MAXV = 12;          // 一度に 鳴らす 効果音の 数まで
const LAME_LEAD = 1105;   // mp3 の頭の すき間（サンプル）。ブラウザが はずさないときだけ よける

// lazy：はじめに ぜんぶ 読まない（曲が 多い ゲーム・warm と drop で 持つ 曲を しぼる）／get：url → ArrayBuffer の 取り方（なければ fetch）
export function createAudio({ files, on = true, lazy = false, get = null }) {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null, master, mBus, duck, sBus, enabled = !!on, vol = { m: .5, s: .8 };
  const buf = {}, wait = {}, last = {}, tracks = {};   // tracks：曲の名前 → { src, g, on }
  let want = null, fade = 3, voices = 0, jEnd = 0, jAt = -1e9, jName = '', loaded = false;

  function init() {
    if (ac || !AC) return ac;
    try {
      ac = new AC();
      master = ac.createGain(); master.gain.value = enabled ? 1 : 0; master.connect(ac.destination);
      mBus = ac.createGain(); mBus.gain.value = vol.m; mBus.connect(master);
      duck = ac.createGain(); duck.connect(mBus);   // ジングルの あいだ 曲を 小さく
      sBus = ac.createGain(); sBus.gain.value = vol.s; sBus.connect(master);
    } catch (e) { console.warn('音が つかえない：', e); ac = null; }
    return ac;
  }
  const ready = () => ac && enabled && ac.state === 'running';

  function load(name) {
    if (wait[name]) return wait[name];
    const it = files[name]; if (!it || !ac) return Promise.resolve(null);
    return (wait[name] = (get ? get(it.f) : fetch(it.f)
      .then(r => { if (!r.ok) throw new Error(r.status + ' ' + it.f); return r.arrayBuffer(); }))
      .then(a => new Promise((ok, ng) => { const p = ac.decodeAudioData(a, ok, ng); if (p && p.catch) p.catch(() => {}); }))   // Safari は 失敗を 2つの 道で 知らせる（片方を 受けないと エラーに 見える）
      .then(b => (buf[name] = b))
      .catch(e => { console.warn('音が 読めない：', name, (e && e.message) || e); return null; }));
  }
  function preload() {
    if (loaded) return; loaded = true;
    (want ? load(want) : Promise.resolve()).then(() => { if (!lazy) for (const k in files) load(k); });
  }

  // 最初の タッチ（と 止まっていたときの タッチ）で 鳴らせるようにする
  function unlock() {
    if (!enabled || document.hidden || !init()) return;
    if (ac.state !== 'running') ac.resume().catch(() => {});
    preload(); if (want) startMusic();
  }
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, unlock, { capture: true, passive: true });
  const pause = () => { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); };
  const wake = () => { if (ac && enabled && !document.hidden && ac.state !== 'running') ac.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : wake()));
  addEventListener('pagehide', pause); addEventListener('pageshow', wake);

  // BGM：流したい曲を きめる（毎こま 呼んでよい・同じ曲なら なにもしない）
  function music(name, sec = 3) {
    if (name === want) return; want = name; fade = sec;
    if (ac && enabled) startMusic();
  }
  function startMusic() {
    const name = want, now = ac.currentTime;
    for (const k in tracks) {
      const t = tracks[k]; if (k === name || !t.on) continue;
      t.on = false; t.g.gain.setTargetAtTime(0, now, fade / 4);   // setTarget は 前の動きを そのまま 引きつぐ（cancel しない）
      setTimeout(() => { if (!t.on) { try { t.src.stop(); } catch (e) { /* なにもしない */ } } }, fade * 1500);
    }
    load(name).then(b => {
      if (!b || want !== name || !ac) return;
      let t = tracks[name]; const now2 = ac.currentTime;
      if (!t) {
        const src = ac.createBufferSource(), g = ac.createGain(), L = files[name].loop;
        src.buffer = b; src.loop = true; g.gain.value = 0;
        if (L && b.duration > L + .0002) {   // mp3 の すき間が のこっているとき：頭の すき間を よけて ループ1回ぶんだけ（うしろに 数サンプル 余る ときも）
          const pad = b.duration - L, lead = pad >= LAME_LEAD / 44100 - .001 ? LAME_LEAD / 44100 : 0;
          src.loopStart = lead; src.loopEnd = lead + L;
        }
        src.connect(g); g.connect(duck); src.start(0, src.loopStart);
        t = tracks[name] = { src, g, on: false };
        src.onended = () => { if (tracks[name] === t) delete tracks[name]; src.disconnect(); g.disconnect(); };
      }
      if (!t.on) { t.on = true; t.g.gain.setTargetAtTime(1, now2, fade / 4); }
    });
  }

  // ジングル（ループしない 短い曲）：曲を 小さくして 鳴らす。ちがう ジングルが かさなったら 順番に
  function jingle(name, v = 1) {
    if (!ready()) return;
    const b = buf[name]; if (!b) { load(name); return; }
    const now = ac.currentTime, at = Math.max(now, jEnd), end = at + b.duration;
    if (at - now > 4 || (jEnd > now && jName === name)) return;   // 同じ ジングルは かさねない
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = b; g.gain.value = v; src.connect(g); g.connect(mBus);
    src.onended = () => { src.disconnect(); g.disconnect(); };
    duck.gain.setTargetAtTime(.2, Math.max(now, at - .1), .06); duck.gain.setTargetAtTime(1, end - .4, .5);
    src.start(at); jEnd = end; jName = name; jAt = performance.now();
  }
  const sinceJingle = () => (performance.now() - jAt) / 1000;

  // 効果音：gap 秒より 早い 同じ音・多すぎる音は 鳴らさない。rate：高さ（1＝そのまま）
  function play(name, { vol: v = 1, rate = 1, gap = .05, at = 0 } = {}) {
    if (!ready()) return false;
    const b = buf[name]; if (!b) { load(name); return false; }
    const now = ac.currentTime;
    if (now - (last[name] ?? -1e9) < gap || voices >= MAXV) return false;
    last[name] = now; voices++;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = b; src.playbackRate.value = rate; g.gain.value = v; src.connect(g); g.connect(sBus);
    src.onended = () => { voices--; src.disconnect(); g.disconnect(); };
    src.start(now + at); return true;
  }
  // コードの 短い音（ピッ など）：f の高さ（Hz）から f2 へ・d 秒・type は 波の形
  function tone(key, { f = 880, f2 = f, d = .06, type = 'sine' } = {}, v = .3, gap = .04) {
    if (!ready()) return false;
    const now = ac.currentTime;
    if (now - (last[key] ?? -1e9) < gap || voices >= MAXV) return false;
    last[key] = now; voices++;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, now + d);
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(v, now + .006); g.gain.exponentialRampToValueAtTime(.0001, now + d);
    o.connect(g); g.connect(sBus); o.onended = () => { voices--; o.disconnect(); g.disconnect(); };
    o.start(now); o.stop(now + d + .02); return true;
  }

  // オンオフ（BGM と 効果音 いっしょ）。オフの あいだは 止めておく（電池に やさしい）
  function setOn(v) {
    enabled = !!v;
    if (!enabled) {
      if (ac) { master.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => { if (!enabled) pause(); }, 300); }
      return;
    }
    if (!init()) return;
    master.gain.setTargetAtTime(1, ac.currentTime, .05);
    unlock();
  }
  // 大きさ（m：BGM・s：効果音 0〜1）
  function setVol(m, s) {
    vol = { m, s }; if (!ac) return;
    mBus.gain.setTargetAtTime(m, ac.currentTime, .1); sBus.gain.setTargetAtTime(s, ac.currentTime, .1);
  }
  // 持つ 曲を しぼる（lazy の とき）：warm＝先に 読む／drop＝鳴って いない 曲を 手放す（まだ 鳴って いれば false）／held＝いま 持って いる 名前
  const drop = name => { if (tracks[name]) return false; delete buf[name]; delete wait[name]; return true; };
  return { music, jingle, play, tone, setOn, setVol, sinceJingle, isOn: () => enabled, warm: load, drop, held: () => Object.keys(wait), live: () => !!ac, wanted: () => want };
}
