"""出撃の あとに シェーダーを 作り直して いないかを 数える（game/warm.js の 見はり）。

three は「はじめて 描く とき」に シェーダーを 作る。戦闘の とちゅうで 作ると その しゅんかんに 一瞬 止まるので、
出撃の ときに 先に 作って ある（warm.js）。ここでは 通常の 描画の まま ひとめぐりして、出撃の あとに linkProgram が 0回な ことを 見る。
型を 変えた 出撃の しゅんかんは ふえて よい（その 型の 物）。同じ 型の 2回目の 冒険は 0回（帰還の 門を 作り直さない）。

使い方:  python3 tools/warmCheck.py [--web] [--list]     --list は ふえた 物の 持ち主も 出す（直す ときの 手がかり）
落ちたら: ふえた 段の 物を warm.js で 先に 作る（場面に 置くか、warm〇〇 を 足す）
"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

# 戦闘の 画面（#stage の canvas）の linkProgram だけ 数える。アイコンや 背景の べつの レンダラーは 数えない
PROBE = """()=>{
  window.links=[];window.step='boot';
  const P=WebGL2RenderingContext.prototype,orig=P.linkProgram;
  P.linkProgram=function(...a){links.push([step,this.canvas]);return orig.apply(this,a)};
}"""
OWNERS = """()=>{
  const r=c.stage.renderer,out=[];
  c.scene.traverse(o=>{const m=o.material;if(!m||Array.isArray(m))return;const p=r.properties.get(m);
    if(p&&p.currentProgram&&!seen.has(p.currentProgram.cacheKey))out.push(o.type+(o.isInstancedMesh?'(むれ)':'')+'/'+m.type+(o.name?' @'+o.name:''))});
  for(const p of r.info.programs)seen.add(p.cacheKey);
  return [...new Set(out)].slice(0,6)}"""
FIGHT = "c.P.iT=999;c.P.pos.set(-3,0,4);M.enemies.wave(0,20);M.enemies.wave(1,14);for(const e of M.enemies.foes)if(e.pk)e.pk.aggro=true;"


def run(pg, url, show):
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.add_init_script('(' + PROBE + ')()')
    pg.set_default_timeout(90000)
    js = pg.evaluate
    pg.goto(url, timeout=90000)
    pg.wait_for_function('window.__boot')
    js("""async()=>{
      window.M={};for(const f of ['state','enemies','adventure','combat','drops','roll','festival','field'])M[f]=await import('/game/'+f+'.js');
      window.BUILDS=Object.keys((await import('/game/data/builds.js')).BUILDS);
      window.EVENTS=Object.keys((await import('/game/data/festival.js')).EVENTS);
      window.BOSSES=Object.keys((await import('/game/data/bosses.js')).BOSSES);
      window.c=M.state.ctx;window.seen=new Set();
      window.count=s=>links.filter(l=>l[0]===s&&l[1]===c.stage.renderer.domElement).length;
    }""")
    pg.wait_for_timeout(1200)
    print(f"起動（拠点と 下ごしらえ）   シェーダー +{js('count(\"boot\")')}", flush=True)
    rows = []

    def step(name, code, wait=1300, arg=None, free=False):
        js("s=>{step=s}", name)
        js(code, arg)
        pg.wait_for_timeout(wait)
        n = js("s=>count(s)", name)
        who = js(OWNERS) if show or (n and not free) else (js(OWNERS) and [])
        rows.append((name, n, free, who))
        print(f"{'  ' if not free else ''}{name:20s} シェーダー +{n}" + (('  ' + ' | '.join(who)) if n and who else ''), flush=True)

    # 1回目の 冒険：出撃の しゅんかんは ふえて よい（ここで まとめて 作る）
    step('出撃 1', "()=>{c.useBuild('plain');" + FIGHT + "}", 2600, free=True)
    step('落とし物', "()=>{const {x,z}=c.P.pos;M.drops.spawnDrop(x+1,z,'grass','rare');M.drops.spawnDrop(x-1,z,'grass',null)}")
    step('必殺', "()=>{c.P.sp=c.P.spMax||1;c.P.spT=0;M.combat.special()}", 1500)
    step('宝箱', "()=>{M.adventure.spawnChests(0,5)}", 900)
    step('宝箱を あける', "()=>{for(const e of [...M.enemies.foes])if(e.box)M.enemies.hitFoe(e,e.hp+1,0,0,'atk')}", 1800)
    for ev in js('EVENTS'):
        step('イベント ' + ev, "id=>{if(c.fest)M.festival.beginEvent(c.fest,[id])}", 700, ev)
    step('界主', "()=>{M.adventure.spawnBoss(BOSSES[0],0)}", 1400)
    step('界主を たおす', "()=>{const b=M.adventure.bossAlive();if(b)M.enemies.hitFoe(b,b.hp+1,0,0,'atk')}", 1800)
    step('3択 → くずれる', "()=>{c.R.phase='hunt';c.R.gauge=1}", 2200)
    step('  えらぶ', "()=>{if(c.R.phase==='warn'&&!c.R.pick)M.roll.choose(0);c.R.t=c.R.warn}", 1500)
    step('  落ちる → 新しい 世界', "()=>{c.R.t=c.R.warn}", 4500)
    step('帰還の 門', "()=>{M.adventure.placePortal(0)}", 1200)
    for b in js('BUILDS')[1:]:
        step('型 ' + b, "b=>{c.useBuild(b);" + FIGHT + "}", 2400, b, free=True)
        step('  ' + b + ' の 必殺', "()=>{c.P.sp=c.P.spMax||1;c.P.spT=0;M.combat.special()}", 1300)
    # 2回目からは 出撃の しゅんかんも ふえない（作った 物を 手放して いない）
    step('出撃 2', "()=>{c.useBuild('plain');" + FIGHT + "}", 2400)
    step('帰還の 門 2', "()=>{M.adventure.placePortal(0)}", 1200)
    step('出撃 3', "()=>{c.useBuild('plain');" + FIGHT + "}", 2000)
    step('帰還の 門 3', "()=>{M.adventure.placePortal(0)}", 1200)
    first = rows[0][1]
    late = [(n, k, who) for n, k, free, who in rows if k and not free]
    print(f'出撃 1 で 作った シェーダー {first}・いま {js("c.stage.renderer.info.programs.length")} こ', flush=True)
    assert not errors, errors[:3]
    assert first > 0, '出撃で 何も 作って いない（数え方が こわれた？）'
    assert not late, f'出撃の あとに シェーダーを 作った: {late}'
    print('OK', flush=True)


if __name__ == '__main__':
    srv = serve()
    try:
        with sync_playwright() as pw:
            b = launch(pw, '--web' in sys.argv)
            pg = b.new_page(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True)
            run(pg, f'http://127.0.0.1:{srv.server_port}/index.html?dev=1', '--list' in sys.argv)
            b.close()
    finally:
        srv.shutdown()
