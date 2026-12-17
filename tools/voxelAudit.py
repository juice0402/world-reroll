#!/usr/bin/env python3
"""ボクセルの アイコンの つきぬけ 点検：品ごとの 部品（IVAR・VARIANT）が、もとの 形を ぬりかえて 反対がわにも 出ている 所を 探す
（12/17 しょーくん「太陽のこはく、下 貫通してない？」＝光の 線が 台を つきぬけていた）
使い方:  python3 tools/voxelAudit.py   … わざとの 物（OK の 表）の ほかに 見つかったら 一覧を 出して 終わりの コード 1
直し方:  部品の 線を 短く する／b.soft = 1 で もとの こまを ぬりかえない（game/volume.js）／わざとなら 下の OK に 足す
"""
import sys, json, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from playwright.sync_api import sync_playwright
from shot import serve
# わざと つきぬける 物：刺さった 剣・矢の じく・輪の 上の 石や 炎・紋章・ひも など（12/17 に 3方向の 絵で 見た）
OK = set('sandFort sandCrossbow frostRing keen arcane lifebond magma windStep streamShot thunderRing emberRing lifeRing critWave magmaShell emberCrown elderRing gravityOrb choirHorn'.split())
JS=r"""async ()=>{
const [im,vo,vs,vv,iv,gear,wp,vol]=await Promise.all(['/game/data/iconmodels.js','/game/data/volumes.js','/game/data/volshapes.js','/game/data/volvariants.js','/game/data/voliconvars.js','/game/data/gear.js','/game/data/weapons.js','/game/volume.js'].map(u=>import(u)));
const GEAR=gear.GEAR,out={};
const K=(x,y,z)=>(x+128)*65536+(y+128)*256+(z+128);
const N26=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)if(a||b||c)N26.push([a,b,c]);
function comps(set,cells){const seen=new Set(),res=[];for(const k of set){if(seen.has(k))continue;const q=[k],g=[];seen.add(k);while(q.length){const c=q.pop();g.push(c);const [x,y,z]=cells.get(c);for(const [a,b,d] of N26){const n=K(x+a,y+b,z+d);if(set.has(n)&&!seen.has(n)){seen.add(n);q.push(n);}}}res.push(g);}return res;}
function check(A,B){const pos=new Map(),neu=new Set(),ow=new Set();
  for(const [k,c] of B.map){pos.set(k,c);const a=A.map.get(k);if(!a)neu.add(k);else if(a[3]!==c[3]){neu.add(k);ow.add(k);}}
  const res=[];for(const g of comps(neu,pos)){const o=g.filter(k=>ow.has(k));if(!o.length)continue;const add=new Set(g.filter(k=>!ow.has(k)));if(!add.size)continue;
    const parts=comps(add,pos).filter(p=>p.length>=1);if(parts.length>=2){const c=g.map(k=>pos.get(k));const mid=[0,1,2].map(i=>Math.round(c.reduce((s,v)=>s+v[i],0)/c.length));
      const owc={};for(const k of o){const h=A.map.get(k)[3].toString(16);owc[h]=(owc[h]||0)+1;}
      res.push({at:mid,ow:o.length,parts:parts.map(p=>p.length),owc});}}
  return res;}
for(const id of Object.keys(im.ICON_OF)){const e=im.ICON_OF[id],kind=e[0];let A,B;
  if(kind==='weapon'){if(!GEAR[id])continue;const w=wp.WEAPONS[GEAR[id].kind].model,W=vo.WICON[w];if(!W)continue;const L=vo.WLOOK[id];if(!L||!vv.VARIANT[id])continue;const n=L.vol||W[0];A=vol.volCells(n,{...W[2],...L});B=vol.volCells(n,{...W[2],...L,v:id});}
  else if(vs.SHAPES[kind]&&iv.IVAR[id]){A=vol.volCells(kind,{c:e[1]??0xe2bf6a});B=vol.volCells(kind,{c:e[1]??0xe2bf6a,iv:id});}
  else continue;
  const r=check(A,B);if(r.length)out[id]={kind,r};}
return out;}"""
srv=serve()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(); pg.on('pageerror',lambda e:print('ERR',str(e)[:200]))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1'); pg.wait_for_function('window.__ctx&&window.__boot',timeout=90000)
    r=pg.evaluate(JS); b.close()
bad = {k: v for k, v in r.items() if k not in OK}
for k, v in bad.items(): print(k, v['kind'], json.dumps(v['r'])[:260])
print('ボクセルの つきぬけ 点検 OK（わざとの 物 %d）' % len(r) if not bad else 'つきぬけ %d' % len(bad)); sys.exit(1 if bad else 0)
