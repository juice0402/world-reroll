"""当たった 手ごたえ（game/hitFeel.js・dmgNum.js・bits.js の のこる かけら）の 点検。

見るもの:
 1. 見た目だけ：手ごたえを 出しても、敵と 自分の 戦いの 数（位置・HP・はじかれ・状態…）が 1つも 変わらない・戦闘の 乱数（Math.random）を 1回も 使わない
 2. 上限：数字・のこる かけら・1こまの 火花が、どれだけ 当てても 上限を こえない
 3. 片づけ：当たりが 止まると 敵の ずれと つぶれが 0 に もどる・のこった かけらは 時間で 消える・くずれた 側の かけらは 落ちる
 4. 設定の「ダメージ数字」を 切ると 数字が 出ない
 5. 重さ：たくさん 当たる 戦いの 1こまの 計算（手ごたえ あり と なし）

使い方:  python3 tools/feelCheck.py [--web]
"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve
from soloField import launch

# Math.random が 何回 呼ばれたかを 数える
COUNTED = "(()=>{const r=Math.random;window.__rand=0;Math.random=()=>{__rand++;return r()}})()"
LOAD = """async()=>{
  window.M={};for(const f of ['state','enemies','bits','dmgNum','hitFeel','proc','build','roll','field','festivalBudget'])M[f]=await import('/game/'+f+'.js');
  const tune=await import('/game/data/tune.js');window.TUNE=tune.TUNE;window.CLARITY=tune.CLARITY;window.FEEL=(await import('/game/data/feel.js')).FEEL;window.c=M.state.ctx;
}"""
FIGHT = "c.P.iT=1e9;c.noFest=true;c.P.pos.set(-3,0,4);M.enemies.wave(0,36);M.enemies.wave(1,24);for(const e of M.enemies.foes)if(e.pk)e.pk.aggro=true;"
# 手ごたえが 書く 欄（これ いがいは 変わっては いけない）
OWN = "['hx0','hz0','hT','hA','hD','hJ','hV','hQ','hL','fx','fz','fs','fq','num']"
PURE = """()=>{
  const own=new Set(""" + OWN + """), snap=o=>JSON.stringify(o,(k,v)=>own.has(k)||k==='swHold'||typeof v==='object'&&v&&k&&!Array.isArray(v)&&k!=='pos'?undefined:typeof v==='number'?Math.round(v*1e6)/1e6:v);
  const L=M.enemies.foes.filter(e=>e.hp>0&&!e.d.loot).slice(0,12), P=c.P, shake=c.shake;
  const before=L.map(snap), me=snap(P), r0=__rand, b0=M.bits.bitCount();
  let i=0;
  for(const e of L){ const o={src:'atk',depth:i%3?0:1,origin:i%4?'w':'sp',kx:i%2?1.5:0,kz:i%2?0:0,elem:['none','ice','poison','fire'][i%4],proj:i%5===0,summon:i%6===0,accent:i%7===0};
    M.hitFeel.feel(e,o,i%2===0,false,10+i*7); i++; }
  const shown=M.dmgNum.numCount();
  for(let k=0;k<60;k++){ M.hitFeel.updFeel(1/60); M.dmgNum.updNums(1/60); }
  const after=L.map(snap), bad=[];
  for(let k=0;k<L.length;k++) if(before[k]!==after[k]) bad.push(L[k].k);
  return {n:L.length,bad,me:me===snap(P),rand:__rand-r0,made:M.bits.bitCount()-b0,shown,nums:M.dmgNum.numCount(),moved:L.filter(e=>Math.abs(e.fs-1)>.001||e.hL).length}}"""


def battle(b, url, knobs, steps=420):
    pg = b.new_page(viewport=dict(width=390, height=844))
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.add_init_script(COUNTED)
    pg.set_default_timeout(90000)
    pg.goto(url); pg.wait_for_function('window.__boot')
    js = pg.evaluate
    js(LOAD)
    peak = js("([k,n])=>{Object.assign(TUNE,k);c.useBuild('plain');c.paused=true;" + FIGHT + """
      let num=0,rest=0,bits=0,live=0;const t0=performance.now();
      for(let i=0;i<n;i++){__step(1,1/60);num=Math.max(num,M.dmgNum.numCount());rest=Math.max(rest,M.bits.restCount());bits=Math.max(bits,M.bits.bitCount());live=Math.max(live,M.hitFeel.feelCount())}
      return {num,rest,bits,live,ms:(performance.now()-t0)/n,kills:c.kills}}""", [knobs, steps])
    st = {'kills': peak.pop('kills')}
    assert not errors, errors[:3]
    return pg, st, peak


def main():
    srv = serve()
    url = f'http://127.0.0.1:{srv.server_port}/index.html?dev=1'
    off = dict(feelStop=0, feelSpark=0, feelChip=0, feelNum=0)
    on = dict(feelStop=1, feelSpark=1, feelChip=1, feelNum=1)
    try:
        with sync_playwright() as pw:
            b = launch(pw, '--web' in sys.argv)
            p0, s0, k0 = battle(b, url, off)
            p1, s1, k1 = battle(b, url, on)
            assert s1['kills'] > 3, f'戦って いない: {s1}'
            # 1. 見た目だけ：手ごたえを じかに 呼んで、戦いの 数と 乱数に さわらない ことを 見る
            pure = p1.evaluate(PURE)
            print(f"1 {pure['n']}体に 手ごたえ：変わった 敵 {pure['bad']}・自分 {'同じ' if pure['me'] else '変わった'}・Math.random {pure['rand']}回・出た かけら {pure['made']}・数字 {pure['shown']} → 1秒 あと {pure['nums']}", flush=True)
            assert pure['n'] >= 8 and not pure['bad'] and pure['me'] and pure['rand'] == 0, f'手ごたえが 戦いの 数か 乱数に さわった: {pure}'
            assert pure['shown'] > 0 and pure['nums'] == 0 and pure['moved'] == 0, f'数字が 出て いない か、片づいて いない: {pure}'
            # 2. 上限
            print(f"2 いちばん 多い とき：数字 {k1['num']}・のこる かけら {k1['rest']}・かけら ぜんぶ {k1['bits']}・動いて いる 敵 {k1['live']}", flush=True)
            assert 0 < k1['num'] <= p1.evaluate('FEEL.num.cap[0]'), k1
            assert 0 < k1['rest'] <= p1.evaluate('FEEL.restCap[0]') + 8, k1
            assert k0['num'] == 0 and k0['rest'] == 0 and k0['live'] == 0, f'切ったのに 出た: {k0}'
            js = p1.evaluate
            # どっと 当てる：60体に 1こまで 10回ずつ
            burst = js("""()=>{const L=M.enemies.foes.filter(e=>e.hp>0);for(const e of L)e.hp=e.max=1e7;const b0=M.bits.bitCount();
              for(let r=0;r<10;r++)for(const e of L)M.proc.dmgFoe(e,5+r,{src:'atk',depth:0,origin:'w',kx:1,kz:0});
              const made=M.bits.bitCount()-b0;__step(1,1/60);return {foes:L.length,made,num:M.dmgNum.numCount(),live:M.hitFeel.feelCount()}}""")
            print(f"2 どっと 当てた：{burst}", flush=True)
            per = js('FEEL.perFrame[0]*(1+FEEL.sparksHeavy+FEEL.chipsHit)')
            assert burst['num'] <= js('FEEL.num.cap[0]') and burst['made'] <= per, f'1こまの 上限を こえた（上限 {per}）: {burst}'
            # 3. 片づけ
            after = js("""()=>{for(const e of M.enemies.foes){e.frz=99}c.P.atkT=1e9;__step(120,1/60);
              let off=0;for(const e of M.enemies.foes)off=Math.max(off,Math.abs(e.fx||0),Math.abs(e.fz||0),Math.abs((e.fs||1)-1),Math.abs((e.fq||1)-1));
              return {off,live:M.hitFeel.feelCount(),num:M.dmgNum.numCount()}}""")
            print(f"3 2秒 あと：{after}", flush=True)
            assert after['off'] < 1e-6 and after['live'] == 0 and after['num'] == 0, after
            rest = js("""()=>{const P=c.P.pos;M.bits.clearBits();M.festivalBudget.resetBudget();for(let i=0;i<30;i++)M.bits.chip(P.x+(i%6)*.06,.5,P.z+((i/6)|0)*.06,0,2,0,0xff8800,.15,3,1);__step(90,1/60);const a=M.bits.restCount();
              const side=M.field.sideOf(P.x,P.z);M.bits.fallChips(1-side);__step(2,1/60);const keep=M.bits.restCount();M.bits.fallChips(side);__step(60,1/60);return [a,keep,M.bits.restCount()]}""")
            print(f"3 のこる かけら：置いた あと {rest[0]}・むこうの 側が くずれた あと {rest[1]}・こちらも くずれた あと {rest[2]}", flush=True)
            assert rest[0] >= 30 and rest[1] == rest[0] and rest[2] == 0, rest
            gone = js("()=>{const P=c.P.pos;M.bits.clearBits();M.festivalBudget.resetBudget();for(let i=0;i<10;i++)M.bits.chip(P.x+i*.05,.5,P.z,0,2,0,0xff8800,.15,1,1);__step(40,1/60);const a=M.bits.restCount();__step(90,1/60);return [a,M.bits.restCount()]}")
            assert gone[0] >= 10 and gone[1] == 0, f'のこった かけらが 時間で 消えない: {gone}'
            # 4. 設定で 数字を 切る
            none = js("""()=>{M.build.SAVE.opt=Object.assign({},M.build.SAVE.opt,{num:0});const e=M.enemies.foes.find(e=>e.hp>0);
              for(let i=0;i<5;i++)M.proc.dmgFoe(e,9,{src:'atk',depth:0,origin:'w'});__step(1,1/60);const n=M.dmgNum.numCount();M.build.SAVE.opt.num=1;return n}""")
            assert none == 0, f'設定で 切ったのに 数字が 出た: {none}'
            # 5. 重さ（1こまの 計算・描画は ふくまない）
            print(f"5 1こまの 計算：手ごたえ なし {k0['ms']:.2f}ms・あり {k1['ms']:.2f}ms（{k1['ms']-k0['ms']:+.2f}ms）", flush=True)
            assert k1['ms'] - k0['ms'] < 1.5, '手ごたえの 計算が 重い'
            b.close()
        print('OK', flush=True)
    finally:
        srv.shutdown()


if __name__ == '__main__':
    main()
