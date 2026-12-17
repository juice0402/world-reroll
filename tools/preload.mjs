// 読みこみを 速く：index.html に modulepreload の 行を 書く（game/main.js から たどれる モジュール ぜんぶ）
// なぜ：import は 1段ずつ しか 見つからない（main.js → その 中の import → …で 5段）。先に ぜんぶ 知らせると、まとめて 取りに いける
// 使い方：node tools/preload.mjs（点検だけ・ずれて いたら 終わりの コード 1）／node tools/preload.mjs --write（書きかえる）
// いつ：.js の ファイルを 足した・消した・import を 変えた とき（check が 落ちる ので 気づく）
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENTRY = 'game/main.js', OPEN = '<!-- preload:begin（node tools/preload.mjs --write が 書く・手で 直さない） -->', CLOSE = '<!-- preload:end -->';
const IMPORT = /(?:^|\n)\s*(?:import|export)\s[^'"\n;]*?from\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;

const depth = new Map([[ENTRY, 0]]), queue = [ENTRY];
while (queue.length) {
  const f = queue.shift(), src = readFileSync(join(ROOT, f), 'utf8');
  for (const m of src.matchAll(IMPORT)) {
    const t = posix.normalize(posix.join(posix.dirname(f), m[1] || m[2]));
    if (!depth.has(t)) { depth.set(t, depth.get(f) + 1); queue.push(t); }
  }
}
// 大きい three を 先に・あとは 浅い 順（main.js は script の 行が 取るので 入れない）
const list = [...depth.keys()].filter(f => f !== ENTRY).sort((a, b) => (b.startsWith('assets/') - a.startsWith('assets/')) || depth.get(a) - depth.get(b) || (a < b ? -1 : 1));
const block = [OPEN, ...list.map(f => `<link rel="modulepreload" href="${f}">`), CLOSE].join('\n');

const file = join(ROOT, 'index.html'), html = readFileSync(file, 'utf8');
const a = html.indexOf(OPEN), b = html.indexOf(CLOSE);
let next;
if (a >= 0 && b > a) next = html.slice(0, a) + block + html.slice(b + CLOSE.length);
else {
  const at = html.indexOf('</head>'); if (at < 0) { console.error('index.html に </head> が ない'); process.exit(1); }
  next = html.slice(0, at) + block + '\n' + html.slice(at);
}
if (!process.argv.includes('--write')) {
  if (next !== html) { console.error('modulepreload の 行が ずれている → node tools/preload.mjs --write'); process.exit(1); }
  console.log(`preload OK ${list.length}`);
} else {
  if (next !== html) writeFileSync(file, next);
  console.log(`preload ${list.length} 本（${next !== html ? '書きかえた' : 'そのまま'}）`);
}
