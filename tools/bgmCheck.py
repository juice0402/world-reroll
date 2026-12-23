"""曲（BGM）：場面ごとの 曲・読みこみを しぼる・界主の 前の 静けさ・設定の つまみ・読めない とき。?dev=1 で 確かめる。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve

def wait(page, js, what, ms=20000):
    try: page.wait_for_function(js, timeout=ms, polling=100)
    except Exception as err: print(err); raise SystemExit(f'だめ：{what} → {page.evaluate("JSON.stringify(window.__bgm())")}')
    print('  OK', what)

def main():
    srv = serve(); url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?dev=1'
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True); errs = []; got = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('request', lambda r: got.append(r.url.split('/')[-1]) if '/assets/bgm/' in r.url else None)
        page.set_default_timeout(90000)
        # 起動が おそい とき（図鑑の 部品を 1.2秒 おくらせる）でも、ページが 決まる 前に よぶんな 曲を 読まない
        def slow(r):
            page.wait_for_timeout(1200); r.continue_()
        page.route('**/game/gallery.js*', slow)
        page.goto(url); page.wait_for_function('window.__boot')
        # 音の検査中だけソフト描画を軽くする。曲の再試行期限は変えない。
        page.evaluate('__ctx.stage.renderer.setPixelRatio(.4)')
        page.wait_for_timeout(900); page.unroute('**/game/gallery.js*')
        assert set(got) <= {'home-asa.mp3'}, f'起動で よぶんな 曲を 読んだ：{got}'
        print('  OK 起動で 読むのは ホームの 1曲だけ（起動の あと・うしろで）')
        page.mouse.click(195, 300)   # 最初の タッチ
        wait(page, "__bgm().live && __bgm().want==='home-asa' && __bgm().held.includes('home-asa')", 'ホームは 朝の 曲')
        assert got == ['home-asa.mp3'], got
        page.evaluate("__goBase('pair')"); wait(page, "__bgm().want==='pair'", 'ペアの ページ')
        page.evaluate("__goBase('gear')"); wait(page, "__bgm().want==='gear'", '装備')
        for shop, name in (('smith', 'shop-a'), ('scholar', 'shop-b'), ('jeweler', 'shop-b'), ('master', 'shop-a')):
            page.evaluate("async s=>{const m=await import('./game/base.js');m.UI.shop=s;__goBase('shop')}", shop)
            wait(page, f"__bgm().want==='{name}'", f'お店 {shop} → {name}')
        page.evaluate("__SAVE.last={ok:false};__goBase('home')"); wait(page, "__bgm().want==='home-yu'", '冒険終了の あとの ホームは 夕方の 曲')
        page.evaluate("__SAVE.last={ok:true};__goBase('home')"); wait(page, "__bgm().want==='home-asa'", '帰還成功の あとは 朝の 曲')
        wait(page, "__bgm().held.length<=2", '持つ 曲は 2つまで', 30000)
        # 出撃：フィールドの 曲・10ロールごとに かわる・同じ シードなら 同じ 順
        seq = page.evaluate("""async()=>{const m=await import('./game/bgm.js');const a=[0,10,20,30].map(r=>m.fieldOf(r,1234)),b=[0,10,20,30].map(r=>m.fieldOf(r,1234)),c=[0,10,20,30].map(r=>m.fieldOf(r,99));
          return {a,b,c,same:m.fieldOf(3,1234)===m.fieldOf(9,1234)}}""")
        assert seq['a'] == seq['b'] and len(set(seq['a'])) == 4 and seq['same'], seq
        print('  OK フィールドは 4区間で 4曲とも ちがう・同じ シードは 同じ 順', seq['a'], seq['c'])
        page.evaluate("__newRun(0)"); f0 = page.evaluate("import('./game/bgm.js').then(m=>m.fieldOf(__ctx.R.roll,__ctx.R.base))")
        wait(page, f"__bgm().want==='{f0}'", f'出撃で フィールドの 曲 {f0}')
        # 界主：3択で 静かに → えらぶと 界主の 曲を 先に 読む → 出たら 鳴る → たおすと 次の 区間の 曲
        page.evaluate("()=>{const R=__ctx.R;Object.assign(R,{phase:'warn',cands:['bossBoar','bossGolem','bossWorm'],pick:null,post:false,t:0,warn:999})}")
        wait(page, "__bgm().asked===null && __bgm().want===null", '界主の 3択で 静かに')
        page.evaluate("()=>{Object.assign(__ctx.R,{phase:'build',pick:'bossGolem',t:-999})}")
        wait(page, "__bgm().want===null && __bgm().held.includes('boss-golem')", '組み上がる 間に 界主の 曲を 先に 読む')
        page.evaluate("()=>{Object.assign(__ctx.R,{phase:'boss',roll:10,gauge:1})}")
        wait(page, "__bgm().want==='boss-golem'", '界主が 出たら 専用の 曲')
        nxt = page.evaluate("import('./game/bgm.js').then(m=>m.fieldOf(11,__ctx.R.base))")
        assert nxt not in page.evaluate("__bgm().held")
        page.evaluate("()=>Object.assign(__ctx.R,{phase:'warn',post:true,pick:null,cands:['home','grass','snow'],t:0,warn:999}) && true")
        wait(page, f"__bgm().want==='{nxt}'", '撃破後の3択で次の通常曲')
        assert nxt != f0
        page.evaluate("()=>{Object.assign(__ctx.R,{phase:'hunt',roll:11,pick:null,post:false,gauge:0})}")
        wait(page, f"__bgm().want==='{nxt}'", 'たおした あとは 次の 区間の 曲')
        wait(page, "__bgm().held.length<=2", '戦いの 間も 持つ 曲は 2つまで', 30000)
        other = page.evaluate("import('./game/bgm.js').then(m=>[m.bossOf('bossBoar'),m.bossOf('bossPrism'),m.bossOf('nope')])")
        assert other[0] == 'boss-boar' and other[1] == 'boss-prism' and other[2] in ('boss-boar', 'boss-golem'), other
        n = len(got)
        page.evaluate("()=>{window.__dimOf=__ctx.dimOf;__ctx.dimOf=i=>['gold','star'][i]}")
        page.wait_for_timeout(1200)
        assert page.evaluate("__bgm().want")==nxt and len(got)==n, got[n:]
        page.evaluate("()=>{__ctx.dimOf=window.__dimOf}")
        print('  OK 世界が変わっても追加取得なし')
        # 読めない 曲：前の 曲の まま
        page.route('**/assets/bgm/gear.mp3', lambda r: r.abort())
        page.evaluate("async()=>{const c=await caches.open('reroll-bgm-1');for(const k of await c.keys())if(k.url.endsWith('gear.mp3'))await c.delete(k);__goBase('gear')}")
        page.wait_for_timeout(1500)
        st = page.evaluate("__bgm()"); assert st['want'] == nxt, st
        print('  OK 読めない ときは 前の 曲を つづける')
        page.evaluate("__goBase('pair')")
        wait(page, "__bgm().want==='pair'", '失敗した曲の待ち時間に別の曲へ', 4500)
        page.evaluate("__goBase('gear')")
        page.unroute('**/assets/bgm/gear.mp3'); wait(page, "__bgm().want==='gear'", '読める ように なったら 切りかわる', 20000)
        # 端末に とって おく：2回目は 通信しない
        n = len(got); page.evaluate("__goBase('pair')"); wait(page, "__bgm().want==='pair'", 'もう一度 ペアの ページ')
        assert len(got) == n, got[n:]
        print('  OK 一度 落とした 曲は 通信しない')
        # 設定：曲の つまみ
        page.evaluate("__goBase('set')"); r = page.locator('input[data-k=bgm]'); assert r.count() == 1
        r.evaluate("e=>{e.value=0;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}")
        assert page.evaluate("__SAVE.opt.bgm") == 0
        print('  OK 設定の 曲の つまみ')
        wait(page, "__bgm().want===null", '音量ゼロで曲を停止')
        # 冒険の あと：ジングルを 1回・その 間は 曲を 止める → 終わったら ホームの 曲
        page.evaluate("()=>{__SAVE.opt.bgm=.5;__newRun(0)}"); wait(page, "__bgm().want && /^(field|sp-)/.test(__bgm().want)", 'もう一度 出撃')
        page.evaluate("__endRun()")
        wait(page, "__bgm().asked===null && __bgm().held.includes('jingle-lose')", '冒険終了の 画面で ジングル・曲は 止まる')
        page.evaluate("__goBase('home')"); page.wait_for_timeout(1500)
        assert page.evaluate("__bgm().asked") is None, 'ジングルの 間は ほかの ページでも 静か'
        wait(page, "__bgm().want==='home-yu'", 'ジングルが 終わったら ホーム（夕方）の 曲', 30000)
        assert not errs, errs
        b.close()
    print('bgmCheck OK')

if __name__ == '__main__':
    main()
