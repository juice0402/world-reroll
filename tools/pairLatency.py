"""敵のまとめと見失いの検査。python3 tools/pairLatency.py [--webkit]。通信先は不要。"""
import sys
from playwright.sync_api import sync_playwright
from shot import serve

probe = """async () => {
  const F = await import('/game/net/foes.js');
  const { unpackFoes, FLAG } = await import('/game/net/pack.js');
  const { NET } = await import('/game/data/net.js');
  const check = (cond, name) => { if (!cond) throw Error(name); };
  const c = __ctx;
  c.paused = true;
  F.resetFoes(null);
  __wave(0, 8);
  F.hostScan([], 1);
  const e = c.foesList.find(o => o.id && o.hp > 0 && o.pk && o.d.act !== 'idle');
  check(e, '対象');
  e.pk.aggro = true; e.drop = 0;
  const pack = () => F.hostSnap({run: 1, gen: 0, ev: 1, gauge: 0});
  const get = b => unpackFoes(b).list.find(o => o.id === e.id);
  const buf = pack(), first = get(buf);
  e.x++; e.pk.aggro = false;
  const calm = Array.from({length: NET.idleEvery}, () => get(pack())).filter(Boolean);
  check(calm.length === 1 && !(calm[0].flags & FLAG.aggro), '待機の送信間隔');
  check(get(buf).x === first.x && (first.flags & FLAG.aggro), '送信済みの内容を保つ');
  const snap = (...list) => F.guestSnap({h:{ack:0}, list});
  F.resetFoes(null);
  e.snapAt = 0; e.pend = 0;
  F.tickFoes(NET.idleEvery / NET.foeHz);
  snap(first);
  check(e.gap === 1 / NET.foeHz, '戦闘開始で待機中の間隔を引きずらない');
  e.kx = e.kz = 0;
  F.guestStep(e, e.gap);
  check(Math.abs(e.x-first.x)<1e-6, '目標へ到達');
  // 遅れがあっても予兆・突進の位置に歩行中の待ち時間を足さない
  F.tickFoes(2 / NET.foeHz);
  snap({...first,mode:0,flags:FLAG.aggro});
  check(e.gap > 1 / NET.foeHz, '歩行中の揺れに追従');
  for(const flags of [FLAG.tell,FLAG.aim,FLAG.frz,0]){
    F.tickFoes(2 / NET.foeHz);
    snap({...first,flags:FLAG.aggro|flags,mode:flags?0:4});
    check(e.gap === 1 / NET.foeHz, '攻撃と凍結は遅らせない');
  }
  // 実際の一覧から1体だけ除き、その番号のまとめを流す
  c.foesList.splice(c.foesList.indexOf(e), 1);
  check(snap(...calm) === 1, '初回で再同期しない');
  for(let i=1;i<NET.idleEvery;i++) check(snap() === 0, '待機の空き');
  check(snap(...calm) >= 5, '同じ待機個体が消えたままなら再同期');
  F.guestGone(e.id);
  for(let i=0;i<5;i++) check(snap(first) === i+1, '戦闘個体と消滅通知');
  F.resetFoes(null);
  for(let i=0;i<15;i++) check(snap({...first,id:64000+i}) === 1, '別個体の単発を合算しない');
  snap(first);
  for(let i=0;i<NET.idleEvery;i++) snap();
  check(snap(first) === 1, '古い抜けは破棄');
  F.guestKill(first.id, 0, 0, 0);
  check(snap(first) === 0, '撃破済みでは要求しない');
}"""

server = serve()
try:
    with sync_playwright() as pw:
        br = (pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv
              else pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']))
        page = br.new_page(viewport={'width': 390, 'height': 844})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/?scene=start&dev=1')
        page.wait_for_function('window.__boot && window.__ctx')
        page.evaluate(probe)
        assert not errors, errors
        br.close()
        print('OK 敵の位置と再同期')
finally:
    server.shutdown()
