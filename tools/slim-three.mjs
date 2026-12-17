// three.js を小さくする：engine/ と game/ で使っている T.〇〇 だけを1つのファイルにまとめて縮める
// 使い方：cd tools && npm i && node slim-three.mjs
// 出力：assets/three.<中身の印>.js（前の three.*.js は消す）と、engine/core.js の import の行を書きかえる
// 新しい three の部品（T.〇〇）を使ったら、もう一度これを走らせる（走らせないと、その部品は undefined）
import { readFileSync, writeFileSync, readdirSync, unlinkSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
const names = new Set();
for (const f of [...walk(join(ROOT, 'engine')), ...walk(join(ROOT, 'game'))]) {
  for (const m of readFileSync(f, 'utf8').matchAll(/\bT\.([A-Za-z_][A-Za-z0-9_]*)/g)) names.add(m[1]);
}
const THREE = await import('three');   // T という 名前の べつの 変数（T.length など）を 拾わない ように、three に ある 名前だけ
const list = [...names].filter(n => n in THREE).sort();
const out = await build({
  stdin: { contents: `export { ${list.join(', ')} } from 'three';`, resolveDir: join(ROOT, 'tools'), loader: 'js' },
  bundle: true, format: 'esm', minify: true, treeShaking: true, legalComments: 'inline', target: 'es2020', write: false,
});
const code = out.outputFiles[0].text, hash = createHash('sha256').update(code).digest('hex').slice(0, 8), name = `three.${hash}.js`;
for (const f of readdirSync(join(ROOT, 'assets'))) if (/^three\..*\.js$/.test(f) && f !== name) unlinkSync(join(ROOT, 'assets', f));
writeFileSync(join(ROOT, 'assets', name), code);
const core = join(ROOT, 'engine', 'core.js');
writeFileSync(core, readFileSync(core, 'utf8').replace(/from '\.\.\/assets\/three[^']*'/, `from '../assets/${name}'`));
console.log(`assets/${name}  ${(code.length / 1024).toFixed(0)}KB  部品${list.length}こ：${list.join(' ')}`);
