#!/usr/bin/env python3
"""ビルドの 実測（数の 調整の たびに 回す）：17系統の 基本の 武器 × 16の 型を、本物の 戦闘で 早回しして はかる。

使い方:  python3 tools/buildLab.py [ロール=10] [--x]   （--x：強そうな 組み合わせだけ）
出力:    型ごと・武器ごとの 平均（囲まれ DPS／1体 DPS／受けた量）と tools/out/buildLab.json。約 5分
はかり方: 囲まれ＝8体（近く 4・中 2・遠く 2）が その場に いて、たおすと 0.4秒で また 出る・30秒／1体＝たおれない 的を 20秒
めやす:  型の 平均が 囲まれ 150〜270・1体 75〜210 の 帯（12/16 の 調整後）。帯から 出た 型は 部品の 数を 見直す
限界:    敵が 動かない ので、遠くから 安全に 撃てる 良さ・足止めの 良さは 数に 出ない
"""
import collections, json, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from playwright.sync_api import sync_playwright
from shot import serve

BASE = dict(sword='ironSword', greatsword='amberBlade', staff='oakStaff', bow='shortBow', shield='roundShield', flipper='leatherFlipper', twinblade='twinBlades', spear='ironSpear', axe='woodAxe', hammer='ironHammer', relic='bellRelic', crossbow='woodCrossbow', ironball='steelBall', net='fisherNet', snowcannon='snowCannon', boomerang='woodFish', sled='woodSled')
K = lambda armor, acc, custom, skills, tree, special='blast': dict(armor=armor, acc=acc, custom=custom, skills=skills, tree=tree, special=special)
A, D, H, S, O = (['a1', 'a2', 'a3', 'a4'], ['d1', 'd2', 'd3', 'd4'], ['h1', 'h2', 'h3', 'h4'], ['s1', 's2', 's3', 's4'], ['o1', 'o2', 'o3', 'o4'])
KITS = {
    '0素': K('cloth', ['luckyCharm', None], [], [], []),
    '1汎用': K('dawnMail', ['crystalEye', 'amberFang'], ['sharp', 'quick', 'keen', 'heavy', 'wide', 'swift', 'leech', 'reach'], ['shock', 'echoHit', 'mend'], A + S + ['d1', 'd2']),
    '2無属性': K('plainIron', ['plainRing', 'luckyCharm'], ['plain', 'sharp', 'quick', 'keen', 'heavy', 'wide', 'echo', 'leech'], ['shock', 'echoHit', 'killShock'], A + S + ['o1', 'o2']),
    '3炎': K('crystalGarb', ['emberRing', 'cinderCharm'], ['flameEdge', 'wildfire', 'linger', 'sharp', 'quick', 'wide', 'keen', 'leech'], ['emberAura', 'kindle', 'elemEcho'], A + O[:2] + S[:2] + ['d1', 'd2', 'h1']),
    '4氷': K('dawnMail', ['frostRing', 'frostBloom'], ['frostEdge', 'chill', 'linger', 'heavy', 'sharp', 'quick', 'keen', 'wide'], ['frostBreath', 'iceBreak', 'frostMark'], A + O[:2] + S[:2] + ['d1', 'd2', 'h1']),
    '5毒': K('spiritWeave', ['venomRing', 'herbPin'], ['venomEdge', 'plague', 'linger', 'sharp', 'quick', 'wide', 'leech', 'swift'], ['miasma', 'venomBurst', 'venomNeedle'], A + O[:2] + S[:2] + ['d1', 'd2', 'h1']),
    '6雷': K('galeGarb', ['thunderRing', 'stormCharm'], ['boltEdge', 'quick', 'sharp', 'keen', 'heavy', 'wide', 'echo', 'leech'], ['chainBolt', 'elemEcho', 'echoHit'], A + S + ['o1', 'o2']),
    '7防御変換': K('ironMail', ['ironCrest', 'shellGuard'], ['wall', 'bulwark', 'sharp', 'quick', 'keen', 'heavy', 'leech', 'wide'], ['counter', 'autoWall', 'shock'], D + A + ['h1', 'h2']),
    '8バリア': K('guardPlate', ['wallPrism', 'filmNeck'], ['arcane', 'overflow', 'backlash', 'rampart', 'sharp', 'quick', 'mender', 'leech'], ['shell', 'wallBreak', 'spillGuard'], H + A + ['d1', 'd2'], 'barrier'),
    '9回復': K('sproutCloak', ['mendEdge', 'sproutBell'], ['smite', 'mender', 'leech', 'quick', 'sharp', 'vital', 'wide', 'keen'], ['healFlash', 'healWave', 'lifeStrike'], H + A + ['s1', 's2'], 'heal'),
    'A召喚': K('spiritWeave', ['bellCharm', 'spiritPact'], ['lifebond', 'pack', 'spiritUp', 'linger', 'vital', 'quick', 'sharp', 'swift'], ['callPen', 'sprite', 'spiritEcho'], O + D[:2] + A, 'march'),
    'B会心': K('dawnMail', ['crystalEye', 'queenTiara'], ['keen', 'heavy', 'echo', 'chill', 'quick', 'sharp', 'wide', 'leech'], ['critWave', 'echoHit', 'iceBreak'], A + S + ['o1', 'o2']),
    'C撃破連鎖': K('crystalGarb', ['hornCrest', 'emberCrown'], ['pulse', 'wide', 'sharp', 'quick', 'keen', 'heavy', 'swift', 'gather'], ['killShock', 'huntBeat', 'killBreath'], A + S + ['o1', 'o2']),
    'D弾': K('galeGarb', ['twinClasp', 'pierceShard'], ['pierce', 'split', 'reach', 'sharp', 'quick', 'keen', 'heavy', 'echo'], ['twinShot', 'streamShot', 'echoHit'], O + A + ['s1', 's2']),
    'E機動': K('windCape', ['compass', 'stormBand'], ['swift', 'quick', 'sharp', 'wide', 'keen', 'heavy', 'gather', 'echo'], ['trail', 'windStep', 'shock'], S + A + ['o1', 'o2']),
    'F集中': K('dawnMail', ['crystalEye', 'amberFang'], ['keen', 'heavy', 'sharp', 'quick', 'leech', 'focus', 'reach', 'swift'], ['aimMark', 'lifeStrike', 'steadfast'], A + S + ['d1', 'd2'], 'lance'),
}
# 強そうな 組み合わせ（天井を 見る）
EXTREME = json.loads(r'''[["X1 防御変換×召喚（盾）", {"weapon": "sandFort", "armor": "ironMail", "acc": ["ironCrest", "bellCharm"], "custom": ["wall", "bulwark", "pack", "spiritUp", "lifebond", "vital", "linger", "quick"], "skills": ["callPen", "sprite", "killSummon"], "tree": ["d1", "d2", "d3", "d4", "o1", "o2", "o3", "a1", "a2", "a3", "a4"], "special": "march"}], ["X2 回復変換×鉄球", {"weapon": "starChain", "armor": "sproutCloak", "acc": ["mendEdge", "sproutBell"], "custom": ["smite", "mender", "wide", "quick", "sharp", "keen", "heavy", "echo"], "skills": ["shock", "echoHit", "killShock"], "tree": ["h1", "a1", "a2", "a3", "a4", "s1", "s2", "s3", "s4", "o1", "o2", "d1"], "special": "quake"}], ["X3 分裂ショットガン（プリズム杖）", {"weapon": "prismStaff", "armor": "plainIron", "acc": ["twinClasp", "plainRing"], "custom": ["split", "plain", "sharp", "quick", "keen", "heavy", "echo", "pierce"], "skills": ["twinShot", "echoHit", "streamShot"], "tree": ["o1", "o2", "o3", "o4", "a1", "a2", "a3", "a4", "s1", "s2"], "special": "lance"}], ["X4 二重変換（防御＋回復→攻撃）", {"weapon": "sandFort", "armor": "ironMail", "acc": ["ironCrest", "mendEdge"], "custom": ["wall", "bulwark", "smite", "mender", "quick", "keen", "heavy", "wide"], "skills": ["shock", "echoHit", "counter"], "tree": ["d1", "d2", "d3", "d4", "h1", "a1", "a2", "a3", "a4", "s1", "s2"], "special": "quake"}], ["X5 ひとりの相棒（大こぺん）", {"weapon": "shortBow", "armor": "spiritWeave", "acc": ["packFlute", "spiritPact"], "custom": ["partner", "pack", "spiritUp", "lifebond", "vital", "linger", "quick", "sharp"], "skills": ["callPen", "sprite", "killSummon"], "tree": ["o1", "o2", "o3", "d1", "d2", "a1", "a2", "a3", "a4", "h1"], "special": "guardianSpirit"}], ["X6 変換なし 最大攻撃（剣）", {"weapon": "ironSword", "armor": "crystalGarb", "acc": ["hornCrest", "amberFang"], "custom": ["sharp", "quick", "keen", "heavy", "wide", "echo", "leech", "swift"], "skills": ["shock", "echoHit", "critWave"], "tree": ["a1", "a2", "a3", "a4", "s1", "s2", "s3", "s4", "o1", "o2"], "special": "blast"}], ["X7 二重変換×召喚×鉄球なし（聖鈴）", {"weapon": "bellRelic", "armor": "sproutCloak", "acc": ["mendEdge", "bellCharm"], "custom": ["smite", "mender", "pack", "spiritUp", "lifebond", "vital", "linger", "quick"], "skills": ["callPen", "sprite", "spiritEcho"], "tree": ["h1", "o1", "o2", "o3", "a1", "a2", "a3", "a4", "d1", "d2"], "special": "march"}], ["X8 バリア特化（杖）", {"weapon": "starTome", "armor": "guardPlate", "acc": ["wallPrism", "thankBell"], "custom": ["arcane", "overflow", "backlash", "rampart", "sharp", "quick", "mender", "leech"], "skills": ["shell", "wallBreak", "steadfast"], "tree": ["h1", "h2", "h3", "h4", "a1", "a2", "a3", "a4", "d1", "d2"], "special": "barrier"}], ["X9 氷ハンマー（氷砕き）", {"weapon": "iceBreaker", "armor": "dawnMail", "acc": ["frostRing", "queenTiara"], "custom": ["frostEdge", "chill", "linger", "heavy", "sharp", "quick", "keen", "wide"], "skills": ["frostBreath", "iceBreak", "frostMark"], "tree": ["a1", "a2", "a3", "a4", "o1", "o2", "s1", "s2", "d1", "d2"], "special": "silverBreath"}], ["XA 炎 燃えうつり（灼熱の鉄球）", {"weapon": "blazeBall", "armor": "crystalGarb", "acc": ["emberRing", "cinderCharm"], "custom": ["flameEdge", "wildfire", "linger", "sharp", "quick", "wide", "keen", "heavy"], "skills": ["emberAura", "kindle", "elemEcho"], "tree": ["a1", "a2", "a3", "a4", "o1", "o2", "s1", "s2", "d1", "d2"], "special": "inferno"}], ["XB 毒 専用武器（棘草の投網）", {"weapon": "thornNet", "armor": "spiritWeave", "acc": ["venomFang", "herbPin"], "custom": ["venomEdge", "plague", "linger", "sharp", "quick", "wide", "keen", "split"], "skills": ["miasma", "venomBurst", "elemEcho"], "tree": ["a1", "a2", "a3", "a4", "o1", "o2", "o3", "o4", "s1", "s2"], "special": "bloom"}], ["XC 雷（雷魚ブーメラン）", {"weapon": "boltFish", "armor": "galeGarb", "acc": ["thunderRing", "twinClasp"], "custom": ["boltEdge", "split", "quick", "sharp", "keen", "heavy", "wide", "echo"], "skills": ["chainBolt", "elemEcho", "echoHit"], "tree": ["a1", "a2", "a3", "a4", "o1", "o2", "o3", "o4", "s1", "s2"], "special": "thunderCall"}]]''')

