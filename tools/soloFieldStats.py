"""ソロ試験の JSONL を集計。同じ群の異なる分割実行の結果は混ぜない。"""
import json
from collections import Counter, defaultdict
from statistics import mean, median
from shot import OUT
from soloField import cases, TRIM

def read(group, browser='cr'):
    files=sorted(OUT.glob(f'solo-{group}-{browser}-*.jsonl'))
    rows=[json.loads(line) for f in files for line in f.read_text().splitlines() if line]
    if not rows:
        return []
    def key(r):
        return tuple(r.get(k) for k in ('label','seed','start','style','boss','seconds','dt'))
    count=Counter(map(key,rows))
    expected=Counter(map(key,cases(group)))
    assert not count-expected, (group,'試験の重複または条件の変更')
    if group in ('matrix','route','boss'):
        # 過去の測定と同じ上限超過の構成は参考のみ。補正群が終わるまで分母に入れない。
        normal=[r for r in rows if r['label'].split('|')[-1].split(' ')[0] not in TRIM]
        rows=normal+read('legal-'+group,browser)
        print(group,'補正後',end=' ')
    paired={}
    for row in rows:
        if row.get('initial'):
            assert paired.setdefault((row['seed'],row['start']),row['initial'])==row['initial']
    print(group,len(rows),'/',sum(expected.values()),dict(Counter(r['why'] for r in rows)))
    return rows

def table(rows,key):
    grouped=defaultdict(list)
    for r in rows:
        grouped[key(r)].append(r)
    for k,v in sorted(grouped.items()):
        print(k, len(v), sum(r['why']=='limit' for r in v),
              *(round(mean(r[s] for r in v),1) for s in ('time','kills','bag','damage')))

def boss(rows,key):
    grouped=defaultdict(list)
    for r in rows:
        grouped[key(r)].append(r)
    for k,v in sorted(grouped.items()):
        times=[r['kill']-r['spawn'] for r in v if r['kill'] is not None]
        print(k,len(v),len(times),round(median(times),2) if times else '-',
              sum(r['why']=='home' for r in v))

def stats():
    print('条件・試行・制限到達・秒・撃破・拾得・HP減少')
    rows=read('matrix')
    for col in (0,1):
        table(rows,lambda r:r['label'].split('|')[col])
    for name in ('route','pairs','heal','high'):
        rows=read(name)
        table(rows,lambda r:(r['start'],r['label'].split(' ')[0],r['style']))
    for browser in ('cr','wk'):
        table(read('rate',browser),lambda r:round(1/r['dt']))
    table(read('detour','wk'),lambda r:'detour')
    print('条件・試行・撃破・討伐秒の中央値（撃破時のみ）・帰還')
    rows=read('boss')
    boss(rows,lambda r:r['start']+1)
    boss(rows,lambda r:(r['start']+1,r['kind']))
    boss(rows,lambda r:r['label'].split(' ')[0])
    boss(read('gate'),lambda r:r['kind'])
    boss(read('extended'),lambda r:r['label'].split(' ')[0])
    for group in ('full','soak'):
        for r in read(group):
            print(r['label'],r['seed'],r['time'],r['roll'],r['why'],r['kills'],r['bag'],r['got'])
    for browser in ('cr','wk'):
        rows=read('cycles',browser)
        for r in rows[9::10]:
            print(r['seed'],r['mem'][:5],r.get('heap',{}).get('usedSize'))
        path=OUT/f'solo-view-{browser}.jsonl'
        if path.exists():
            rows=list(map(json.loads,path.read_text().splitlines()))
            print(browser,len(rows),Counter(tuple(c[:2]) for r in rows for c in r['clashes']),
                  Counter(k for r in rows for k in r['outside']))

if __name__=='__main__':
    stats()
