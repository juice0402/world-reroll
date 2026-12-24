#!/usr/bin/env node
// 自動の 点検の 結果を まとめて、PR に 知らせる（.github/workflows/check.yml の さいごの 係が 呼ぶ・Node の 標準だけ）
// ・コミットの 印（context「点検」）＝ success か failure。説明に「main:<合わせた main の コミット>」を 書く（マージの 係 tools/ci/merge.mjs が 読む）
// ・落ちた ときだけ、PR に 理由の コメントを 1つ（同じ コメントを 書きかえる）
// いる 物（環境変数）：GH_TOKEN・REPO・PR・HEAD・BASE・RUN_ID・SHARDS（画面の 組の 数・0 なら 画面は とばした）・DIR（結果の フォルダ）
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const E = process.env, REPO = E.REPO, PR = E.PR, HEAD = E.HEAD, BASE = E.BASE, SHARDS = +(E.SHARDS || 0), DIR = E.DIR || 'results';
export const MARK = '<!-- reroll-check -->', CONTEXT = '点検';
const RUN_URL = `https://github.com/${REPO}/actions/runs/${E.RUN_ID}`;

export async function api(method, path, body) {
  if (!E.GITHUB_ACTIONS) {   // 手元（Actions の 外）では gh に たのむ
    const { execFileSync } = await import('node:child_process');
    const t = execFileSync('gh', ['api', '-X', method, path, ...(body ? ['--input', '-'] : [])], { input: body ? JSON.stringify(body) : undefined, encoding: 'utf8', maxBuffer: 1 << 28 });
    return t ? JSON.parse(t) : null;
  }
  const r = await fetch('https://api.github.com/' + path, { method, headers: { authorization: 'Bearer ' + E.GH_TOKEN, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
}

function find(name, dir = DIR, out = []) {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) find(name, p, out); else if (n === name) out.push(p); }
  return out;
}

export function gather() {
  const need = ['quick', ...Array.from({ length: SHARDS }, (_, i) => `screen-${i + 1}of${SHARDS}`)];
  const items = [], lost = [];
  for (const n of need) {
    const f = find(n + '.json')[0];
    if (!f) { lost.push(n); continue; }
    items.push(...JSON.parse(readFileSync(f, 'utf8')).items);
  }
  // 2回 落ちた 物を 別の 機械で 回し直した 結果（again.json）が あれば、それで 決める
  const f = find('again.json')[0], redo = f ? Object.fromEntries(JSON.parse(readFileSync(f, 'utf8')).items.map(x => [x.name, x])) : {};
  for (const x of items) if (!x.ok && redo[x.name]) { const r = redo[x.name]; x.tries += r.tries; x.secs += r.secs; x.moved = true; x.ok = r.ok; if (!r.ok) { x.tail = r.tail; x.over = r.over; } }
  return { items, lost, bad: items.filter(x => !x.ok), again: items.filter(x => x.ok && x.tries > 1) };
}

export function compose({ items, lost, bad, again }, mins) {
  const ok = !bad.length && !lost.length, b7 = BASE.slice(0, 7), h7 = HEAD.slice(0, 7);
  const time = mins ? `・約 ${mins}分` : '', skip = SHARDS ? '' : '・文書だけの PR なので 画面は とばした';
  const description = (ok ? `OK main:${BASE} ${items.length}本${again.length ? '・回し直し ' + again.length : ''}${time}` : `落ちた ${bad.length}本${lost.length ? '・止まった 組 ' + lost.length : ''} main:${BASE}`).slice(0, 140);
  const L = [MARK];
  if (ok) L.push(`### 自動の 点検：○ ぜんぶ OK（${items.length}本${time}${skip}）`, '', `main \`${b7}\` と 合わせた 形・PR の 先頭 \`${h7}\``);
  else {
    L.push(`### 自動の 点検：× 落ちた（${bad.length}本${lost.length ? '・止まった 組 ' + lost.length : ''}${time}）`, '',
      `main \`${b7}\` と 合わせた 形（PR の 先頭 \`${h7}\`）で、**回し直しても 落ちた** 物です（同じ 機械で もう 1回〔時間切れは のぞく〕・別の 機械で もう 1回）。直して push すると もう一度 回ります。手元では \`node tools/ci/run.mjs screen --only <名前>\`（node の 点検は \`node tools/ci/run.mjs quick\`）。`, '');
    for (const x of bad.slice(0, 10)) L.push(`#### × \`${x.name}\`${x.over ? '（時間切れ）' : ''}`, '```', x.tail.replace(/```/g, "'''").slice(-1800), '```', '');
    if (bad.length > 10) L.push(`ほか ${bad.length - 10}本：` + bad.slice(10).map(x => '`' + x.name + '`').join('・'), '');
    if (lost.length) L.push(`**結果が ない 組**（機械が 止まった・時間切れ）：${lost.join('・')} → Actions の 画面で「Re-run failed jobs」か、空の push で 回し直す`, '');
  }
  if (again.length) L.push('', `△ 落ちて 回し直しで 通った 物：${again.map(x => '`' + x.name + '`' + (x.moved ? '（別の 機械で）' : '')).join('・')}`);
  L.push('', `[くわしい 記録（Actions）](${RUN_URL})`);
  return { ok, description, body: L.join('\n') };
}

async function main() {
  const res = gather();
  let mins = 0;
  try { const run = await api('GET', `repos/${REPO}/actions/runs/${E.RUN_ID}`); mins = Math.max(1, Math.round((Date.now() - Date.parse(run.run_started_at)) / 60000)); } catch {}
  const out = compose(res, mins);
  console.log(out.body);
  await api('POST', `repos/${REPO}/statuses/${HEAD}`, { state: out.ok ? 'success' : 'failure', context: CONTEXT, description: out.description, target_url: RUN_URL });
  const mine = (await api('GET', `repos/${REPO}/issues/${PR}/comments?per_page=100`)).filter(c => c.body && c.body.startsWith(MARK)).at(-1);
  if (mine) await api('PATCH', `repos/${REPO}/issues/comments/${mine.id}`, { body: out.body });
  else if (!out.ok) await api('POST', `repos/${REPO}/issues/${PR}/comments`, { body: out.body });
  process.exit(out.ok ? 0 : 1);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
