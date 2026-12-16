"""通常敵の新旧描画を同じ入力で比べる。描画準備のCPU時間と配列のバイト数のみ。"""
from playwright.sync_api import sync_playwright
from shot import serve

CHECK = """async () => {
  const {T} = await import('/engine/core.js');
  const {createSwarm} = await import('/engine/swarm.js');
  const {FOES,FOE_IDS,foeFrames} = await import('/game/data/foes.js');
  const {foeParts} = await import('/game/foelook.js');
  const {makeFoeBatch} = await import('/game/foeBatch.js');
  const defs = FOE_IDS.map(k=>FOES[k]).filter(d=>!d.boss);
  const old = new T.Scene(), scene = new T.Scene(), cap = 420;
  const groups = defs.map(d=>createSwarm(old,foeParts(d),d.cap || cap,{mask:true,order:'YXZ'}));
  const batch = makeFoeBatch(scene,cap);
  if (scene.children.length) throw Error('起動時の確保');
  function bytes(sc) {
    return sc.children.reduce((n,o)=>n+o.instanceMatrix.array.byteLength+o.instanceColor.array.byteLength,0);
  }
  function draw(shared,rows) {
    if (shared) batch.begin(rows.length);
    else for (const g of groups) g.begin();
    for (const {i,x,pal,f,flash} of rows) {
      if (shared) batch.put(defs[i],x,1,2,.7,.92,1.13,pal,flash,.23,-.4,f);
      else groups[i].put(x,1,2,.7,.92,1.13,.92,pal,flash,.23,-.4,f);
    }
    if (shared) batch.end();
    else for (const g of groups) g.end();
  }
  const poses = [];
  defs.forEach((d,i)=>foeFrames(d).forEach((_,f)=>{
    poses.push({i,x:i,pal:d.pal,f,flash:0},{i,x:-i,pal:{...d.pal,a:0x1144cc},f,flash:.45});
  }));
  draw(false,poses);
  draw(true,poses);
  const mesh = scene.children[0];
  let at = 0;
  for (const o of old.children) {
    for (const key of ['instanceMatrix','instanceColor']) {
      const a = o[key], b = mesh[key];
      for (let i=0;i<o.count*a.itemSize;i++) {
        if (a.array[i] !== b.array[at*a.itemSize+i]) throw Error(key+' '+at+' '+i);
      }
    }
    at += o.count;
  }
  if (at !== mesh.count) throw Error('箱の数');
  const rows = Array.from({length:200},(_,n)=>poses[n%poses.length]);
  const samples = [[],[]];
  for (let i=0;i<10;i++) {
    for (const j of i%2 ? [0,1] : [1,0]) {
      const t = performance.now();
      for (let k=0;k<20;k++) draw(j,rows);
      if (i>=3) samples[j].push((performance.now()-t)/20);
    }
  }
  const result = {types:defs.length,poses:poses.length,boxes:at,bytes:[bytes(old),bytes(scene)],
    ms200:samples.map(a=>a.sort((a,b)=>a-b)[3])};
  if (bytes(scene)>=bytes(old)) throw Error('配列容量');
  const max = poses.reduce((a,b)=>foeFrames(defs[a.i])[a.f].length>foeFrames(defs[b.i])[b.f].length?a:b);
  const n = foeFrames(defs[max.i])[max.f].length;
  for (const count of [cap,cap+1,0,1]) {
    draw(true,Array(count).fill(max));
    if (scene.children.length!==1 || scene.children[0].count!==count*n ||
      scene.children[0].instanceMatrix.count<count*n || scene.children[0].visible!==!!count) throw Error('増減 '+count);
  }
  return result;
}"""

if __name__ == '__main__':
    server = serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            page = browser.new_page()
            page.goto(f'http://127.0.0.1:{server.server_port}/game/')
            print(page.evaluate(CHECK))
            browser.close()
    finally:
        server.shutdown()
