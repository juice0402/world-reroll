#!/usr/bin/env node
// マージの 係（.github/workflows/merge.yml が main の この ファイルを 呼ぶ・PR の コードは 取らない・Node の 標準だけ）
// 入れる 条件（ぜんぶ）：
//   1 この リポジトリの 枝からの PR（外の 人の PR は 見ない）・下書きで ない
//   2 マージの 印＝本文に「自動マージ：する」だけの 行／ラベル「自動マージ」／持ち主の コメント「/merge」
//   3 docs/GUARD.md の「大事な 所」を さわって いない（さわった PR は「大事な所：見た」の 行か ラベル「guard-ok」が つくまで 入れない）
//   4 自動の 点検（印「点検」）が 緑で、それが「いまの main」と 合わせた 形の 結果（main が 進んで いたら 点検し直す＝1つずつ 順に）
// 入れたら：マージコミットで（先頭の コミットを 指定）→ 公開の 係（server.yml）を 呼ぶ → PR に ひとこと
// 使い方：node tools/ci/merge.mjs（Actions）／--dry（何も 変えずに 判断だけ 出す）／--selftest（印と 道の 読み方の 点検）
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { api, CONTEXT } from './report.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REPO = process.env.REPO, DRY = process.argv.includes('--dry');
const NOTE = '<!-- reroll-merge -->', CHECK = 'check.yml', DEPLOY = 'server.yml', LIST = 'tools/checks.txt';
const LABEL = '自動マージ', GUARD_LABEL = 'guard-ok';
const lineOf = re => new RegExp('^[ \\t>*・-]*' + re + '[ \\t。]*$', 'm');
const MERGE_LINE = lineOf('自動\\s*マージ\\s*[:：]\\s*する'), GUARD_LINE = lineOf('大事な\\s*所\\s*[:：]\\s*見た(?:[（(][^\\n]*[）)])?');
const DEPLOY_PATH = /^(server|game|engine|assets)\/|^index\.html$/;

// docs/GUARD.md の「- `道`」の 行を 読む（** ＝ 何段でも・* ＝ 1段の 中）
export const globs = md => [...md.matchAll(/^- `([^`]+)`/gm)].map(m => m[1]);
export const toRe = g => new RegExp('^' + g.split('**').map(s => s.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*') + '$');
// さわった ファイルの うち「大事な 所」。点検の ならび（tools/checks.txt）は、行を 消した・書きかえた ときだけ
export function guarded(files, list) {
  const res = list.map(toRe);
  return files.filter(f => [f.filename, f.previous_filename].filter(Boolean).some(n => res.some(r => r.test(n)))
    || (f.filename === LIST && (f.status !== 'modified' || !f.patch || /^-(?!--)/m.test(f.patch)))).map(f => f.filename);
}
export const marked = (pr, comments, line, label, word) => line.test(pr.body || '') || pr.labels.some(l => l.name === label)
  || comments.some(c => c.author_association === 'OWNER' && (c.body || '').trim() === word);

// 1つの PR を どう するか（ここは 何も 変えない＝点検しやすい 形）
export function decide({ pr, repo, main, files, guard, comments, status, running, moved, tired }) {
  if (!pr.head.repo || pr.head.repo.full_name !== repo) return { act: 'skip', why: '外の 枝' };
  if (pr.draft) return { act: 'skip', why: '下書き' };
  if (!marked(pr, comments, MERGE_LINE, LABEL, '/merge')) return { act: 'skip', why: 'マージの 印が ない' };
  const hit = guarded(files, guard);
  if (hit.length && !marked(pr, comments, GUARD_LINE, GUARD_LABEL, '/guard-ok'))
    return { act: 'say', why: '大事な 所', note: `**自動では 入れません**：大事な 所（docs/GUARD.md）を さわって います。\n\n${hit.slice(0, 20).map(f => '- `' + f + '`').join('\n')}\n\n出して いない 側（GPT の PR なら Claude・Claude の PR なら GPT）が 見てから、本文に「大事な所：見た」の 行（か ラベル \`${GUARD_LABEL}\`）を つけると 入ります。急ぐ ときは しょーくんの「大事な所も入れて」で つけて よい。` };
  if (pr.mergeable === false) return { act: 'say', why: 'ぶつかって いる', note: '**自動では 入れません**：main と ぶつかって います。出した 側が main を 取りこんで push して ください（点検は push で もう一度 回ります）。' };
  const base = status && (status.description || '').match(/main:([0-9a-f]{40})/)?.[1];
  const stuck = { act: 'say', why: '点検が つづけて 止まって いる', note: '**点検を 呼び直すのを やめました**：この 30分に 3回 回しても 結果が 出て いません。Actions の 画面で 点検の 記録を 見て ください（直ったら 空の push か、PR の 本文を 書きかえると もう一度 見に 来ます）。' };
  if (!status || status.state === 'pending') return running ? { act: 'wait', why: '点検中' } : tired ? stuck : { act: 'recheck', why: status ? '点検が 止まって いる' : '点検の 結果が ない' };
  if (status.state === 'error') return running ? { act: 'wait', why: '点検中' } : tired ? stuck : { act: 'recheck', why: '点検が 用意の 段で 止まった' };   // error＝点検を 回せなかった（合わせた 形を 作れなかった など）・failure＝点検が 落ちた
  if (status.state !== 'success') return { act: 'wait', why: '点検が 落ちて いる（直して push）' };
  if (base !== main || moved) return running ? { act: 'wait', why: '点検し直し中' } : tired ? stuck : { act: 'recheck', why: 'main が 進んだ' };
  return { act: 'merge', why: '緑・いまの main と 合わせた 形' };
}

