// 通常はこのリポジトリ、引数があるときは実際のアプリ設定・組み立てた Game/ も調べる。
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = dirname(dirname(fileURLToPath(import.meta.url)));
const [config, bundle = source] = process.argv.slice(2);
const dirs = ['game', 'engine', 'assets'];
if (config) {
  const app = JSON.parse(readFileSync(config, 'utf8'));
  assert.equal(app.game?.repo, 'juice0402/world-reroll', 'game.repo');
  assert.equal(app.game.file ?? 'index.html', 'index.html', 'game.file');
  assert.equal(app.origin, 'scheme', '初回の組み込みは scheme を確認。公開済みの場合は変更前に保存先の移行を検討');
  for (const dir of dirs) assert.ok(Array.isArray(app.game.extra) && app.game.extra.includes(dir), 'game.extra に必要：' + dir);
}
const files = new Set(['index.html']);
function scan(dir) {
  for (const f of readdirSync(join(source, dir), { withFileTypes: true })) {
    const path = posix.join(dir, f.name);
    if (f.isDirectory()) scan(path);
    else if (f.isFile()) files.add(path);
  }
}
dirs.forEach(scan);
const missing = [];
for (const file of files) {
  const st = statSync(join(bundle, file), { throwIfNoEntry: false });
  if (!st?.isFile() || !st.size) { missing.push(file); continue; }
  if (file.startsWith('assets/')) continue;
  const pattern = file === 'index.html' ? /<(?:link|script|img)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi
    : file.endsWith('.js') ? /(?:\bfrom\s*|\bimport\s*\(?\s*|new URL\(\s*)['"](\.{1,2}\/[^'"]+)['"]\s*(?!\s*\+)/g
    : file.endsWith('.css') ? /url\(\s*['"]?([^'")\s]+)/g : null;
  if (!pattern) continue;
  for (const [, ref] of readFileSync(join(bundle, file), 'utf8').matchAll(pattern)) {
    if (/^(?:data:|#)/.test(ref)) continue;
    const path = posix.join(posix.dirname(file), ref.split(/[?#]/)[0]);
    if (!files.has(path) || ref.startsWith('/')) missing.push(file + ' → ' + ref);
  }
}
assert.deepEqual(missing, [], '同梱ファイルまたは相対参照を確認');
console.log('iOS 同梱点検 OK', files.size, 'ファイル', config ? '設定あり' : 'ゲーム側のみ');
