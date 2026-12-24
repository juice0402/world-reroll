#!/usr/bin/env node
// 自動の 点検を 回す 道具（GitHub Actions も 手元も 同じ・Node の 標準だけ）
// 使い方：
//   node tools/ci/run.mjs quick                 文法・400行・先読み・node の 点検（tools/*.mjs）・サーバーの 単体
//   node tools/ci/run.mjs screen                画面と 部屋（tools/checks.txt）。手元の 部屋サーバー（8799）を 自分で 立てて 止める
//   node tools/ci/run.mjs screen --shard 2/8    8組に 分けた 2組目だけ（Actions が 使う・--budget 28 で 組の 持ち時間）
//   node tools/ci/run.mjs screen --only pairQr  コマンドに pairQr を ふくむ 行だけ
//   node tools/ci/run.mjs all                   quick → screen
//   node tools/ci/run.mjs screen --failed <dir> [--shards 8]  <dir> の 中の 結果（screen-*.json）で 落ちた 物と、結果の ない 組の ぜんぶを 1回ずつ（Actions が 別の 機械で 回し直す）
// 決まり：落ちたら その場で 1回だけ 回し直す（時間切れは その場では 回し直さない）。それでも 落ちたら 終わりの コード 1（Actions では、落ちた 物だけ 別の 機械で もう 1回）。記録は tools/out/ci/（<組>.json と logs/）
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, appendFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'tools', 'out', 'ci'), LOGS = join(OUT, 'logs');
const PORT = 8799, HEALTH = `http://127.0.0.1:${PORT}/v1/health`;
const LIMIT = 400, LIMIT_DIRS = ['game', 'engine', 'server/src'], CHECK_DIRS = ['game', 'engine', 'server/src', 'server/test', 'server/tools'];
const TIMEOUT = 480, QUICK_TIMEOUT = 300;   // 1本の 時間切れ（秒）
const args = process.argv.slice(2), mode = args[0] || 'all';
const opt = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const now = () => Date.now(), secs = t => Math.round((now() - t) / 100) / 10;
const slug = s => s.replace(/^(python3|node)( --test)? (tools\/|server\/tools\/)?/, '').replace(/[^A-Za-z0-9_.-]+/g, '_').slice(0, 80);

function walk(dir, ext, out = []) {
  for (const n of readdirSync(join(ROOT, dir))) {
    if (n === 'node_modules' || n === 'public' || n.startsWith('.')) continue;
    const p = `${dir}/${n}`;
    if (statSync(join(ROOT, p)).isDirectory()) walk(p, ext, out); else if (ext.some(e => n.endsWith(e))) out.push(p);
  }
  return out;
}

// 1つの コマンドを 回す（時間切れは 組ごと 止める）。出た 文字は さいごの 12,000字だけ 持つ
function sh(cmd, { timeout = TIMEOUT, cwd = ROOT, env = {} } = {}) {
  return new Promise(done => {
    const t = now(); let buf = '', over = false;
    const c = spawn('bash', ['-c', cmd], { cwd, detached: true, env: { ...process.env, CI: '1', PYTHONUNBUFFERED: '1', ...env } });
    const add = d => { buf = (buf + d).slice(-12000); };
    c.stdout.on('data', add); c.stderr.on('data', add);
    // 時間切れ：組ごと 止める。ブラウザは 別の 組に なって 生きのこる ことが ある（出口を つかんだ ままで 終わりが 来ない）ので、名前でも 止める
    const timer = setTimeout(() => { over = true; try { process.kill(-c.pid, 'SIGKILL'); } catch {} spawn('pkill', ['-KILL', '-f', 'ms-playwright|pw-browsers'], { stdio: 'ignore' }).on('error', () => {}); }, timeout * 1000);
    // 'close' では なく 'exit' で 終わりに する（のこった 子が 出口を つかんで いても 待たない）
    c.on('exit', code => { clearTimeout(timer); setTimeout(() => { c.stdout.destroy(); c.stderr.destroy(); done({ ok: code === 0 && !over, code, over, secs: secs(t), out: buf }); }, 200); });
  });
}

