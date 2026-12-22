"""初期装備の自動操作。移動しつつ近い敵を狙い、退避を優先。人間の腕前とは別の比較用。"""
from playwright.sync_api import sync_playwright
from shot import serve
import sys

TEST="""async seed=>{
 const c=__ctx,{makeRnd}=await import('./engine/core.js'),{free,sideOf}=await import('./game/field.js');
 const {enemyShots}=await import('./game/enemies.js');
 Math.random=makeRnd(seed+100);c.rnd=makeRnd(seed);
 __newRun(0); c.paused=true;
 const p=c.P,r=c.R, hp=[p.hp];
 for(let i=0;i<16000&&!p.down&&r.roll<10;i++){
   if(r.phase==='warn'){r.pick=r.cands[0];r.t=r.warn;}
   if(i%4===0){
     const {x,z}=p.pos;
     const flee=r.phase==='escape';
     let best=Infinity,tx=flee?(r.side?-6:6):0,tz=flee?z:0;
     if(!flee)for(const e of c.foesList){
       if(e.hp<=0||e.fall||e.drop>0||r.phase==='escape'&&sideOf(e.x,e.z)===r.side)continue;
       const d=Math.hypot(x-e.x,z-e.z);
       if(d>=best)continue;
       best=d;
       const a=Math.atan2(z-e.z,x-e.x)+.85;
       tx=e.x+2.25*Math.cos(a);tz=e.z+2.25*Math.sin(a);
     }
     if(best<4&&!p.spT)__special();
     const rain=c.fest?.ground.find(o=>o.id==="rain"&&!o.to); if(rain&&!flee&&p.hp<p.max*.8){tx=rain.x;tz=rain.z;}
     const danger=c.foesList.filter(e=>e.hp>0&&!e.fall&&!e.drop&&Math.hypot(x-e.x,z-e.z)<4);
     let score=-Infinity,dir=0;
     for(let j=0;j<16;j++){
       const a=j*Math.PI/8,u=Math.cos(a),v=Math.sin(a);
       let q=-Math.hypot(x+u*1.25-tx,z+v*1.25-tz);
       if(!free(x+u*.3,z+v*.3,.3))q-=15;
       if(!free(x+u*.6,z+v*.6,.3))q-=10;
       if(!free(x+u*1.25,z+v*1.25,.3))q-=2;
       if(!flee)for(const e of danger){
         const ex=x+u*1.25-e.x,ez=z+v*1.25-e.z,d=Math.hypot(ex,ez);
         q-=Math.max(0,2.1-d)*2;
         if(e.mode==='wind'||e.mode==='hit'||e.mode==='dash'){
           const ahead=ex*e.dx+ez*e.dz, offset=Math.abs(e.dx*ez-e.dz*ex);
           if(ahead>0&&offset<1&&ahead<3)q-=(1-offset)*4;
         }
       }
       if(!flee)for(const shot of enemyShots){
         const sx=shot.x-x, sz=shot.z-z;
         if(Math.abs(sx)>3||Math.abs(sz)>3)continue;
         const vx=shot.vx-u*6,vz=shot.vz-v*6;
         const t=Math.max(0,Math.min(.25,-(sx*vx+sz*vz)/(vx*vx+vz*vz+.001)));
         q-=Math.max(0,.7-Math.hypot(sx+t*vx,sz+t*vz))*5;
       }
       if(flee && sideOf(x,z)!==r.side && sideOf(x+u*1.25,z+v*1.25)===r.side)q-=30;
       if(q>score){score=q;dir=a;}
     }
     c.hold.stick.sim(Math.cos(dir+c.cam.yaw),Math.sin(dir+c.cam.yaw));
   }
   __step(1);
   if(hp.length===r.roll)hp.push(Math.round(p.hp));
 }
 return [seed,c.B.weapon,r.roll,p.why||'boss',c.kills,hp,Array.from(c.REP.loss?.sources||[]).sort((a,b)=>b[1]-a[1]).slice(0,2)];
}"""
if __name__=='__main__':
    server=serve()
    try:
        with sync_playwright() as pw:
            br=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            page=br.new_page(viewport={'width':390,'height':844})
            page.goto(f'http://127.0.0.1:{server.server_address[1]}/?dev=1')
            page.wait_for_function('window.__boot')
            page.evaluate('window.requestAnimationFrame=()=>0')
            for seed in range(1,1+int(sys.argv[1] if len(sys.argv)>1 else 6)):
                print(page.evaluate(TEST,seed),flush=True)
            br.close()
    finally:
        server.shutdown()