# ツリーは 12点まで（4段めは 2点）。こえて いた 型から 枝を 外す（12/16 夜・GPT の 実戦の 記録 docs/soloField.md）
for _n, _b in EXTREME:
    _b['tree'] = [x for x in _b['tree'] if x not in {'X1': {'o3'}, 'X2': {'o1', 'o2'}, 'X4': {'h1'}}.get(_n.split(' ')[0], ())]

JS = """async (cfg) => {
  const c = __ctx, B = (await import('./game/data/builds.js')).BUILDS;
  const {foes, clearFoes, spawnFoe} = await import('./game/enemies.js');
  const {makeRnd} = await import('./engine/core.js');
  c.paused = true; c.noFest = true; const out = [];   // 突発イベントの 強化が 入ると ロールごとに 数が ぶれる（12/17）
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => k + ':' + Math.round(v)).join(' ');
  const orbit = (p, t, cx, cz) => { const a = t * .05 * 4.2, dx = cx + Math.cos(a) * .6 - p.pos.x, dz = cz + Math.sin(a) * .6 - p.pos.z, L = Math.hypot(dx, dz) || 1; c.hold.stick.sim(dx / L * .6, dz / L * .6); };
  for (const [name, b] of cfg.builds) {
    B.__t = b; __applyBuild('__t'); const r = { name };
    // 囲まれ：8体（近 4・中 2・遠 2）が その場に いて、たおすと 0.4秒で また 出る。30秒
    Math.random = makeRnd(107); c.rnd = makeRnd(7); __newRun(cfg.roll); clearFoes();
    let p = c.P; const cx = p.pos.x, cz = p.pos.z, slots = [];
    for (let k = 0; k < 8; k++) { const R = [1.5, 2.6, 1.5, 3.8][k % 4], a = k * Math.PI / 4; slots.push({ x: cx + Math.sin(a) * R, z: cz + Math.cos(a) * R, k: ['boar', 'scorpion', 'boar', 'shooter'][k % 4], e: null, t: 0 }); }
    let taken = 0, kills = 0;
    for (let t = 0; t < 600; t++) {
      for (const s of slots) { if (!s.e || s.e.hp <= 0) { if (s.e) { kills++; s.e = null; s.t = t + 8; } if (t >= s.t) { s.e = spawnFoe(s.k, 'grass', s.x, s.z, null, 0, true); if (s.e) s.e.y = 0; } } if (s.e) { s.e.x = s.x; s.e.z = s.z; s.e.kx = s.e.kz = 0; s.e.fall = false; } }
      orbit(p, t, cx, cz); const hp = p.hp + (p.bar || 0); __step(1); const h2 = p.hp + (p.bar || 0); if (h2 < hp) taken += hp - h2; p.hp = Math.max(p.hp, p.max * .5); p.down = false;
    }
    r.packDps = sum(c.REP.dmg) / 30; r.kills30 = kills; r.taken = taken; r.src = top(c.REP.dmg, 4); r.healed = c.REP.healed; r.barrier = c.REP.barrier; r.capped = c.REP.capped;
    // 1体：たおれない 的を 20秒
    Math.random = makeRnd(77); c.rnd = makeRnd(5); __newRun(cfg.roll); clearFoes(); p = c.P;
    const x0 = p.pos.x, z0 = p.pos.z, e = spawnFoe('golem', 'ice', x0, z0 + 1.4, null, 0, true); e.y = 0; e.hp = e.max = 1e9;
    for (let t = 0; t < 400; t++) { e.x = x0; e.z = z0 + 1.4; e.kx = e.kz = 0; e.fall = false; e.hp = 1e9; orbit(p, t, x0, z0); __step(1); p.hp = Math.max(p.hp, p.max * .5); p.down = false; for (const o of foes) if (o !== e && o.hp > 0 && !o.sum) o.hp = 0; }
    r.oneDps = sum(c.REP.dmg) / 20; r.src1 = top(c.REP.dmg, 3); r.S = c.B.S; r.elem = c.B.elem;
    out.push(r);
  }
  return out;
}"""