// 落ちたら 1回だけ 回し直す
const T0 = Date.now(), BUDGET = +(opt('--budget') || 0) * 60e3;   // --budget 分：組の 持ち時間。こえたら のこりは 回さずに「落ちた」に する（結果を のこして、別の 機械に まかせる）
async function attempt(item, o) {
  if (BUDGET && item.weight && Date.now() - T0 > BUDGET) { console.log(`× 回して いない  ${item.name}（組の 持ち時間を こえた）`); return { name: item.name, ok: false, tries: 0, secs: 0, over: true, tail: `組の 持ち時間（${opt('--budget')}分）を こえたので 回して いない`, first: '' }; }
  const runs = [];
  for (let n = 0; n < (item.once ? 1 : 2); n++) {
    // 画面の 点検の 時間切れ：めやすの 秒の 4倍（短い 物は 5分）。別の 機械での 回し直しは 6倍（8分から）
    let limit = item.weight ? Math.max(item.once ? 480 : 300, item.weight * (item.once ? 6 : 4)) : undefined;
    if (limit && BUDGET) limit = Math.min(limit, Math.max(60, (BUDGET + 9 * 60e3 - (Date.now() - T0)) / 1000));   // 機械ごと 止められる 前に 終わる ように
    const r = item.fn ? await item.fn() : await sh(item.cmd, limit ? { ...o, timeout: limit } : o);
    runs.push(r);
    appendFileSync(join(LOGS, slug(item.name) + '.log'), `\n===== ${n + 1}回目：${item.name}（${r.secs}秒・${r.ok ? 'OK' : r.over ? '時間切れ' : '落ちた'}）=====\n${r.out}\n`);
    for (const l of r.out.split('\n')) if (/^::(notice|warning) /.test(l)) console.log(l);   // 道具が 出した 注記は その まま 通す
    if (r.ok) break;
    if (r.over) { if (process.env.GITHUB_ACTIONS) console.log(`::warning title=時間切れ ${item.name}::${limit || o?.timeout || TIMEOUT}秒で 止めた（機械が おそい ときは その場では 回し直さない＝別の 機械で）`); if (item.weight) break; }
  }
  const last = runs.at(-1), res = { name: item.name, ok: last.ok, tries: runs.length, secs: Math.round(runs.reduce((a, r) => a + r.secs, 0) * 10) / 10, over: !!last.over, tail: last.ok ? '' : tail(last.out), first: runs.length > 1 ? tail(runs[0].out) : '' };
  console.log(`${res.ok ? (res.tries > 1 ? '△ 回し直しで OK' : '○') : '× 落ちた'}  ${res.secs}秒  ${item.name}`);
  if (!res.ok) console.log(res.tail.split('\n').map(l => '    ' + l).join('\n'));
  return res;
}
const tail = s => s.trim().split('\n').filter(l => l.trim()).slice(-14).map(l => l.slice(0, 300)).join('\n');

async function pool(items, size, o) {
  const res = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const k = i++; res[k] = await attempt(items[k], o); } }));
  return res;
}

function readList() {
  const lines = readFileSync(join(ROOT, 'tools', 'checks.txt'), 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  const skip = new Set(lines.filter(l => l.startsWith('skip ')).map(l => l.slice(5).trim()));
  const items = lines.filter(l => !l.startsWith('skip ')).map(l => { const m = l.match(/^(\d+)\s+(.+)$/); if (!m) throw new Error('tools/checks.txt の 形が ちがう：' + l); return { weight: +m[1], cmd: m[2], name: m[2] }; });
  return { items, skip };
}

// ── quick：画面を 開かない 点検
async function syntax() {
  const t = now(), files = CHECK_DIRS.flatMap(d => walk(d, ['.js', '.mjs'])).concat(walk('tools', ['.mjs', '.js']).filter(f => !f.includes('/out/')));
  const bad = []; let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < files.length) { const f = files[i++], r = await sh(`node --check "${f}"`, { timeout: 60 }); if (!r.ok) bad.push(`${f}\n${tail(r.out)}`); } }));
  return { ok: !bad.length, secs: secs(t), out: bad.length ? bad.join('\n') : `文法 OK（${files.length}こ）` };
}
async function lines() {
  const t = now(), bad = LIMIT_DIRS.flatMap(d => walk(d, ['.js', '.css'])).map(f => [f, readFileSync(join(ROOT, f), 'utf8').split('\n').length - 1]).filter(([, n]) => n > LIMIT);
  return { ok: !bad.length, secs: secs(t), out: bad.length ? bad.map(([f, n]) => `${f}：${n}行（${LIMIT}行まで・分ける）`).join('\n') : `${LIMIT}行 OK` };
}
async function quick() {
  const { skip } = readList();
  const tools = readdirSync(join(ROOT, 'tools')).filter(f => f.endsWith('.mjs')).map(f => 'tools/' + f).filter(f => !skip.has(f)).sort();
  const first = [
    { name: '文法（node --check）', fn: syntax, once: true },
    { name: `1ファイル ${LIMIT}行まで`, fn: lines, once: true },
    { name: '先読みの 行（node tools/preload.mjs・ずれて いたら node tools/preload.mjs --write）', cmd: 'node tools/preload.mjs', once: true },
    { name: 'サーバーの 単体（cd server && npm test）', cmd: 'cd server && npm test' },
    { name: 'マージの 係の 読み方（node tools/ci/merge.mjs --selftest）', cmd: 'node tools/ci/merge.mjs --selftest', once: true },
  ];
  const node = tools.map(f => ({ name: (/node:test/.test(readFileSync(join(ROOT, f), 'utf8')) ? 'node --test ' : 'node ') + f })).map(x => ({ ...x, cmd: x.name }));
  const a = await pool(first, 1, { timeout: QUICK_TIMEOUT }), b = await pool(node, 3, { timeout: QUICK_TIMEOUT });
  return [...a, ...b];
}