async function all(path) { const out = []; for (let p = 1; p < 20; p++) { const r = await api('GET', `${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${p}`); out.push(...r); if (r.length < 100) break; } return out; }
async function note(pr, comments, body) {
  body = `${NOTE}\n### マージの 係\n${body}`;
  const mine = comments.filter(c => (c.body || '').startsWith(NOTE)).at(-1);
  if (mine && mine.body === body) return;
  console.log(`  コメント：${body.split('\n')[2].slice(0, 80)}`);
  if (DRY) return;
  if (mine) await api('PATCH', `repos/${REPO}/issues/comments/${mine.id}`, { body }); else await api('POST', `repos/${REPO}/issues/${pr.number}/comments`, { body });
}

async function main() {
  const repo = await api('GET', `repos/${REPO}`), def = repo.default_branch;
  const guard = globs(readFileSync(join(ROOT, 'docs', 'GUARD.md'), 'utf8'));
  if (guard.length < 5) throw new Error('docs/GUARD.md の 道が 読めない（- `道` の 行）→ 何も 入れない');
  let mainSha = (await api('GET', `repos/${REPO}/git/ref/heads/${def}`)).object.sha, moved = false, rechecked = false;
  const runs = (await api('GET', `repos/${REPO}/actions/workflows/${CHECK}/runs?per_page=60`)).workflow_runs;
  const active = runs.filter(r => r.status !== 'completed').map(r => r.display_title);
  const lately = n => runs.filter(r => r.display_title === `点検 #${n}` && Date.now() - Date.parse(r.created_at) < 30 * 60e3).length;   // 呼び直しが 回りつづけない ように
  const prs = (await all(`repos/${REPO}/pulls?state=open&base=${def}&sort=created&direction=asc`)).sort((a, b) => a.number - b.number);
  console.log(`main ${mainSha.slice(0, 7)}・開いて いる PR ${prs.length}${DRY ? '（--dry＝何も 変えない）' : ''}`);
  for (const p of prs) {
    let pr = await api('GET', `repos/${REPO}/pulls/${p.number}`);
    for (let i = 0; i < 6 && pr.mergeable === null && pr.state === 'open'; i++) { await new Promise(r => setTimeout(r, 4000)); pr = await api('GET', `repos/${REPO}/pulls/${p.number}`); }
    if (pr.state !== 'open') continue;
    const [files, comments, statuses] = await Promise.all([all(`repos/${REPO}/pulls/${pr.number}/files`), all(`repos/${REPO}/issues/${pr.number}/comments`), api('GET', `repos/${REPO}/commits/${pr.head.sha}/statuses?per_page=100`)]);
    const status = statuses.find(s => s.context === CONTEXT), running = active.includes(`点検 #${pr.number}`);
    const d = decide({ pr, repo: REPO, main: mainSha, files, guard, comments, status, running, moved, tired: lately(pr.number) >= 3 });
    console.log(`#${pr.number} ${pr.head.ref}：${d.act}（${d.why}）`);
    if (d.act === 'say') await note(pr, comments, d.note);
    if (d.act === 'recheck' && !rechecked) {   // 1回に 1つだけ 点検し直す（1つずつ 順に）
      rechecked = true;
      if (!DRY) await api('POST', `repos/${REPO}/actions/workflows/${CHECK}/dispatches`, { ref: def, inputs: { pr: String(pr.number) } });
      console.log(`  → 点検を 呼んだ（いまの main と 合わせ直す）`);
    }
    if (d.act !== 'merge') continue;
    if (DRY) { console.log('  → 入れる（--dry なので 入れない）'); moved = true; continue; }
    let m;
    try { m = await api('PUT', `repos/${REPO}/pulls/${pr.number}/merge`, { merge_method: 'merge', sha: pr.head.sha }); }
    catch (e) { console.log('  入れられなかった：' + e.message); await note(pr, comments, `入れようと しましたが、GitHub に ことわられました（もう一度 ためします）：\`${e.message.slice(0, 200)}\``); continue; }
    mainSha = m.sha; moved = true;
    const deploy = files.some(f => DEPLOY_PATH.test(f.filename));
    let said = deploy ? '公開の 係（サーバーを出す）を 呼びました' : '公開する 物は なし（文書・道具だけ）';
    if (deploy) try { await api('POST', `repos/${REPO}/actions/workflows/${DEPLOY}/dispatches`, { ref: def }); } catch (e) { said = `**公開の 係を 呼べませんでした**（Actions の 画面で「サーバーを出す」を 手で 回す）：\`${e.message.slice(0, 160)}\``; }
    console.log(`  → 入れた main ${m.sha.slice(0, 7)}・${said}`);
    await note(pr, comments, `**入れました**：main \`${m.sha.slice(0, 7)}\`（マージコミット・点検は 緑）。${said}。`);
  }
}

