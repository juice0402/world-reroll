// 音：コードの 短い 音（名前 → 音の 形）と、曲の 入口（曲の 表は data/bgm.js・場面と 曲は bgm.js）
import { createAudio } from '../engine/audio.js';
import { BGM, BGM_FILES } from './data/bgm.js';
import { getBytes } from './bgmStore.js';
import { startBgm } from './bgm.js';

const A = createAudio({ files: BGM_FILES, on: true, lazy: true, get: getBytes });
// 設定を 音に うつす（曲と 効果音の 大きさ・どちらも 0 なら 止めて おく）
export function soundOpt(o) { const se = o.se ?? .8, m = o.bgm ?? BGM.vol; A.setOn(o.snd !== 0 && (se > 0 || m > 0)); A.setVol(m * BGM.gain, se); }
startBgm(A);
const S = {
  spit:[{f:320,f2:940,d:.085,type:'sine'},.09,.09],
  chimeCall:[{f:1046,f2:1568,d:.24,type:'sine'},.07,.2],
  honk:[{f:480,f2:290,d:.17,type:'triangle'},.11,.14],
  clack:[{f:380,f2:124,d:.075,type:'triangle'},.1,.1],
  impact: [{ f: 245, f2: 65, d: .14, type: 'triangle' }, .18, .12],
  finish: [{ f: 164, f2: 38, d: .44, type: 'triangle' }, .26, .32],
  streak1: [{ f: 659, f2: 784, d: .16, type: 'sine' }, .1, .15],
  streak2: [{ f: 784, f2: 988, d: .19, type: 'sine' }, .1, .15],
  streak3: [{ f: 988, f2: 1319, d: .22, type: 'sine' }, .1, .15],
  streak4: [{ f: 1319, f2: 1568, d: .27, type: 'sine' }, .1, .15],
  hit: [{ f: 520, f2: 300, d: .04, type: 'square' }, .05, .03],
  kill: [{ f: 700, f2: 1100, d: .05, type: 'triangle' }, .06, .03],
  pick: [{ f: 1300, f2: 1800, d: .04, type: 'sine' }, .05, .04],
  rare: [{ f: 880, f2: 1760, d: .3, type: 'triangle' }, .22, .2],
  hurt: [{ f: 220, f2: 110, d: .12, type: 'sawtooth' }, .12, .15],
  shot: [{ f: 460, f2: 380, d: .05, type: 'sine' }, .04, .08],
  swing: [{ f: 300, f2: 600, d: .05, type: 'triangle' }, .035, .05],
  warn: [{ f: 330, f2: 300, d: .14, type: 'square' }, .07, .2],
  rumble: [{ f: 90, f2: 40, d: .9, type: 'sawtooth' }, .18, .5],
  build: [{ f: 520, f2: 980, d: .08, type: 'triangle' }, .07, .06],
  crack: [{ f: 260 + Math.random() * 300, f2: 90, d: .05, type: 'square' }, .05, .03],
  boom: [{ f: 140, f2: 40, d: .5, type: 'square' }, .2, .3],
  ready: [{ f: 990, f2: 1320, d: .12, type: 'sine' }, .08, .3],
  pickCard: [{ f: 660, f2: 990, d: .07, type: 'triangle' }, .09, .05],
  boing: [{ f: 140, f2: 420, d: .22, type: 'triangle' }, .12, .12],
  tap: [{ f: 900, f2: 1150, d: .035, type: 'sine' }, .05, .02],
  back: [{ f: 700, f2: 460, d: .05, type: 'sine' }, .05, .02],
  charge: [{ f: 330, f2: 990, d: .2, type: 'triangle' }, .08, .06],
  guard: [{ f: 260, f2: 200, d: .07, type: 'square' }, .07, .08],
  stomp: [{ f: 120, f2: 70, d: .06, type: 'square' }, .05, .04],
  snap: [{ f: 1200, f2: 800, d: .03, type: 'square' }, .04, .02],
  whoosh: [{ f: 500, f2: 900, d: .1, type: 'sine' }, .04, .06],
  slam: [{ f: 110, f2: 45, d: .25, type: 'square' }, .13, .2],
  poof: [{ f: 900, f2: 1400, d: .05, type: 'sine' }, .035, .05],
  equip: [{ f: 520, f2: 1040, d: .09, type: 'triangle' }, .09, .05],
  c1: [{ f: 784, f2: 784, d: .12, type: 'triangle' }, .09, .01], c2: [{ f: 988, f2: 988, d: .12, type: 'triangle' }, .09, .01], c3: [{ f: 1319, f2: 1568, d: .28, type: 'triangle' }, .1, .01],
};
// 撃破音は同じ戦闘フレームで一声。多いほど低い余韻を足す。
let kills=0;
export function flushKills() {
  if (!kills) return;
  const [tone,v,gap]=S.kill;
  A.tone('kill',tone,v,gap);
  if (kills>=3) A.tone('kill-bass',{f:196,f2:64,d:.22,type:'triangle'},Math.min(.15,.065+.006*kills),.15);
  kills=0;
}
export function sfx(n) { if(n==='kill'){kills++;return;} const s = S[n]; if (!s) return; if (n === 'crack') s[0].f = 200 + Math.random() * 420; A.tone(n, s[0], s[1], s[2]); }
export const audio = A;
// 解放・取得の ちいさな ファンファーレ（3つの 音）
export function chime() { sfx('c1'); setTimeout(() => sfx('c2'), 90); setTimeout(() => sfx('c3'), 180); }

// 動きの節目で鳴らす。鎖の歯送り、重い噛み合わせと高い金属の余韻、軽い解錠。
const hardware = {
  draw:[[540,220,.14,.062,'triangle'],[2560,1880,.09,.027]],
  ratchet:[[710,375,.065,.066,'triangle'],[3211,2470,.1,.034],[1571,1380,.12,.052]],
  shut:[[219,57,.26,.23,'triangle'],[534,135,.08,.1,'square'],[1064,1017,.38,.11],[2673,2640,.26,.052],[3948,3904,.18,.025]],
  open:[[480,143,.115,.13,'triangle'],[1421,1522,.18,.08],[2532,2568,.32,.045],[3760,3720,.22,.03]],
};
export function lockSound(cue) {
  hardware[cue].forEach(([f,f2,d,v,type='sine'],i)=>A.tone('seal-'+cue+i,{f,f2,d,type},v,.1));
}
