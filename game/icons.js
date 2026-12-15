// アイコン：10×10 の ドット絵を コードで（装備・スキル・必殺技・カスタム・ツリー）。画像の URL を 作って おぼえる
// 1文字が 1点：. すけ・ほかは PAL の 色（c は そのアイコンの 色 tint）
const PAL = { W: 0xe8ecef, w: 0xb9c0c6, G: 0xe2bf6a, g: 0xa8862e, B: 0x7a5638, b: 0x4a3322, K: 0x2b2f36, R: 0xd8644a, Y: 0xffe28a, L: 0x9fe4ff, P: 0xf1efe8, O: 0xe39a3a };
const PIX = {
  sword: ['........WW', '.......WWw', '......WWw.', '.....WWw..', '.G..WWw...', '..GWWw....', '...GG.....', '..BgG.....', '.B..G.....', 'b.........'],
  greatsword: ['.......YGG', '......YGGg', '.....YGGg.', '....YGGg..', '.G.YGGg...', '..GGGg....', '...GG.....', '..BgG.....', '.B..G.....', 'b.........'],
  staff: ['.......LL.', '......LccL', '......LccL', '.....G.LL.', '....B.....', '...B......', '..B.......', '.B........', 'B.........', '..........'],
  bow: ['...BB.....', '..B..P....', '.B....P...', '.B.....P..', 'B......P..', 'B......P..', '.B.....P..', '.B....P...', '..B..P....', '...BB.....'],
  shield: ['..GGGGGG..', '.GccccccG.', 'GcccWWcccG', 'GccWccWccG', 'GcccWWcccG', 'GccccccccG', '.GccccccG.', '..GccccG..', '...GccG...', '....GG....'],
  armor: ['..c....c..', '.ccc..ccc.', 'cccccccccc', 'cc.cccc.cc', '...cccc...', '...cGGc...', '...cccc...', '...cccc...', '...c..c...', '..........'],
  gem: ['...GGG....', '..G...G...', '...GGG....', '...cWc....', '..cWccc...', '.cWccccc..', '.ccccccc..', '..ccccc...', '...ccc....', '....c.....'],
  ring: ['....cc....', '...cWcc...', '....cc....', '..GGGGGG..', '.GG....GG.', 'GG......GG', 'G........G', 'GG......GG', '.GG....GG.', '..GGGGGG..'],
  heart: ['..........', '.cc...cc..', 'cWcc.cccc.', 'cWccccccc.', 'ccccccccc.', '.ccccccc..', '..ccccc...', '...ccc....', '....c.....', '..........'],
  bell: ['....GG....', '...GYYG...', '..GYYYYG..', '..GYYYYG..', '..GYYYYG..', '.GYYYYYYG.', 'GGGGGGGGGG', '....gg....', '..........', '..........'],
  feather: ['.......cc.', '......cWc.', '.....cWc..', '....cWc...', '...cWc....', '..cWc.....', '..Wc......', '.W........', 'W.........', '..........'],
  fang: ['..........', 'PPPPPPPPP.', '.PPccPPP..', '..PccPP...', '..Pcc.P...', '..Pc...P..', '..P.....P.', '..........', '..........', '..........'],
  wave: ['..........', '....cc....', '..cc..cc..', '.c......c.', 'c..cccc..c', 'c.c....c.c', '..c.WW.c..', '....WW....', '..........', '..........'],
  foot: ['..........', '.cc....cc.', 'cccc..cccc', 'cccc..cccc', '.cc....cc.', '..........', '.c.c..c.c.', '..........', '..........', '..........'],
  flake: ['....c.....', '..c.c.c...', '...ccc....', 'cc.cWc.cc.', '...ccc....', '..c.c.c...', '....c.....', '..........', '..........', '..........'],
  drop: ['....c.....', '....c.....', '...ccc....', '..ccccc...', '.ccWcccc..', '.cWccccc..', '.ccccccc..', '..ccccc...', '...ccc....', '..........'],
  bubble: ['...cccc...', '..c....c..', '.c.WW...c.', 'c.W......c', 'c........c', 'c........c', '.c......c.', '..c....c..', '...cccc...', '..........'],
  plus: ['..........', '...cccc...', '...cWWc...', '.cccWWccc.', '.cWWWWWWc.', '.cWWWWWWc.', '.cccWWccc.', '...cWWc...', '...cccc...', '..........'],
  penguin: ['...KKKK...', '..KKKKKK..', '..KPKKPK..', '..KKOOKK..', '.KKPPPPKK.', '.KPPPPPPK.', '.KPPPPPPK.', '..KPPPPK..', '..O....O..', '..........'],
  boom: ['....Y.....', '.Y..Y..Y..', '..YYcYY...', '..YcccY...', 'YYcccccYY.', '..YcccY...', '..YYcYY...', '.Y..Y..Y..', '....Y.....', '..........'],
  wind: ['..........', 'cccccc....', '......c...', '.cccccc...', '..........', 'ccccccccc.', '........c.', '..cccccc..', '..........', '..........'],
  spiral: ['..cccccc..', '.c......c.', 'c..cccc..c', 'c.c....c.c', 'c.c.cc.c.c', 'c.c..c..c.', 'c..cc...c.', '.c......c.', '..cccccc..', '..........'],
  star: ['....c.....', '....c.....', '...ccc....', 'ccccWcccc.', '..cWWWc...', '...ccc....', '..cc.cc...', '.c.....c..', '..........', '..........'],
  diamond: ['....c.....', '...cWc....', '..cWccc...', '.cWccccc..', 'cccccccc..', '.cccccc...', '..cccc....', '...cc.....', '..........', '..........'],
  mountain: ['..........', '....W.....', '...WWc....', '..WcccW...', '.cccccc...', 'cccccccc..', '..........', '..........', '..........', '..........'],
};
const ICON_OF = {
  ironSword: ['sword'], amberBlade: ['greatsword'], oakStaff: ['staff', 0x7fd0ff], shortBow: ['bow'], roundShield: ['shield', 0x8f6a44],
  cloth: ['armor', 0x8a3b32], ironMail: ['armor', 0x9aa3ac], mageRobe: ['armor', 0x4a5c9e], furCoat: ['armor', 0xd9cbb0],
  luckyCharm: ['gem', 0x9fe4ff], featherPin: ['feather', 0xf1efe8], heartLocket: ['heart', 0xd8644a], bellCharm: ['bell'], frostRing: ['ring', 0x9fe4ff], venomFang: ['fang', 0x9fd36a],
  shock: ['wave', 0xffe2a0], trail: ['foot', 0xd9c08c], frostBreath: ['flake', 0xbfe8ff], miasma: ['drop', 0x9fd36a], shell: ['bubble', 0xa8d8ff], counter: ['shield', 0xd8644a],
  mend: ['plus', 0x7fc76a], callPen: ['penguin'], lastStand: ['heart', 0xf09a7a],
  blast: ['boom', 0xe8836a], heal: ['plus', 0x7fc76a], barrier: ['bubble', 0x9fd8ff], gale: ['wind', 0xd8f0ff], vortex: ['spiral', 0xc9b3ff],
  atk: ['sword'], def: ['shield', 0x6e8bb0], spd: ['wind', 0xa8e0b0], odd: ['star', 0xc9b3ff],
};
// カスタムの 色（効果の 中身で）
const CUSTOM_C = { atk: 0xe8836a, aspd: 0xffd27a, crit: 0xffe28a, critDmg: 0xf2b05a, def: 0x7fa6d8, barrier: 0x9fd8ff, heal: 0x7fc76a, hp: 0xe39aa6, summon: 0xc9b3ff, sumPow: 0xc9b3ff, mspd: 0xa8e0b0 };
const hex = c => '#' + c.toString(16).padStart(6, '0');
const CACHE = new Map();

