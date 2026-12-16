#!/usr/bin/env python3
"""UI の 見た目の 点検：場面 × 画面の 大きさで、はみ出し・切れた 字・思わぬ 改行・中心の ずれ・そろって いない 行を 数で さがす。

使い方:  python3 tools/uiAudit.py [場面 ...] [--size 390x844,320x568] [--shots]（--shots で tools/out/ui/ に 1枚ずつ）
         場面を 書かないと 拠点と 戦闘の UI ぜんぶ
出力:    場面 @ 大きさ ごとに 見つけた 物（なければ 何も 出ない）と、最後に 数
見る物:  out 画面の 外／clip 字が 切れた／wrap ボタン・札の 字が 2行／mid ボタンの 中身が 中心から ずれ／row 同じ 行の 高さ・上の ずれ／gap すき間の ばらつき
"""
import sys, pathlib
from shot import serve, ROOT
from playwright.sync_api import sync_playwright

SCENES = 'home base stats tree go diff set chg det cus res smith scholar jeweler master pause hurt choose signs dead'.split()
SIZES = [(390, 844), (360, 740), (430, 932), (320, 568)]

JS = r"""()=>{
 const W=innerWidth,H=innerHeight,out=[];
 const vis=el=>{const s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false;const r=el.getBoundingClientRect();return r.width>1&&r.height>1&&r.bottom>0&&r.top<H&&r.right>0&&r.left<W};
 const name=el=>{let s=el.tagName.toLowerCase();if(el.id)s+='#'+el.id;const c=(el.className&&el.className.baseVal!==undefined?el.className.baseVal:el.className)||'';if(c)s+='.'+String(c).trim().split(/\s+/).slice(0,2).join('.');const t=(el.innerText||'').trim().replace(/\s+/g,' ').slice(0,14);const p=el.parentElement;return (p&&p!==document.body?(p.id?'#'+p.id:(String(p.className||'').split(/\s+/)[0]?'.'+String(p.className).split(/\s+/)[0]:p.tagName.toLowerCase()))+'>':'')+s+(t?'「'+t+'」':'')};
 const scrolls=el=>{for(let p=el.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/(auto|scroll)/.test(s.overflowX+s.overflowY))return p}return null};
 const all=[...document.body.querySelectorAll('*')].filter(e=>!e.closest('#dev,#devPanel,canvas#c,script,style')&&vis(e));
 const add=(k,el,msg)=>out.push(k+' '+name(el)+' '+msg);
 for(const el of all){
  const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  if(el.tagName==='CANVAS'&&r.width>=W-2)continue;
  // out：画面の 外（スクロールの 中は のぞく）
  if(!scrolls(el)&&s.position!=='fixed'||s.position==='fixed'){
   if((r.left<-1||r.right>W+1)&&!scrolls(el)&&r.width<W*1.5&&!el.closest('[data-bleed]'))add('out',el,`x ${r.left.toFixed(0)}〜${r.right.toFixed(0)} / ${W}`);
   if((r.bottom>H+1||r.top<-1)&&!scrolls(el)&&r.height<H*1.2&&el.children.length===0)add('out',el,`y ${r.top.toFixed(0)}〜${r.bottom.toFixed(0)} / ${H}`);
  }
  const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
  if(own){
   // clip：字が 切れた
   if(s.overflow!=='visible'||s.textOverflow==='ellipsis'){if(el.scrollWidth>el.clientWidth+1)add('clip',el,`横 ${el.scrollWidth}>${el.clientWidth}`);if(el.scrollHeight>el.clientHeight+2&&s.overflowY==='hidden')add('clip',el,`縦 ${el.scrollHeight}>${el.clientHeight}`)}
   // 親の 外に 出た 字
   const p=el.parentElement,pr=p.getBoundingClientRect();
   if(p!==document.body&&getComputedStyle(p).position!=='static'||true){const rg=document.createRange();rg.selectNodeContents(el);const tr=rg.getBoundingClientRect();const b=el.closest('button,[data-a],.card,.tile')||p,br=b.getBoundingClientRect();if(tr.width&&(tr.left<br.left-1||tr.right>br.right+1)&&getComputedStyle(b).overflow==='visible'&&s.position!=='absolute')add('clip',el,`字が 親より 外 ${tr.left.toFixed(0)}〜${tr.right.toFixed(0)} 親 ${br.left.toFixed(0)}〜${br.right.toFixed(0)}`)}
   // wrap：みじかい 札の 字が 2行
   const lh=parseFloat(s.lineHeight)||parseFloat(s.fontSize)*1.3,rg=document.createRange();rg.selectNodeContents(el);const rects=[...rg.getClientRects()].filter(q=>q.width>1);const lines=new Set(rects.map(q=>Math.round(q.top/3))).size;
   const txt=el.innerText.trim();
   if(lines>1&&txt.length<=14&&!txt.includes('\n'))add('wrap',el,`${lines}行（${txt.length}字・幅 ${r.width.toFixed(0)}）`);
  }
  // mid：ボタンの 中身の 中心
  if(el.tagName==='BUTTON'||el.getAttribute('role')==='button'){
   const kids=[...el.children].filter(k=>vis(k)&&getComputedStyle(k).position!=='absolute');
   if(kids.length&&(s.display.includes('flex')||s.display.includes('grid')||kids.length===1)){
    let l=1e9,t=1e9,rr=-1e9,b=-1e9;const rg=document.createRange();rg.selectNodeContents(el);
    for(const q of rg.getClientRects()){if(q.width<1)continue;const k=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);l=Math.min(l,q.left);t=Math.min(t,q.top);rr=Math.max(rr,q.right);b=Math.max(b,q.bottom)}
    for(const k of kids){const q=k.getBoundingClientRect();l=Math.min(l,q.left);t=Math.min(t,q.top);rr=Math.max(rr,q.right);b=Math.max(b,q.bottom)}
    const dx=(l+rr)/2-(r.left+r.right)/2,dy=(t+b)/2-(r.top+r.bottom)/2;
    const ja=s.justifyContent,ta=s.textAlign;
    if(kids.length===1&&!own&&Math.abs(dx)>1.2&&rr-l<r.width*.8)add('mid',el,`横 ${dx.toFixed(1)}px`);
    if(Math.abs(dy)>1.6&&b-t<r.height*.85)add('mid',el,`縦 ${dy.toFixed(1)}px`);
    if((ja==='center'||ta==='center')&&kids.length>1&&Math.abs(dx)>1.6&&rr-l<r.width*.9)add('mid',el,`横 ${dx.toFixed(1)}px（中央よせ）`);
   }
  }
  // row・gap：横に ならぶ 兄弟
  const kids=[...el.children].filter(k=>vis(k)&&!/absolute|fixed/.test(getComputedStyle(k).position));
  if(kids.length>=2&&/flex|grid/.test(s.display)){
   const rs=kids.map(k=>k.getBoundingClientRect());
   const rows={};rs.forEach((q,i)=>{const key=Object.keys(rows).find(y=>Math.abs(y-q.top)<q.height*.5);(rows[key??q.top]=rows[key??q.top]||[]).push(i)});
   for(const ids of Object.values(rows)){
    if(ids.length<2)continue;
    const same=ids.every(i=>kids[i].tagName===kids[ids[0]].tagName&&String(kids[i].className).split(' ')[0]===String(kids[ids[0]].className).split(' ')[0]);
    if(same){
     const tops=ids.map(i=>rs[i].top),hs=ids.map(i=>rs[i].height),ws=ids.map(i=>rs[i].width);
     const sp=a=>Math.max(...a)-Math.min(...a);
     if(sp(tops)>.6)add('row',el,`上が ${sp(tops).toFixed(1)}px ずれ（${ids.length}こ）`);
     if(sp(hs)>.6)add('row',el,`高さが ${sp(hs).toFixed(1)}px ちがう（${hs.map(h=>h.toFixed(0)).join('/')}）`);
     if(s.display.includes('grid')&&sp(ws)>.6&&sp(ws)<8)add('row',el,`幅が ${sp(ws).toFixed(1)}px ちがう`);
     if(ids.length>=3){const g=[];for(let j=1;j<ids.length;j++)g.push(rs[ids[j]].left-rs[ids[j-1]].right);if(sp(g)>1.2&&s.justifyContent!=='space-between'&&!/auto|scroll/.test(s.overflowX))add('gap',el,`すき間 ${g.map(x=>x.toFixed(0)).join('/')}`)}
    }
   }
   // 左右の 余白
   const pl=Math.min(...rs.map(q=>q.left))-r.left,pr2=r.right-Math.max(...rs.map(q=>q.right));
   if(s.display.includes('grid')&&!/auto|scroll/.test(s.overflowX)&&Math.abs(pl-pr2)>1.5&&Math.abs(pl-pr2)<12)add('gap',el,`左右の 余白 ${pl.toFixed(1)}/${pr2.toFixed(1)}`);
  }
 }
 return [...new Set(out)];
}"""