function selftest() {
  const G = globs('- `game/net/**`\n- `server/**`\n- `game/saveFix.js`\n- `assets/three.*.js`\n- `.github/**`（CI）\nふつうの 行 `x`\n'), f = (filename, o = {}) => ({ filename, status: 'modified', patch: '+a', ...o });
  assert.deepEqual(G, ['game/net/**', 'server/**', 'game/saveFix.js', 'assets/three.*.js', '.github/**']);
  assert.deepEqual(guarded([f('game/net/link.js'), f('game/hud.js'), f('server/src/logic.js'), f('game/saveFix.js'), f('game/saveFix2.js'), f('assets/three.ab12.js'), f('.github/workflows/check.yml')], G), ['game/net/link.js', 'server/src/logic.js', 'game/saveFix.js', 'assets/three.ab12.js', '.github/workflows/check.yml']);
  assert.deepEqual(guarded([f('game/x.js', { status: 'renamed', previous_filename: 'game/net/x.js' })], G), ['game/x.js']);
  assert.deepEqual(guarded([f(LIST, { patch: '@@ -1,2 +1,3 @@\n a\n+60 python3 tools/new.py\n b' })], G), []);
  assert.deepEqual(guarded([f(LIST, { patch: '@@ -1,2 +1,1 @@\n a\n-60 python3 tools/old.py' })], G), [LIST]);
  const pr = (o = {}) => ({ number: 1, body: '', labels: [], draft: false, mergeable: true, head: { sha: 'h', repo: { full_name: 'o/r' } }, ...o });
  const main = 'a'.repeat(40), ok = { state: 'success', description: `OK main:${main} 90本` }, old = { state: 'success', description: `OK main:${'b'.repeat(40)}` };
  const go = (p, o = {}) => decide({ pr: p, repo: 'o/r', main, files: [f('game/hud.js')], guard: G, comments: [], status: ok, running: false, moved: false, ...o }).act;
  const M = { body: 'なおした\n\n自動マージ：する\n' };
  assert.equal(go(pr()), 'skip');
  assert.equal(go(pr({ body: '自動マージ：まだ' })), 'skip');
  assert.equal(go(pr({ body: '自動マージ：する かは あとで' })), 'skip');
  assert.equal(go(pr(M)), 'merge');
  assert.equal(go(pr({ body: '- 自動 マージ: する' })), 'merge');
  assert.equal(go(pr({ labels: [{ name: LABEL }] })), 'merge');
  assert.equal(go(pr(), { comments: [{ author_association: 'OWNER', body: '/merge\n' }] }), 'merge');
  assert.equal(go(pr(), { comments: [{ author_association: 'NONE', body: '/merge' }] }), 'skip');
  assert.equal(go(pr({ ...M, head: { sha: 'h', repo: { full_name: 'x/r' } } })), 'skip');
  assert.equal(go(pr({ ...M, head: { sha: 'h', repo: null } })), 'skip');
  assert.equal(go(pr({ ...M, draft: true })), 'skip');
  assert.equal(go(pr(M), { files: [f('server/src/room.js')] }), 'say');
  assert.equal(go(pr({ body: M.body + '大事な所：見た（Claude）' }), { files: [f('server/src/room.js')] }), 'merge');
  assert.equal(go(pr({ ...M, mergeable: false })), 'say');
  assert.equal(go(pr(M), { status: undefined }), 'recheck');
  assert.equal(go(pr(M), { status: { state: 'pending', description: '' }, running: true }), 'wait');
  assert.equal(go(pr(M), { status: { state: 'failure', description: `落ちた main:${main}` } }), 'wait');
  assert.equal(go(pr(M), { status: { state: 'error', description: '合わせた 形を 作れなかった' } }), 'recheck');
  assert.equal(go(pr(M), { status: { state: 'error', description: '' }, running: true }), 'wait');
  assert.equal(go(pr(M), { status: { state: 'error', description: '' }, tired: true }), 'say');
  assert.equal(go(pr(M), { status: old }), 'recheck');
  assert.equal(go(pr(M), { status: old, running: true }), 'wait');
  assert.equal(go(pr(M), { moved: true }), 'recheck');
  assert.equal(go(pr(M), { status: undefined, tired: true }), 'say');
  assert.equal(go(pr(M), { status: old, tired: true }), 'say');
  assert.equal(go(pr(M), { tired: true }), 'merge');
  console.log('マージの 係の 読み方 OK');
}

if (process.argv.includes('--selftest')) selftest();
else main().catch(e => { console.error('マージの 係が 止まった：' + e.message); process.exit(1); });
