#!/usr/bin/env node
// 工房・アプリに 出す 版を 作る：game/ と engine/ の モジュールを 1本に まとめて ちぢめる
// 使い方：cd tools && npm i（1回だけ・esbuild）→ node tools/bundle/build.mjs [出す フォルダ] [--ref <main の コミット>]
// 出る 物（出口の 形は main と 同じ＝index.html＋assets/・code-rules.md の D）：
//   index.html                 main の index.html から 作る（スタイルと スクリプトの 行だけ 入れかえる・body は その まま）
//   assets/app.<印>.js         game/main.js から たどれる モジュール ぜんぶ（three は 入れない＝assets/three.<印>.js を その まま 読む）
//   assets/app.<印>.css        index.html の スタイルの 行を 上から 順に つないだ 物
//   assets/boot.<印>.js        game/boot.js（よみこみの 見はり・ふつうの script）
//   assets/…                   のこりの assets/（曲・アイコン・three）は 中身を 変えずに 写す
// main の ファイルは 何も 書きかえない。出した 物は 手で 直さない（直すのは game/ と engine/）
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const refAt = args.indexOf('--ref'), REF = refAt < 0 ? '' : args[refAt + 1] || '';
const OUT = resolve(args.find((a, i) => !a.startsWith('--') && i !== refAt + 1) || join(ROOT, 'tools', 'out', 'bundle'));
if (OUT === ROOT || ROOT.startsWith(OUT)) throw new Error('出す フォルダが リポジトリの 上に なって いる：' + OUT);
const TARGET = ['es2020', 'safari14'];
const mark = s => createHash('sha256').update(s).digest('hex').slice(0, 8);
const kb = n => (n / 1024).toFixed(0) + 'KB';
const size = d => readdirSync(d).reduce((n, f) => { const p = join(d, f), s = statSync(p); return n + (s.isDirectory() ? size(p) : s.size); }, 0);
const count = d => readdirSync(d).reduce((n, f) => { const p = join(d, f); return n + (statSync(p).isDirectory() ? count(p) : 1); }, 0);

let html = readFileSync(join(ROOT, 'index.html'), 'utf8');