export function iconURL(name, tint = 0xe2bf6a) {
  const key = name + tint; if (CACHE.has(key)) return CACHE.get(key);
  const P = PIX[name] || PIX.diamond, c = document.createElement('canvas'); c.width = c.height = 10;
  const g = c.getContext('2d');
  P.forEach((row, y) => { for (let x = 0; x < 10; x++) { const ch = row[x]; if (ch === '.' || !ch) continue; g.fillStyle = hex(ch === 'c' ? tint : PAL[ch]); g.fillRect(x, y, 1, 1); } });
  let url = ''; try { url = c.toDataURL(); } catch (_) { }
  CACHE.set(key, url); return url;
}
// 物の id → アイコンの URL（カスタムは ひし形を 効果の 色で）
export function iconOf(id, fx) {
  if (ICON_OF[id]) { const [n, t] = ICON_OF[id]; return iconURL(n, t); }
  const f = fx && fx[0], s = f && (f.s || f.to || (f.act && (f.act.do === 'freeze' ? 'barrier' : f.act.do === 'poison' || f.act.do === 'boom' ? 'heal' : 'atk')));
  return iconURL('diamond', CUSTOM_C[s] || 0xe2bf6a);
}
export const iconImg = (id, fx, cls = 'ic') => `<img class="${cls}" alt="" src="${iconOf(id, fx)}">`;
