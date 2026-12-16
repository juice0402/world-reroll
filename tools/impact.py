"""実戦のダメージ処理を通し、連撃・多段・再出撃・軽減を検証する。"""
from playwright.sync_api import sync_playwright
from shot import serve

CHECK = """async () => {
  const c = __ctx, {spawnFoe} = await import('/game/enemies.js');
  const {dmgFoe} = await import('/game/proc.js');
  const {audio} = await import('/game/sound.js');
  const {clearImpact, updateImpact, holdPicture} = await import('/game/impact.js');
  const {IMPACT:I} = await import('/game/data/tune.js');
  const check = (ok,msg) => { if (!ok) throw Error(msg); };
  const sounds = [], tone = audio.tone;
  audio.tone = name=>sounds.push(name);
  const visible = name=>document.querySelectorAll('.'+name+':not([hidden])').length;
  const options = {origin:'atk',src:'test',depth:0,noCrit:true};
  function enemy(k='boar') {
    const e = spawnFoe(k,'grass',c.P.pos.x,c.P.pos.z-1,null,0,true);
    e.y = e.drop = 0;
    return e;
  }
  const kill = e => dmgFoe(e,1e5,options);
  const kills = c.kills;
  const e = enemy();
  check(!dmgFoe(e,1,options),'normal hit');
  updateImpact(.016);
  check(!holdPicture() && visible('impact')===1,'normal');
  check(kill(e) && !kill(e),'one kill per enemy');
  kill(enemy()); updateImpact(.016);
  check(!visible('impactBadge'),'below threshold');
  kill(enemy()); updateImpact(.016);
  check(visible('impactBadge') && sounds.includes('streak1'),'three');
  for (let i=0;i<25;i++) kill(enemy());
  updateImpact(.016);
  check(visible('impact')===I.limit && holdPicture(),'bounded effects');
  check(sounds.filter(n=>n.startsWith('streak')).join()==='streak1,streak4','one chord per group');
  check(c.kills===kills+28,'kill count');
  const t = c.t;
  __step(1,.016);
  check(c.t>t && holdPicture(),'combat clock');
  __step(Math.ceil(I.window/.05)+2,.05);
  check(!holdPicture() && !visible('impact') && !visible('impactBadge'),'timeout');
  kill(enemy()); updateImpact(.016);
  check(!visible('impactBadge'),'new streak');
  kill(enemy('bossBoar')); updateImpact(.016);
  check(holdPicture() && sounds.includes('finish') && visible('impactBadge'),'boss');
  clearImpact();
  c.lite=true;
  for (let i=0;i<3;i++) kill(enemy());
  updateImpact(.016);
  check(!visible('impact') && visible('impactBadge') && !holdPicture(),'lite');
  c.lite=false; audio.tone=tone;
  __newRun();
  check(!visible('impactBadge') && !visible('impact') && !holdPicture(),'reset');
  window.testReduced = () => {
    kill(enemy('bossBoar')); updateImpact(.016);
    check(!holdPicture() && !visible('impact'),'reduced');
    __goBase('home');
    check(!visible('impactBadge'),'home');
  };
}"""
if __name__ == '__main__':
    server = serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            page = browser.new_page(viewport={'width':390,'height':844})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_port}/index.html?scene=impactTest&dev=1')
            page.wait_for_function('window.__boot')
            page.evaluate(CHECK)
            page.emulate_media(reduced_motion='reduce')
            page.evaluate('testReduced()')
            assert not errors, errors
            print('OK 命中・連続撃破・大量撃破・時計・時間切れ・大型・軽減・再出撃・帰還')
            browser.close()
    finally:
        server.shutdown()