// 1) スタイル：index.html に 書いて ある 順に つなぐ（順番で 勝ち負けが 決まる 所が ある）
const cssFiles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">\n?/g)].map(m => m[1]);
if (!cssFiles.length) throw new Error('index.html に スタイルの 行が ない');
const cssRaw = cssFiles.map(f => readFileSync(join(ROOT, f), 'utf8')).join('\n');
if (/url\(|@import/.test(cssRaw)) throw new Error('スタイルの 中に url( か @import が ある（場所が 変わるので、まとめ方を 足してから）');
const css = (await transform(cssRaw, { loader: 'css', minify: true, target: TARGET })).code;

// 2) モジュール：three だけ 外に のこす（めったに 変わらないので、版を 上げても 読み直さなくて すむ）
const threeName = readdirSync(join(ROOT, 'assets')).find(f => /^three\.[0-9a-f]+\.js$/.test(f));
if (!threeName) throw new Error('assets/three.<印>.js が ない');
const out = await build({
  entryPoints: [join(ROOT, 'game', 'main.js')], bundle: true, format: 'esm', minify: true, target: TARGET,
  legalComments: 'none', write: false, metafile: true, logLevel: 'warning',
  plugins: [{ name: 'three-outside', setup(b) { b.onResolve({ filter: /assets\/three\.[0-9a-f]+\.js$/ }, () => ({ path: './' + threeName, external: true })); } }],
});
const js = out.outputFiles[0].text;
const modules = Object.keys(out.metafile.inputs).length;
// まとめた あとは 場所が assets/ に なる。import.meta.url から たどる 道は「1つ 上の assets/」だけ 同じ 所を さす
for (const [f, info] of Object.entries(out.metafile.inputs)) {
  const src = readFileSync(join(ROOT, f), 'utf8');
  for (const m of src.matchAll(/new URL\(\s*(['"`])([^'"`]*)\1[^)]*import\.meta\.url/g)) {
    if (!m[2].startsWith('../assets/') || dirname(f).includes('/')) throw new Error(`${f}：import.meta.url から「${m[2]}」を たどって いる（まとめると 場所が ずれる）`);
  }
  void info;
}

// 3) よみこみの 見はり（ふつうの script・モジュールより 先に 動く）
const boot = (await transform(readFileSync(join(ROOT, 'game', 'boot.js'), 'utf8'), { loader: 'js', minify: true, target: TARGET })).code;

// 4) 出す フォルダを 作りなおす（古い 印の ファイルを のこさない）
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'assets'), { recursive: true });
cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
const names = { js: `app.${mark(js)}.js`, css: `app.${mark(css)}.css`, boot: `boot.${mark(boot)}.js` };
writeFileSync(join(OUT, 'assets', names.js), js);
writeFileSync(join(OUT, 'assets', names.css), css);
writeFileSync(join(OUT, 'assets', names.boot), boot);

// 5) index.html：スタイルと スクリプトの 行だけ 入れかえる
const once = (re, to, what) => { if (!re.test(html)) throw new Error('index.html の 形が 変わった：' + what); html = html.replace(re, to); };
html = html.replace(/<link rel="stylesheet" href="[^"]+">\n?/g, '');
html = html.replace(/<link rel="modulepreload" href="(?:game|engine)\/[^"]+">\n?/g, '');   // 先読みの かこみの 外に ある 行（game/main.js）
once(/<!-- preload:begin[\s\S]*?<!-- preload:end -->\n?/,
  `<!-- 自動で 作る ファイル・手で 直さない（node tools/bundle/build.mjs・元は main${REF ? ' ' + REF.slice(0, 7) : ''} の index.html と game/・engine/） -->\n` +
  (REF ? `<meta name="reroll-build" content="${REF}">\n` : '') +
  `<link rel="stylesheet" href="assets/${names.css}">\n<link rel="modulepreload" href="assets/${names.js}">\n<link rel="modulepreload" href="assets/${threeName}">\n`, '先読みの 行');
once(/<script src="game\/boot\.js"><\/script>/, `<script src="assets/${names.boot}"></script>`, 'boot.js の 行');
once(/<script type="module" src="game\/main\.js"><\/script>/, `<script type="module" src="assets/${names.js}"></script>`, 'main.js の 行');
const left = html.match(/(?:src|href)="(?:game|engine)\/[^"]*"/g);
if (left) throw new Error('index.html に game/ か engine/ を 読む 行が のこって いる：' + left.join(' '));
writeFileSync(join(OUT, 'index.html'), html);

// 6) たしかめ：index.html が 読む 物が ぜんぶ ある・まとめた 物の 中の assets/ の 道が ぜんぶ ある
const miss = [];
for (const m of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) if (!/^[a-z]+:/.test(m[1]) && !existsSync(join(OUT, m[1]))) miss.push(m[1]);
for (const m of js.matchAll(/["'`](assets\/[A-Za-z0-9_./-]+\.[a-z0-9]+)["'`]/g)) if (!existsSync(join(OUT, m[1]))) miss.push(m[1]);
if (miss.length) throw new Error('出した フォルダに ない 物を 読んで いる：' + [...new Set(miss)].join(' '));

const srcBytes = Object.values(out.metafile.inputs).reduce((n, i) => n + i.bytes, 0);
console.log(`出した 所：${OUT}`);
console.log(`モジュール ${modules}本 ${kb(srcBytes)} → assets/${names.js} ${kb(js.length)}／スタイル ${cssFiles.length}本 ${kb(cssRaw.length)} → assets/${names.css} ${kb(css.length)}／${basename(names.boot)} ${kb(boot.length)}／index.html ${kb(html.length)}`);
console.log(`ぜんぶで ${count(OUT)}ファイル ${(size(OUT) / 1048576).toFixed(1)}MB（うち 曲 ${(size(join(OUT, 'assets', 'bgm')) / 1048576).toFixed(1)}MB）`);
