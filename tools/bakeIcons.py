"""python3 tools/bakeIcons.py で既存の箱モデルから静止画を再作成。ゲーム内の撮影は不要。"""
import base64, io, json, re
from PIL import Image
from playwright.sync_api import sync_playwright
from shot import ROOT, serve
from soloField import launch

PLAN="""async()=>{
 const {DIMS,SPECIAL_MATS}=await import('/game/data/dims.js');
 const {BOSSES,BOSS_MATS}=await import('/game/data/bosses.js');
 const {STARTERS,STARTER_SKILLS}=await import('/game/data/starter.js');
 const {ICON_OF}=await import('/game/data/iconmodels.js');
 const {VOL_OF}=await import('/game/data/volumes.js');
 const mats={...BOSS_MATS};
 for(const d of Object.values(DIMS))for(const m of [d.drop,d.rare])mats[m.id]=m.c;
 for(const m of Object.values(SPECIAL_MATS))mats[m.id]=m.c;
 const ids=[...Object.keys(mats),...Object.keys(DIMS).map(k=>'world:'+k),'world:home',
   ...Object.keys(BOSSES).map(k=>'foe:'+k),...[...STARTERS,...STARTER_SKILLS].map(x=>x.id)];
 return [...new Set(ids)].map(id=>[id,mats[id]??null,!!(ICON_OF[id]||VOL_OF[id])]);
}"""
def bake(page):
    out=ROOT/'assets/icons'
    out.mkdir(exist_ok=True)
    src=(ROOT/'game/icons.js').read_text()
    page.route('**/game/icons.js',lambda route:route.fulfill(content_type='text/javascript',
        body=src+'\nexport {renderStill as bake,tintOf};'))
    page.goto(f'http://127.0.0.1:{server.server_port}/index.html?scene=start&dev=1')
    page.wait_for_function('window.__boot',timeout=90000)
    page.evaluate("async()=>{window.ic=await import('/game/icons.js');__ctx.paused=true}")
    names={}
    for key,color,fixed in page.evaluate(PLAN):
        assert re.fullmatch(r'[\w:]+',key)
        assert color is None or fixed,key
        url=page.evaluate('([k,c])=>ic.bake(k,c??ic.tintOf(k))',[key,color])
        image=Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
        assert image.getbbox(),key
        name=key.replace(':','-')+'.webp'
        image.save(out/name,lossless=True)
        names[key]=name
    manifest='// tools/bakeIcons.py で再生成。\nexport const still = '+json.dumps(names,indent=2)+';\n'
    (ROOT/'game/iconFiles.js').write_text(manifest)
    print(len(names),'icons')
if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            b=launch(pw,False)
            bake(b.new_page(viewport={'width':390,'height':844}))
            b.close()
    finally:
        server.shutdown()