def run(builds, roll):
    server = serve(); res = []; t0 = time.time()
    try:
        with sync_playwright() as pw:
            br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            page = br.new_page(viewport={'width': 390, 'height': 844}); errs = []
            page.on('pageerror', lambda e: errs.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_address[1]}/index.html?scene=balance&dev=1'); page.wait_for_function('window.__ctx?.P')
            for i in range(0, len(builds), 8):
                res += page.evaluate(JS, {'builds': builds[i:i + 8], 'roll': roll}); print(f'{min(i + 8, len(builds))}/{len(builds)} {time.time() - t0:.0f}秒', flush=True)
            assert not errs, errs[:3]
            br.close()
    finally:
        server.shutdown()
    return res


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; roll = int(args[0]) if args else 10
    if '--x' in sys.argv:
        for r in run(EXTREME, roll): print(f"{r['name']}：囲まれ {r['packDps']:.0f}・1体 {r['oneDps']:.0f}・受けた {r['taken']:.0f}｜{r['src']}")
        sys.exit()
    res = run([[f'{w}|{k}', dict(weapon=wid, **kit)] for w, wid in BASE.items() for k, kit in KITS.items()], roll)
    out = pathlib.Path(__file__).resolve().parent / 'out'; out.mkdir(exist_ok=True); json.dump(res, open(out / 'buildLab.json', 'w'), ensure_ascii=False)
    for col, title in ((1, '型'), (0, '武器')):
        d = collections.defaultdict(lambda: [0, 0, 0, 0])
        for r in res:
            a = d[r['name'].split('|')[col]]; a[0] += r['packDps']; a[1] += r['oneDps']; a[2] += r['taken']; a[3] += 1
        print(f'== {title}ごとの 平均：囲まれ／1体／受けた量')
        for k, a in d.items(): print(f'{k:10} {a[0] / a[3]:4.0f} {a[1] / a[3]:4.0f} {a[2] / a[3]:4.0f}')