// ── screen：画面と 部屋（手元の 部屋サーバーを 立てる）
const alive = async () => { try { return (await fetch(HEALTH, { signal: AbortSignal.timeout(2000) })).ok; } catch { return false; } };
async function server() {
  if (await alive()) { console.log(`部屋サーバーは もう 動いて いる（${PORT}）→ その まま 使う`); return () => {}; }
  const dir = join(ROOT, 'server');
  if (!existsSync(join(dir, 'node_modules'))) { const r = await sh('npm ci --no-audit --no-fund', { cwd: dir, timeout: 600 }); if (!r.ok) throw new Error('server の npm ci が 落ちた\n' + tail(r.out)); }
  const p = await sh('npm run public', { cwd: dir, timeout: 300 }); if (!p.ok) throw new Error('npm run public が 落ちた\n' + tail(p.out));
  const log = join(LOGS, 'wrangler.log'); writeFileSync(log, '');
  const c = spawn('bash', ['-c', `npx wrangler dev --port ${PORT} >> "${log}" 2>&1`], { cwd: dir, detached: true, stdio: 'ignore', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
  const stop = () => { try { process.kill(-c.pid, 'SIGKILL'); } catch {} };
  for (let i = 0; i < 90; i++) { if (await alive()) { console.log(`部屋サーバーを 立てた（${PORT}）`); return stop; } await new Promise(r => setTimeout(r, 1000)); }
  stop(); throw new Error('部屋サーバーが 立たない（90秒）\n' + tail(readFileSync(log, 'utf8')));
}
function failed(dir, out = new Set()) {   // 結果の フォルダから、落ちた 物の 名前を 集める
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) failed(p, out); else if (/^screen.*\.json$/.test(n)) for (const x of JSON.parse(readFileSync(p, 'utf8')).items) if (!x.ok) out.add(x.name); }
  return out;
}
const has = (dir, name) => readdirSync(dir).some(n => { const p = join(dir, n); return statSync(p).isDirectory() ? has(p, name) : n === name; });
function split(items, n) {   // 重い 順に、いちばん 軽い 組へ
  const bins = Array.from({ length: n }, () => ({ w: 0, items: [] }));
  for (const x of [...items].sort((a, b) => b.weight - a.weight || a.cmd.localeCompare(b.cmd))) { const b = bins.reduce((m, c) => (c.w < m.w ? c : m)); b.w += x.weight; b.items.push(x); }
  return bins.map(b => b.items);
}
let lost = [];   // --failed：結果を のこせなかった 組（[組の 番号, 組の 数, その 組の 物の 名前]）
function pick(items) {
  const only = opt('--only'), sh = opt('--shard');
  if (opt('--failed')) {   // 落ちた 物＋結果の ない 組（--shards n）の ぜんぶを、1回ずつ
    const dir = opt('--failed'), bad = failed(dir), n = +(opt('--shards') || 0);
    split(items, n || 1).forEach((part, i) => { if (n && !has(dir, `screen-${i + 1}of${n}.json`)) { lost.push([i + 1, n, part.map(x => x.name)]); for (const x of part) bad.add(x.name); } });
    if (lost.length) console.log('結果の ない 組：' + lost.map(l => l[0] + '/' + l[1]).join('・') + ' → ぜんぶ 回す');
    return items.filter(x => bad.has(x.name)).map(x => ({ ...x, once: true }));
  }
  if (only) items = items.filter(x => x.cmd.includes(only));
  if (!sh) return items;
  const [k, n] = sh.split('/').map(Number);
  return split(items, n)[k - 1];
}
async function screen() {
  const items = pick(readList().items);
  console.log(`画面と 部屋の 点検 ${items.length}本${opt('--shard') ? '（' + opt('--shard') + ' 組）' : ''}`);
  if (args.includes('--list')) { for (const x of items) console.log('  ' + x.name); return []; }   // 回さずに、回す 物の 名前だけ 出す
  if (!items.length) return [];
  const stop = await server();
  process.on('SIGINT', () => { stop(); process.exit(130); });
  try { return await pool(items, 1); } finally { stop(); }
}

