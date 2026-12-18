"""解放できる 物 ぜんぶを 1つずつ 装備して、ロール 0 と 30 の 戦闘を 24秒ずつ 早回し（例外・コンソールの エラー・たおれた 回を 出す）。
python3 tools/itemSweep.py [part parts]（ぜんぶで 約 15分・分けて 回す ときは 0 4 など）→ tools/out/itemSweep.jsonl"""
import json, sys, time, pathlib, subprocess
repo = pathlib.Path(__file__).resolve().parent.parent
part, parts = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, 1)
sys.path.insert(0, str(repo / 'tools'))
from playwright.sync_api import sync_playwright
from shot import serve, OUT
OUT.mkdir(exist_ok=True); out = OUT / 'itemSweep.jsonl'
ids = json.loads(subprocess.check_output(['node', '-e', """
Promise.all([import('./game/data/gear.js'),import('./game/data/kit.js'),import('./game/build.js')]).then(([g,k])=>{
const o=[];for(const id in g.GEAR)o.push([g.GEAR[id].slot,id]);
for(const id in k.CUSTOMS)o.push(['custom',id]);for(const id in k.SKILLS)o.push(['skill',id]);for(const id in k.SPECIALS)o.push(['special',id]);
console.log(JSON.stringify(o))})"""], cwd=repo))
def build(slot, id):
    b = dict(weapon='ironSword', armor='cloth', acc=[None, None], custom=[], skills=[], special='blast', tree=[])
    if slot in ('weapon', 'armor', 'special'): b[slot] = id
    elif slot == 'acc': b['acc'] = [id, None]
    elif slot == 'custom': b['custom'] = [id]
    else: b['skills'] = [id]
    return b
js = (repo / 'tools/soloField.js').read_text()
a = 'healed:last.healed'; assert js.count(a) == 1
js = js.replace(a, 'fires:last.fires,max:p.max,healed:last.healed')
server = serve()
try:
    with sync_playwright() as pw, open(out, 'w') as f:
        br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = br.new_page(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{server.server_port}/index.html?dev=1', timeout=90000)
        pg.wait_for_function('window.__ctx && window.__boot', timeout=90000)
        pg.evaluate(js)
        t0 = time.monotonic(); n = 0
        bad = 0
        for i, (slot, id) in enumerate(ids):
            if i % parts != part: continue
            for start in (0, 30):
                j = dict(label=id, build=build(slot, id), seed=11 + i, start=start, seconds=24, style='orbit', render=11)
                row = dict(slot=slot, id=id, start=start)
                try:
                    r = pg.evaluate('a=>fieldTest(a)', j)
                    row.update(kills=r['kills'], why=r['why'], fires=r.get('fires'), hp=r['hp'], max=r['max'], damage=r['damage'], healed=r['healed'], barrier=r['barrier'])
                except Exception as e:
                    row['error'] = str(e)[:300]
                if errors: row['console'] = errors[:3]; errors.clear()
                if 'error' in row or 'console' in row: bad += 1; print('NG', json.dumps(row, ensure_ascii=False)[:400], flush=True)
                print(json.dumps(row, ensure_ascii=False), file=f, flush=True); n += 1
        print('done', n, 'NG', bad, round(time.monotonic() - t0), flush=True)
        br.close()
        assert not bad
finally:
    server.shutdown()
