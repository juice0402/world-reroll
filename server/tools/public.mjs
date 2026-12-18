// 試しの ページ：ゲームの ファイル（index.html・assets・engine・game）を server/public へ 写す（出す 前に 回す）
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const root = new URL('../../', import.meta.url), out = new URL('../public/', import.meta.url);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'assets', 'engine', 'game']) cpSync(new URL(f, root), new URL(f, out), { recursive: true });
console.log('public を 作った');