def main():
    a = sys.argv[1:]; shots = '--shots' in a
    sizes = SIZES
    if '--size' in a:
        sizes = [tuple(map(int, x.split('x'))) for x in a[a.index('--size') + 1].split(',')]; del a[a.index('--size'):a.index('--size') + 2]
    click = ''
    if '--click' in a:
        click = a[a.index('--click') + 1]; del a[a.index('--click'):a.index('--click') + 2]
    scenes = [x for x in a if not x.startswith('--')] or SCENES
    srv = serve(); port = srv.server_address[1]; n = 0
    od = ROOT / 'tools' / 'out' / 'ui'; od.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for s in scenes:
            for w, h in sizes:
                pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2 if shots else 1)
                errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.goto(f'http://127.0.0.1:{port}/index.html?scene={s}'); pg.wait_for_timeout(2200)
                for c in [x for x in click.split(',') if x]:
                    pg.click(c); pg.wait_for_timeout(700)
                found = pg.evaluate(JS) + ['err ' + e for e in errs]
                if shots: pg.screenshot(path=str(od / f'{s}{"_" + click.strip("#.[]") if click else ""}_{w}.png'))
                if found:
                    n += len(found); print(f'■ {s} @ {w}x{h}'); [print('  ' + f) for f in found]
                pg.close()
        b.close()
    srv.shutdown(); print(f'見つけた 数：{n}')


if __name__ == '__main__':
    main()
