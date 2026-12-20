// 同じ 面に 重なる 箱を さがす（ちらつきの もと）：同じ 向きの 面が 同じ 平面に あり、面どうしが 重なって いて、色が ちがう 組み
// 使い方：node tools/zfight.mjs   （敵・武器・アイコン・こぺん・防具・島。大型の敵は回転も調べる。ほかの回した箱〔8つ目の数〕は除く）
import { WEAPON_MODEL, ARMOR_LOOK, MINI } from '../game/data/models.js';
import { ICON_MODEL } from '../game/data/iconmodels.js';
import { scanFoes } from './foeFaces.mjs';
const E = 1e-4;
function scan(name, list) {
  const B = list.filter(b => !b[7]).map(b => ({ lo: [b[3] - b[0] / 2, b[4] - b[1] / 2, b[5] - b[2] / 2], hi: [b[3] + b[0] / 2, b[4] + b[1] / 2, b[5] + b[2] / 2], c: b[6] }));
  const out = [];
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const a = B[i], b = B[j]; if (a.c === b.c) continue;
    for (let ax = 0; ax < 3; ax++) for (const side of ['lo', 'hi']) {
      if (ax === 1 && side === 'lo' && list.length > 200) continue;   // 大きな 並び（島・飾り）の 下の 面は 見えないので 数えない
      if (Math.abs(a[side][ax] - b[side][ax]) > E) continue;
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      const ou = Math.min(a.hi[u], b.hi[u]) - Math.max(a.lo[u], b.lo[u]), ov = Math.min(a.hi[v], b.hi[v]) - Math.max(a.lo[v], b.lo[v]);
      if (ou > E && ov > E) out.push(`${name}：箱 ${i} と ${j}（${'xyz'[ax]} の ${side === 'lo' ? '−' : '＋'} 面・重なり ${ou.toFixed(2)}×${ov.toFixed(2)}）`);
    }
  }
  return out;
}
const all = scanFoes(scan, process.argv.includes('--full'));
// ホームの 島と 朝の 飾り（three.js が 読める ときだけ）
try { const { island } = await import('../game/base3d.js'), { gardenBlocks } = await import('../game/garden.js'); all.push(...scan('ホームの 島', island()), ...scan('朝の 飾り', gardenBlocks())); } catch (e) { console.log('ホームは 見られなかった：' + e.message); }
for (const k in WEAPON_MODEL) all.push(...scan('武器 ' + k, WEAPON_MODEL[k]));
for (const k in ICON_MODEL) all.push(...scan('アイコン ' + k, ICON_MODEL[k]));
for (const k in ARMOR_LOOK) all.push(...scan('防具 ' + k, ARMOR_LOOK[k].add || []));
all.push(...scan('こぺん', MINI));
console.log(all.length ? all.join('\n') : '同じ 面の 重なり なし'); process.exit(all.length ? 1 : 0);