// ── まとめ
function save(group, items, t) {
  const bad = items.filter(x => !x.ok), again = items.filter(x => x.ok && x.tries > 1);
  const file = opt('--failed') ? 'again' : group + (opt('--shard') ? '-' + opt('--shard').replace('/', 'of') : '');
  writeFileSync(join(OUT, file + '.json'), JSON.stringify({ group, shard: opt('--shard'), secs: secs(t), items }, null, 1));
  for (const [k, n, names] of lost) writeFileSync(join(OUT, `screen-${k}of${n}.json`), JSON.stringify({ group, shard: `${k}/${n}`, redo: true, items: items.filter(x => names.includes(x.name)) }, null, 1));   // 結果の なかった 組の 分は、その 組の 結果として のこす
  const md = [`### ${group === 'quick' ? 'node・サーバー' : '画面と 部屋'}${opt('--shard') ? ' ' + opt('--shard') : ''}：${bad.length ? '× ' + bad.length + '本 落ちた' : '○ ぜんぶ OK'}（${items.length}本・${Math.round(secs(t))}秒）`, '',
    ...bad.map(x => `- × \`${x.name}\`（2回 落ちた${x.over ? '・時間切れ' : ''}）`), ...again.map(x => `- △ \`${x.name}\`（回し直しで OK）`), '',
    '<details><summary>かかった 秒</summary>', '', ...[...items].sort((a, b) => b.secs - a.secs).map(x => `- ${x.secs}秒 ${x.tries > 1 ? '（2回）' : ''}\`${x.name}\``), '', '</details>', ''].join('\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
  if (process.env.GITHUB_ACTIONS) {   // Actions の 外からも API で 読める 形（注記）で、かかった 秒と 落ちた 物を のこす
    const esc = x => x.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    console.log(`::notice title=${file} ${Math.round(secs(t))}秒::` + esc(items.map(x => `${x.ok ? (x.tries > 1 ? '△' : '○') : '×'} ${x.secs} ${x.name}`).join('\n')));
    for (const x of bad.slice(0, 6)) console.log(`::error title=× ${x.name}::` + esc(x.tail.slice(-3000)));
    for (const x of again.slice(0, 4)) console.log(`::warning title=△ ${x.name}（1回目に 落ちた わけ）::` + esc(x.first.slice(-2000)));
  }
  console.log(`\n${group}：${items.length}本・OK ${items.length - bad.length}・回し直しで OK ${again.length}・落ちた ${bad.length}・${Math.round(secs(t))}秒`);
  return !bad.length;
}

mkdirSync(LOGS, { recursive: true });
let ok = true;
try {
  if (!['quick', 'screen', 'all'].includes(mode)) throw new Error('使い方：node tools/ci/run.mjs quick｜screen [--shard k/n] [--only 名前]｜all');
  if (mode !== 'screen') { const t = now(); ok = save('quick', await quick(), t) && ok; }
  if (mode !== 'quick') { const t = now(); ok = save('screen', await screen(), t) && ok; }
} catch (e) { console.error('点検を 回せなかった：' + e.message); ok = false; }
process.exit(ok ? 0 : 1);
